// Vérifie migrations + seed + sécurité (RLS, garde-fous, anti double réservation) dans un
// PostgreSQL embarqué (PGlite), avec des bouchons auth/storage reproduisant Supabase.
// Lancement : npm run test:db
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { citext } from "@electric-sql/pglite/contrib/citext";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? process.cwd();
const db = new PGlite({ extensions: { btree_gist, citext } });

const stubs = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
`;
await db.exec(stubs);

const migDir = join(root, "supabase", "migrations");
for (const f of readdirSync(migDir).sort()) {
  await db.exec(readFileSync(join(migDir, f), "utf8"));
  console.log("OK migration", f);
}
await db.exec(`grant usage on schema public, storage, auth to anon, authenticated;
  grant all on all tables in schema public to anon, authenticated;
  grant all on all tables in schema storage to anon, authenticated;
  grant execute on all functions in schema public, auth to anon, authenticated;`);

const seed = readFileSync(join(root, "supabase", "seed.sql"), "utf8");
await db.exec(seed);
await db.exec(seed); // rejouable
const count = async (sql) => (await db.query(sql)).rows[0].n;
console.log("pays", await count("select count(*)::int n from countries"),
  "| sections", await count("select count(*)::int n from country_sections"),
  "| étapes", await count("select count(*)::int n from procedure_steps"),
  "| modèles dossier", await count("select count(*)::int n from dossier_stage_templates"),
  "| faq", await count("select count(*)::int n from faqs"),
  "| témoignages", await count("select count(*)::int n from testimonials"));
console.log("sections FR :", (await db.query("select string_agg(kind, ',' order by sort_order) k from country_sections group by country_id limit 1")).rows[0].k);

// Comptes : admin, deux candidats
const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b", S = "00000000-0000-0000-0000-000000000005";
await db.exec(`insert into auth.users (id, email) values ('${A}','a@x.com'), ('${B}','b@x.com');
  insert into auth.users (id, email, raw_app_meta_data) values ('${S}','admin@x.com','{"role":"super_admin"}');
  insert into dossiers (client_id, country_id) select '${A}', id from countries where slug='france';
  insert into dossiers (client_id, country_id) select '${B}', id from countries where slug='chine';`);
console.log("rôles", (await db.query("select email, role from profiles order by email")).rows.map(r => `${r.email}=${r.role}`).join(", "));
console.log("dossier A : étapes", await count(`select count(*)::int n from dossier_steps s join dossiers d on d.id=s.dossier_id where d.client_id='${A}'`),
  "pièces", await count(`select count(*)::int n from dossier_documents s join dossiers d on d.id=s.dossier_id where d.client_id='${A}'`));

const as = async (uid, sql) => {
  await db.exec(`set role ${uid ? "authenticated" : "anon"}; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  try { return await db.query(sql); } finally { await db.exec("reset role;"); }
};
const expect = (label, cond) => { console.log(cond ? "  ✔" : "  ✘ ÉCHEC", label); if (!cond) process.exitCode = 1; };

console.log("Tests RLS :");
expect("anonyme lit les 9 pays", (await as(null, "select * from countries")).rows.length === 9);
expect("anonyme ne lit aucun dossier", (await as(null, "select * from dossiers")).rows.length === 0);
expect("anonyme ne lit aucune question", (await as(null, "select * from questions")).rows.length === 0);
expect("candidat A voit 1 dossier (le sien)", (await as(A, "select client_id from dossiers")).rows.every(r => r.client_id === A));
expect("candidat A ne voit que ses pièces", (await as(A, `select d.client_id from dossier_documents p join dossiers d on d.id=p.dossier_id`)).rows.length === 3);
expect("admin voit 2 dossiers", (await as(S, "select * from dossiers")).rows.length === 2);
await db.exec(`update countries set is_active=false where slug='chine'`);
expect("pays désactivé masqué au public", (await as(null, "select * from countries")).rows.length === 8);
expect("pays désactivé visible par l'admin", (await as(S, "select * from countries")).rows.length === 9);
let err = null;
try { await as(A, `update profiles set role='super_admin' where id='${A}'`); } catch (e) { err = e.message; }
expect("candidat ne peut pas s'auto-promouvoir", err?.includes("rôle"));
const upd = await as(A, `update dossier_documents set status='received', storage_path='x/y.pdf' where dossier_id in (select id from dossiers where client_id='${A}') returning id`);
expect("candidat peut déposer ses pièces", upd.rows.length === 3);
const updB = await as(A, `update dossier_documents set status='received' where dossier_id in (select id from dossiers where client_id='${B}') returning id`);
expect("candidat ne peut pas toucher aux pièces d'un autre", updB.rows.length === 0);
err = null;
try { await as(A, `update dossier_documents set status='validated' where dossier_id in (select id from dossiers where client_id='${A}')`); } catch (e) { err = e.message; }
const validated = await count(`select count(*)::int n from dossier_documents where status='validated'`);
expect("candidat ne peut pas valider ses propres pièces", validated === 0);
await db.exec(`insert into internal_notes (dossier_id, body) select id, 'secret' from dossiers where client_id='${A}'`);
expect("notes internes invisibles du candidat", (await as(A, "select * from internal_notes")).rows.length === 0);
expect("stockage : A lit ses fichiers, pas ceux de B", await (async () => {
  await db.exec(`insert into storage.objects (bucket_id, name) select 'client-documents', id || '/f.pdf' from dossiers`);
  return (await as(A, "select * from storage.objects")).rows.length === 1;
})());

// Messagerie : le candidat marque lus les messages de l'agence mais ne peut rien modifier d'autre
const dA = (await db.query(`select id from dossiers where client_id='${A}'`)).rows[0].id;
await db.exec(`insert into messages (dossier_id, sender_id, body) values ('${dA}', '${S}', 'Bonjour'), ('${dA}', '${A}', 'Merci')`);
expect("candidat marque lu un message de l'agence", (await as(A, `update messages set read_at = now() where sender_id='${S}' returning id`)).rows.length === 1);
err = null; try { await as(A, `update messages set body='piraté' where sender_id='${S}'`); } catch (e) { err = e.message; }
expect("candidat ne peut pas modifier un message de l'agence", Boolean(err));
err = null; try { await as(A, `update messages set body='modifié' where sender_id='${A}'`); } catch (e) { err = e.message; }
expect("candidat ne peut pas réécrire ses propres messages", Boolean(err));
const dB = (await db.query(`select id from dossiers where client_id='${B}'`)).rows[0].id;
err = null; try { await as(A, `insert into messages (dossier_id, sender_id, body) values ('${dB}', '${A}', 'x')`); } catch (e) { err = e.message; }
expect("candidat ne peut pas écrire dans le dossier d'un autre", Boolean(err));

// Anti double réservation
await db.exec(`insert into appointments (full_name, email, phone, reason, starts_at, ends_at, consent_at)
  values ('X','x@x.com','+224','r','2026-12-01 09:00+00','2026-12-01 09:30+00', now())`);
err = null;
try {
  await db.exec(`insert into appointments (full_name, email, phone, reason, starts_at, ends_at, consent_at)
    values ('Y','y@x.com','+224','r','2026-12-01 09:15+00','2026-12-01 09:45+00', now())`);
} catch (e) { err = e.message; }
expect("double réservation refusée", err?.includes("appointments_no_overlap"));
await db.exec(`update appointments set status='cancelled'`);
await db.exec(`insert into appointments (full_name, email, phone, reason, starts_at, ends_at, consent_at)
  values ('Y','y@x.com','+224','r','2026-12-01 09:00+00','2026-12-01 09:30+00', now())`);
expect("créneau libéré après annulation réservable", true);
