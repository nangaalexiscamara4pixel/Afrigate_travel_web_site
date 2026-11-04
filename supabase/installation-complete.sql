-- =====================================================================
-- AFRIGATE TRAVEL — installation complète (à exécuter UNE SEULE FOIS)
-- Supabase > SQL Editor > New query > coller tout ce fichier > Run
-- Généré à partir de supabase/migrations/*.sql et supabase/seed.sql
-- =====================================================================

-- >>>>> supabase/migrations/20261102000001_schema.sql
-- =====================================================================
-- AFRIGATE TRAVEL — schéma principal
-- Les champs traduisibles sont en jsonb : { "fr": "...", "en": "..." }
-- Les contenus riches (body, answer…) contiennent du HTML assaini produit
-- par l'éditeur de l'admin.
-- =====================================================================

create extension if not exists btree_gist;   -- anti double réservation
create extension if not exists citext;

-- ---------------------------------------------------------------------
-- Types énumérés
-- ---------------------------------------------------------------------
create type public.app_role            as enum ('super_admin', 'counselor', 'client');
create type public.procedure_kind      as enum ('admission', 'visa', 'other');
create type public.question_status     as enum ('new', 'in_progress', 'answered', 'archived');
create type public.reply_channel       as enum ('email', 'whatsapp');
create type public.appointment_mode    as enum ('phone', 'video');
create type public.appointment_status  as enum ('pending', 'confirmed', 'cancelled', 'completed', 'no_show');
create type public.dossier_status      as enum ('active', 'completed', 'cancelled');
create type public.step_status         as enum ('pending', 'in_progress', 'completed', 'failed', 'skipped');
create type public.document_status     as enum ('missing', 'received', 'validated', 'needs_correction');
create type public.agency_file_kind    as enum ('contract', 'certificate', 'guide', 'admission_letter', 'rejection_letter', 'other');

-- ---------------------------------------------------------------------
-- Utilitaire : updated_at automatique
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Profils (1-1 avec auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        public.app_role not null default 'client',
  full_name   text,
  email       citext,
  phone       text,
  locale      text not null default 'fr',
  timezone    text not null default 'Africa/Conakry',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Création automatique du profil à la création d'un compte (invitation depuis l'admin)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce((new.raw_app_meta_data ->> 'role')::public.app_role, 'client')
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Contenus pays (chaque pays est indépendant)
-- ---------------------------------------------------------------------
create table public.countries (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9-]+$'),
  iso_code         char(2) not null,
  name             jsonb not null,
  tagline          jsonb not null default '{}'::jsonb,
  intro            jsonb not null default '{}'::jsonb,       -- HTML
  hero_image_url   text,
  card_image_url   text,
  accent_color     text not null default '#F58220' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color_alt text check (accent_color_alt ~ '^#[0-9A-Fa-f]{6}$'),
  -- coordonnées de la capitale ou ville d'arrivée pour l'arc du globe 3D
  latitude         double precision,
  longitude        double precision,
  is_active        boolean not null default true,
  sort_order       int not null default 0,
  seo_title        jsonb not null default '{}'::jsonb,
  seo_description  jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger countries_updated_at before update on public.countries
  for each row execute function public.set_updated_at();

-- Sections libres de la page pays (« Pourquoi étudier ici », « Calendrier », « Coûts », sections perso…)
-- kind sert au rendu (icône / mise en page) ; 'custom' pour une section libre.
create table public.country_sections (
  id          uuid primary key default gen_random_uuid(),
  country_id  uuid not null references public.countries (id) on delete cascade,
  kind        text not null default 'custom'
              check (kind in ('why', 'admission', 'visa', 'documents', 'timeline', 'costs', 'life', 'custom')),
  title       jsonb not null,
  body        jsonb not null default '{}'::jsonb,          -- HTML
  data        jsonb not null default '{}'::jsonb,          -- données structurées optionnelles (lignes de coûts, dates…)
  is_visible  boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on public.country_sections (country_id, sort_order);
create trigger country_sections_updated_at before update on public.country_sections
  for each row execute function public.set_updated_at();

create table public.procedure_steps (
  id              uuid primary key default gen_random_uuid(),
  country_id      uuid not null references public.countries (id) on delete cascade,
  procedure       public.procedure_kind not null,
  title           jsonb not null,
  description     jsonb not null default '{}'::jsonb,      -- HTML
  duration_label  jsonb not null default '{}'::jsonb,      -- ex. « 2 à 4 semaines »
  sort_order      int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.procedure_steps (country_id, procedure, sort_order);
create trigger procedure_steps_updated_at before update on public.procedure_steps
  for each row execute function public.set_updated_at();

create table public.required_documents (
  id              uuid primary key default gen_random_uuid(),
  country_id      uuid not null references public.countries (id) on delete cascade,
  procedure       public.procedure_kind not null default 'admission',
  name            jsonb not null,
  description     jsonb not null default '{}'::jsonb,
  is_mandatory    boolean not null default true,
  -- si vrai, le document apparaît dans l'espace client comme pièce à téléverser
  client_upload   boolean not null default true,
  sort_order      int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.required_documents (country_id, sort_order);
create trigger required_documents_updated_at before update on public.required_documents
  for each row execute function public.set_updated_at();

create table public.country_faqs (
  id            uuid primary key default gen_random_uuid(),
  country_id    uuid not null references public.countries (id) on delete cascade,
  question      jsonb not null,
  answer        jsonb not null default '{}'::jsonb,        -- HTML
  is_published  boolean not null default true,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on public.country_faqs (country_id, sort_order);
create trigger country_faqs_updated_at before update on public.country_faqs
  for each row execute function public.set_updated_at();

-- Étapes du suivi de dossier, configurables PAR PAYS (modèle copié dans chaque dossier)
create table public.dossier_stage_templates (
  id           uuid primary key default gen_random_uuid(),
  country_id   uuid not null references public.countries (id) on delete cascade,
  label        jsonb not null,
  description  jsonb not null default '{}'::jsonb,
  -- étape de décision : « terminée » = obtenue, « échouée » = refusée
  is_decision  boolean not null default false,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);
create index on public.dossier_stage_templates (country_id, sort_order);

-- ---------------------------------------------------------------------
-- Contenus généraux du site
-- ---------------------------------------------------------------------
create table public.faqs (
  id            uuid primary key default gen_random_uuid(),
  question      jsonb not null,
  answer        jsonb not null default '{}'::jsonb,
  is_published  boolean not null default true,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger faqs_updated_at before update on public.faqs
  for each row execute function public.set_updated_at();

create table public.testimonials (
  id             uuid primary key default gen_random_uuid(),
  author_name    text not null,
  author_detail  jsonb not null default '{}'::jsonb,       -- ex. « Étudiant en master à Lyon »
  country_id     uuid references public.countries (id) on delete set null,
  quote          jsonb not null,
  photo_url      text,
  rating         smallint check (rating between 1 and 5),
  is_published   boolean not null default false,
  sort_order     int not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger testimonials_updated_at before update on public.testimonials
  for each row execute function public.set_updated_at();

-- Chiffres clés (compteurs animés de l'accueil)
create table public.site_stats (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique,
  label       jsonb not null,
  value       int not null default 0,
  prefix      text not null default '',
  suffix      text not null default '',
  is_visible  boolean not null default true,
  sort_order  int not null default 0
);

-- Réglages clé/valeur (coordonnées, réseaux sociaux, options de prise de RDV…)
create table public.site_settings (
  key         text primary key,
  value       jsonb not null,
  is_public   boolean not null default false,
  updated_at  timestamptz not null default now()
);
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Module 1 : questions des candidats
-- ---------------------------------------------------------------------
create table public.questions (
  id                 uuid primary key default gen_random_uuid(),
  full_name          text not null,
  email              citext not null,
  whatsapp           text,                                   -- format E.164 : +224611...
  country_id         uuid references public.countries (id) on delete set null,
  study_level        text,
  message            text not null check (char_length(message) between 10 and 5000),
  preferred_channel  public.reply_channel not null default 'email',
  status             public.question_status not null default 'new',
  assigned_to        uuid references public.profiles (id) on delete set null,
  consent_at         timestamptz not null,
  ip_hash            text,
  user_agent         text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index on public.questions (status, created_at desc);
create index on public.questions (country_id);
create trigger questions_updated_at before update on public.questions
  for each row execute function public.set_updated_at();

create table public.question_replies (
  id                   uuid primary key default gen_random_uuid(),
  question_id          uuid not null references public.questions (id) on delete cascade,
  channel              public.reply_channel not null,
  body                 text not null,
  sent_by              uuid references public.profiles (id) on delete set null,
  -- suivi de l'envoi (Resend, ou API WhatsApp Business plus tard)
  provider             text,                                 -- 'resend' | 'wa_link' | 'wa_cloud_api'
  provider_message_id  text,
  delivery_status      text not null default 'sent',
  created_at           timestamptz not null default now()
);
create index on public.question_replies (question_id, created_at);

-- Limitation de fréquence des formulaires publics
create table public.rate_limit_hits (
  id          bigint generated always as identity primary key,
  bucket      text not null,                                  -- ex. 'question:<ip_hash>'
  created_at  timestamptz not null default now()
);
create index on public.rate_limit_hits (bucket, created_at desc);

-- ---------------------------------------------------------------------
-- Module 2 : prise de rendez-vous
-- ---------------------------------------------------------------------
create table public.availability_rules (
  id            uuid primary key default gen_random_uuid(),
  weekday       smallint not null check (weekday between 0 and 6),   -- 0 = dimanche
  start_time    time not null,
  end_time      time not null,
  slot_minutes  smallint not null default 30 check (slot_minutes between 10 and 240),
  timezone      text not null default 'Africa/Conakry',
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  check (end_time > start_time)
);

-- Jours (ou plages) bloqués
create table public.availability_exceptions (
  id          uuid primary key default gen_random_uuid(),
  date        date not null,
  start_time  time,          -- null = journée entière
  end_time    time,
  reason      text,
  created_at  timestamptz not null default now()
);
create index on public.availability_exceptions (date);

create table public.appointments (
  id                   uuid primary key default gen_random_uuid(),
  question_id          uuid references public.questions (id) on delete set null,
  full_name            text not null,
  email                citext not null,
  phone                text not null,
  country_id           uuid references public.countries (id) on delete set null,
  reason               text not null,
  mode                 public.appointment_mode not null default 'phone',
  starts_at            timestamptz not null,
  ends_at              timestamptz not null,
  candidate_timezone   text not null default 'Africa/Conakry',
  status               public.appointment_status not null default 'pending',
  meeting_url          text,
  admin_note           text,
  reminder_sent_at     timestamptz,
  manage_token         uuid not null default gen_random_uuid(),   -- lien d'annulation côté candidat
  consent_at           timestamptz not null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Pas de double réservation : deux RDV actifs ne peuvent pas se chevaucher
  constraint appointments_no_overlap exclude using gist (
    tstzrange(starts_at, ends_at) with &&
  ) where (status in ('pending', 'confirmed'))
);
create index on public.appointments (starts_at);
create trigger appointments_updated_at before update on public.appointments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Module 3 : espace client / dossiers
-- ---------------------------------------------------------------------
create table public.dossiers (
  id             uuid primary key default gen_random_uuid(),
  client_id      uuid not null references public.profiles (id) on delete cascade,
  country_id     uuid not null references public.countries (id) on delete restrict,
  institution    text,
  program        text,
  intake         text,                                      -- ex. « Septembre 2027 »
  status         public.dossier_status not null default 'active',
  counselor_id   uuid references public.profiles (id) on delete set null,
  contract_signed_at date,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index on public.dossiers (client_id);
create index on public.dossiers (country_id, status);
create trigger dossiers_updated_at before update on public.dossiers
  for each row execute function public.set_updated_at();

create table public.dossier_steps (
  id              uuid primary key default gen_random_uuid(),
  dossier_id      uuid not null references public.dossiers (id) on delete cascade,
  template_id     uuid references public.dossier_stage_templates (id) on delete set null,
  label           jsonb not null,
  is_decision     boolean not null default false,
  status          public.step_status not null default 'pending',
  client_note     text,                                     -- message visible par le candidat
  sort_order      int not null default 0,
  completed_at    timestamptz,
  updated_at      timestamptz not null default now()
);
create index on public.dossier_steps (dossier_id, sort_order);
create trigger dossier_steps_updated_at before update on public.dossier_steps
  for each row execute function public.set_updated_at();

-- Pièces du candidat (une ligne par document exigé, créée avec le dossier)
create table public.dossier_documents (
  id                    uuid primary key default gen_random_uuid(),
  dossier_id            uuid not null references public.dossiers (id) on delete cascade,
  required_document_id  uuid references public.required_documents (id) on delete set null,
  label                 jsonb not null,
  status                public.document_status not null default 'missing',
  storage_path          text,                               -- bucket client-documents
  file_name             text,
  mime_type             text check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes            int check (size_bytes <= 10485760),
  reviewer_comment      text,
  uploaded_at           timestamptz,
  reviewed_at           timestamptz,
  reviewed_by           uuid references public.profiles (id) on delete set null,
  sort_order            int not null default 0,
  updated_at            timestamptz not null default now()
);
create index on public.dossier_documents (dossier_id, sort_order);
create trigger dossier_documents_updated_at before update on public.dossier_documents
  for each row execute function public.set_updated_at();

-- Fichiers déposés par l'agence (contrat, attestations, lettres d'admission/rejet)
create table public.agency_files (
  id            uuid primary key default gen_random_uuid(),
  dossier_id    uuid not null references public.dossiers (id) on delete cascade,
  kind          public.agency_file_kind not null default 'other',
  title         text not null,
  storage_path  text not null,                              -- bucket agency-files
  file_name     text not null,
  mime_type     text not null,
  size_bytes    int not null,
  uploaded_by   uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index on public.agency_files (dossier_id, created_at desc);

create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  dossier_id  uuid not null references public.dossiers (id) on delete cascade,
  sender_id   uuid not null references public.profiles (id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 5000),
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index on public.messages (dossier_id, created_at);

-- Notes internes : jamais visibles du candidat
create table public.internal_notes (
  id          uuid primary key default gen_random_uuid(),
  dossier_id  uuid not null references public.dossiers (id) on delete cascade,
  author_id   uuid references public.profiles (id) on delete set null,
  body        text not null,
  created_at  timestamptz not null default now()
);
create index on public.internal_notes (dossier_id, created_at desc);

create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  type        text not null,                                -- 'step_status' | 'document_review' | 'new_file' | 'message'…
  title       text not null,
  body        text,
  link        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- Création d'un dossier : copie des étapes et documents propres au pays
-- ---------------------------------------------------------------------
create or replace function public.init_dossier()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.dossier_steps (dossier_id, template_id, label, is_decision, sort_order)
  select new.id, t.id, t.label, t.is_decision, t.sort_order
  from public.dossier_stage_templates t
  where t.country_id = new.country_id;

  insert into public.dossier_documents (dossier_id, required_document_id, label, sort_order)
  select new.id, d.id, d.name, d.sort_order
  from public.required_documents d
  where d.country_id = new.country_id and d.client_upload;

  return new;
end $$;

create trigger dossiers_init after insert on public.dossiers
  for each row execute function public.init_dossier();

-- >>>>> supabase/migrations/20261102000002_rls.sql
-- =====================================================================
-- Row Level Security
-- Principe : tout est fermé par défaut. Le public lit uniquement le contenu
-- publié ; un candidat ne voit que SON dossier ; l'équipe (super_admin,
-- counselor) voit tout. Les formulaires publics (questions, RDV) passent par
-- le serveur avec la clé service_role après validation + anti-spam.
-- =====================================================================

-- Fonctions d'aide (security definer pour éviter la récursion RLS sur profiles)
create or replace function public.current_role_name()
returns public.app_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('super_admin', 'counselor') from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.owns_dossier(p_dossier_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.dossiers where id = p_dossier_id and client_id = auth.uid())
$$;

-- Activer la RLS partout
alter table public.profiles                 enable row level security;
alter table public.countries                enable row level security;
alter table public.country_sections         enable row level security;
alter table public.procedure_steps          enable row level security;
alter table public.required_documents       enable row level security;
alter table public.country_faqs             enable row level security;
alter table public.dossier_stage_templates  enable row level security;
alter table public.faqs                     enable row level security;
alter table public.testimonials             enable row level security;
alter table public.site_stats               enable row level security;
alter table public.site_settings            enable row level security;
alter table public.questions                enable row level security;
alter table public.question_replies         enable row level security;
alter table public.rate_limit_hits          enable row level security;
alter table public.availability_rules       enable row level security;
alter table public.availability_exceptions  enable row level security;
alter table public.appointments             enable row level security;
alter table public.dossiers                 enable row level security;
alter table public.dossier_steps            enable row level security;
alter table public.dossier_documents        enable row level security;
alter table public.agency_files             enable row level security;
alter table public.messages                 enable row level security;
alter table public.internal_notes           enable row level security;
alter table public.notifications            enable row level security;

-- ---------------------------------------------------------------------
-- Profils
-- ---------------------------------------------------------------------
create policy "profil : lecture de soi ou équipe" on public.profiles
  for select using (id = auth.uid() or public.is_staff());
create policy "profil : mise à jour de soi" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profil : gestion par super-admin" on public.profiles
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- Un utilisateur ne peut pas changer son propre rôle
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_super_admin() then
    raise exception 'Modification du rôle non autorisée';
  end if;
  return new;
end $$;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- ---------------------------------------------------------------------
-- Contenu public (lecture publique du contenu actif, écriture par l'équipe)
-- ---------------------------------------------------------------------
create policy "pays : lecture publique des actifs" on public.countries
  for select using (is_active or public.is_staff());
create policy "pays : écriture équipe" on public.countries
  for all using (public.is_staff()) with check (public.is_staff());

-- Les tables enfants héritent de la visibilité du pays
create policy "sections : lecture publique" on public.country_sections
  for select using (
    public.is_staff()
    or (is_visible and exists (select 1 from public.countries c where c.id = country_id and c.is_active))
  );
create policy "sections : écriture équipe" on public.country_sections
  for all using (public.is_staff()) with check (public.is_staff());

create policy "étapes : lecture publique" on public.procedure_steps
  for select using (
    public.is_staff() or exists (select 1 from public.countries c where c.id = country_id and c.is_active)
  );
create policy "étapes : écriture équipe" on public.procedure_steps
  for all using (public.is_staff()) with check (public.is_staff());

create policy "documents requis : lecture publique" on public.required_documents
  for select using (
    public.is_staff() or exists (select 1 from public.countries c where c.id = country_id and c.is_active)
  );
create policy "documents requis : écriture équipe" on public.required_documents
  for all using (public.is_staff()) with check (public.is_staff());

create policy "faq pays : lecture publique" on public.country_faqs
  for select using (
    public.is_staff()
    or (is_published and exists (select 1 from public.countries c where c.id = country_id and c.is_active))
  );
create policy "faq pays : écriture équipe" on public.country_faqs
  for all using (public.is_staff()) with check (public.is_staff());

create policy "modèles d'étapes : lecture connectés" on public.dossier_stage_templates
  for select using (auth.uid() is not null);
create policy "modèles d'étapes : écriture équipe" on public.dossier_stage_templates
  for all using (public.is_staff()) with check (public.is_staff());

create policy "faq : lecture publique" on public.faqs
  for select using (is_published or public.is_staff());
create policy "faq : écriture équipe" on public.faqs
  for all using (public.is_staff()) with check (public.is_staff());

create policy "témoignages : lecture publique" on public.testimonials
  for select using (is_published or public.is_staff());
create policy "témoignages : écriture équipe" on public.testimonials
  for all using (public.is_staff()) with check (public.is_staff());

create policy "chiffres : lecture publique" on public.site_stats
  for select using (is_visible or public.is_staff());
create policy "chiffres : écriture équipe" on public.site_stats
  for all using (public.is_staff()) with check (public.is_staff());

create policy "réglages : lecture publique" on public.site_settings
  for select using (is_public or public.is_staff());
create policy "réglages : écriture super-admin" on public.site_settings
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------------------
-- Questions, réponses, rendez-vous, disponibilités : équipe uniquement
-- (les insertions publiques passent par le serveur avec service_role)
-- ---------------------------------------------------------------------
create policy "questions : équipe" on public.questions
  for all using (public.is_staff()) with check (public.is_staff());
create policy "réponses : équipe" on public.question_replies
  for all using (public.is_staff()) with check (public.is_staff());
create policy "disponibilités : équipe" on public.availability_rules
  for all using (public.is_staff()) with check (public.is_staff());
create policy "exceptions : équipe" on public.availability_exceptions
  for all using (public.is_staff()) with check (public.is_staff());
create policy "rendez-vous : équipe" on public.appointments
  for all using (public.is_staff()) with check (public.is_staff());
-- rate_limit_hits : aucune policy → accessible seulement via service_role

-- ---------------------------------------------------------------------
-- Dossiers clients
-- ---------------------------------------------------------------------
create policy "dossier : le candidat voit le sien" on public.dossiers
  for select using (client_id = auth.uid() or public.is_staff());
create policy "dossier : écriture équipe" on public.dossiers
  for all using (public.is_staff()) with check (public.is_staff());

create policy "étapes dossier : lecture" on public.dossier_steps
  for select using (public.owns_dossier(dossier_id) or public.is_staff());
create policy "étapes dossier : écriture équipe" on public.dossier_steps
  for all using (public.is_staff()) with check (public.is_staff());

create policy "pièces : lecture" on public.dossier_documents
  for select using (public.owns_dossier(dossier_id) or public.is_staff());
create policy "pièces : écriture équipe" on public.dossier_documents
  for all using (public.is_staff()) with check (public.is_staff());
-- Le candidat peut déposer une pièce manquante ou à corriger (statut → reçu)
create policy "pièces : dépôt par le candidat" on public.dossier_documents
  for update using (
    public.owns_dossier(dossier_id) and status in ('missing', 'needs_correction')
  ) with check (
    public.owns_dossier(dossier_id) and status = 'received'
  );

-- Le candidat ne peut toucher qu'aux champs du fichier, jamais à la validation
create or replace function public.guard_client_document_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    if new.dossier_id is distinct from old.dossier_id
       or new.required_document_id is distinct from old.required_document_id
       or new.label is distinct from old.label
       or new.reviewer_comment is distinct from old.reviewer_comment
       or new.reviewed_at is distinct from old.reviewed_at
       or new.reviewed_by is distinct from old.reviewed_by
       or new.sort_order is distinct from old.sort_order then
      raise exception 'Modification non autorisée';
    end if;
    new.uploaded_at = now();
  end if;
  return new;
end $$;
create trigger dossier_documents_guard before update on public.dossier_documents
  for each row execute function public.guard_client_document_update();

create policy "fichiers agence : lecture" on public.agency_files
  for select using (public.owns_dossier(dossier_id) or public.is_staff());
create policy "fichiers agence : écriture équipe" on public.agency_files
  for all using (public.is_staff()) with check (public.is_staff());

create policy "messages : lecture" on public.messages
  for select using (public.owns_dossier(dossier_id) or public.is_staff());
create policy "messages : envoi" on public.messages
  for insert with check (
    sender_id = auth.uid() and (public.owns_dossier(dossier_id) or public.is_staff())
  );
create policy "messages : marquer lu" on public.messages
  for update using (public.owns_dossier(dossier_id) or public.is_staff())
  with check (public.owns_dossier(dossier_id) or public.is_staff());

create policy "notes internes : équipe uniquement" on public.internal_notes
  for all using (public.is_staff()) with check (public.is_staff());

create policy "notifications : les siennes" on public.notifications
  for select using (user_id = auth.uid());
create policy "notifications : marquer lue" on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications : création équipe" on public.notifications
  for insert with check (public.is_staff());

-- >>>>> supabase/migrations/20261102000003_storage.sql
-- =====================================================================
-- Stockage des fichiers
--   client-documents : pièces des candidats   (privé, chemin = <dossier_id>/<fichier>)
--   agency-files     : fichiers de l'agence    (privé, chemin = <dossier_id>/<fichier>)
--   public-media     : images du site (pays, témoignages) — public
-- Les fichiers privés ne sont servis que par URL signées à durée limitée.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('client-documents', 'client-documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png']),
  ('agency-files',     'agency-files',     false, 20971520, array['application/pdf', 'image/jpeg', 'image/png']),
  ('public-media',     'public-media',     true,  5242880,  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml'])
on conflict (id) do nothing;

-- Le premier dossier du chemin est l'identifiant du dossier candidat
create or replace function public.storage_dossier_id(object_name text)
returns uuid language sql immutable as $$
  select case
    when split_part(object_name, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(object_name, '/', 1)::uuid
  end
$$;

-- Pièces du candidat
create policy "client-documents : lecture" on storage.objects
  for select using (
    bucket_id = 'client-documents'
    and (public.is_staff() or public.owns_dossier(public.storage_dossier_id(name)))
  );
create policy "client-documents : dépôt" on storage.objects
  for insert with check (
    bucket_id = 'client-documents'
    and (public.is_staff() or public.owns_dossier(public.storage_dossier_id(name)))
  );
create policy "client-documents : suppression équipe" on storage.objects
  for delete using (bucket_id = 'client-documents' and public.is_staff());

-- Fichiers de l'agence : dépôt par l'équipe, lecture par le candidat concerné
create policy "agency-files : lecture" on storage.objects
  for select using (
    bucket_id = 'agency-files'
    and (public.is_staff() or public.owns_dossier(public.storage_dossier_id(name)))
  );
create policy "agency-files : écriture équipe" on storage.objects
  for all using (bucket_id = 'agency-files' and public.is_staff())
  with check (bucket_id = 'agency-files' and public.is_staff());

-- Médias publics : lecture libre (bucket public), écriture équipe
create policy "public-media : écriture équipe" on storage.objects
  for all using (bucket_id = 'public-media' and public.is_staff())
  with check (bucket_id = 'public-media' and public.is_staff());

-- >>>>> supabase/migrations/20261102000004_guards.sql
-- =====================================================================
-- Garde-fous complémentaires à la RLS (restrictions par colonne)
-- =====================================================================

-- Un candidat peut seulement marquer comme lus les messages de l'agence :
-- il ne peut ni modifier le texte, ni toucher à ses propres messages.
create or replace function public.guard_message_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    if new.body is distinct from old.body
       or new.sender_id is distinct from old.sender_id
       or new.dossier_id is distinct from old.dossier_id
       or new.created_at is distinct from old.created_at
       or old.sender_id = auth.uid() then
      raise exception 'Modification non autorisée';
    end if;
  end if;
  return new;
end $$;
create trigger messages_guard before update on public.messages
  for each row execute function public.guard_message_update();

-- Une notification ne peut être modifiée par son destinataire que pour la marquer lue
create or replace function public.guard_notification_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    if new.user_id is distinct from old.user_id
       or new.title is distinct from old.title
       or new.body is distinct from old.body
       or new.link is distinct from old.link
       or new.type is distinct from old.type then
      raise exception 'Modification non autorisée';
    end if;
  end if;
  return new;
end $$;
create trigger notifications_guard before update on public.notifications
  for each row execute function public.guard_notification_update();

-- >>>>> supabase/seed.sql
-- =====================================================================
-- AFRIGATE TRAVEL — données d'exemple
-- Tout contenu marqué [À COMPLÉTER] est un texte provisoire, à remplacer
-- depuis l'espace admin. AUCUNE information officielle n'est inventée ici.
-- Exécution : Supabase > SQL Editor (après les migrations), ou `supabase db reset`.
-- Rejouable : les pays existants (même slug) ne sont pas dupliqués.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Les 9 pays (couleurs d'accent issues des drapeaux, coordonnées des capitales
-- pour les arcs du globe 3D)
-- ---------------------------------------------------------------------
insert into public.countries
  (slug, iso_code, name, tagline, intro, accent_color, accent_color_alt, latitude, longitude, sort_order, seo_title, seo_description)
values
  ('france',     'FR', '{"fr":"France"}',      '{"fr":"[À COMPLÉTER] Accroche pour la France"}',      '{"fr":"<p>[À COMPLÉTER] Présentation des études en France.</p>"}',      '#0055A4', '#EF4135', 48.8566,   2.3522, 1, '{"fr":"Étudier en France"}',      '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en France avec AFRIGATE TRAVEL."}'),
  ('belgique',   'BE', '{"fr":"Belgique"}',    '{"fr":"[À COMPLÉTER] Accroche pour la Belgique"}',    '{"fr":"<p>[À COMPLÉTER] Présentation des études en Belgique.</p>"}',    '#FDDA24', '#EF3340', 50.8503,   4.3517, 2, '{"fr":"Étudier en Belgique"}',    '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Belgique avec AFRIGATE TRAVEL."}'),
  ('luxembourg', 'LU', '{"fr":"Luxembourg"}',  '{"fr":"[À COMPLÉTER] Accroche pour le Luxembourg"}',  '{"fr":"<p>[À COMPLÉTER] Présentation des études au Luxembourg.</p>"}',  '#00A1DE', '#EF3340', 49.6116,   6.1319, 3, '{"fr":"Étudier au Luxembourg"}',  '{"fr":"[À COMPLÉTER] Admission et visa pour étudier au Luxembourg avec AFRIGATE TRAVEL."}'),
  ('roumanie',   'RO', '{"fr":"Roumanie"}',    '{"fr":"[À COMPLÉTER] Accroche pour la Roumanie"}',    '{"fr":"<p>[À COMPLÉTER] Présentation des études en Roumanie.</p>"}',    '#002B7F', '#FCD116', 44.4268,  26.1025, 4, '{"fr":"Étudier en Roumanie"}',    '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Roumanie avec AFRIGATE TRAVEL."}'),
  ('pologne',    'PL', '{"fr":"Pologne"}',     '{"fr":"[À COMPLÉTER] Accroche pour la Pologne"}',     '{"fr":"<p>[À COMPLÉTER] Présentation des études en Pologne.</p>"}',     '#DC143C', null,      52.2297,  21.0122, 5, '{"fr":"Étudier en Pologne"}',     '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Pologne avec AFRIGATE TRAVEL."}'),
  ('hongrie',    'HU', '{"fr":"Hongrie"}',     '{"fr":"[À COMPLÉTER] Accroche pour la Hongrie"}',     '{"fr":"<p>[À COMPLÉTER] Présentation des études en Hongrie.</p>"}',     '#477050', '#CE2939', 47.4979,  19.0402, 6, '{"fr":"Étudier en Hongrie"}',     '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Hongrie avec AFRIGATE TRAVEL."}'),
  ('russie',     'RU', '{"fr":"Russie"}',      '{"fr":"[À COMPLÉTER] Accroche pour la Russie"}',      '{"fr":"<p>[À COMPLÉTER] Présentation des études en Russie.</p>"}',      '#0039A6', '#D52B1E', 55.7558,  37.6173, 7, '{"fr":"Étudier en Russie"}',      '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Russie avec AFRIGATE TRAVEL."}'),
  ('bielorussie','BY', '{"fr":"Biélorussie"}', '{"fr":"[À COMPLÉTER] Accroche pour la Biélorussie"}', '{"fr":"<p>[À COMPLÉTER] Présentation des études en Biélorussie.</p>"}', '#C8313E', '#4AA657', 53.9006,  27.5590, 8, '{"fr":"Étudier en Biélorussie"}', '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Biélorussie avec AFRIGATE TRAVEL."}'),
  ('chine',      'CN', '{"fr":"Chine"}',       '{"fr":"[À COMPLÉTER] Accroche pour la Chine"}',       '{"fr":"<p>[À COMPLÉTER] Présentation des études en Chine.</p>"}',       '#DE2910', '#FFDE00', 39.9042, 116.4074, 9, '{"fr":"Étudier en Chine"}',       '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Chine avec AFRIGATE TRAVEL."}')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------
-- Contenu d'exemple de chaque pays (uniquement pour les pays sans contenu).
-- Le nombre d'étapes, de sections et de documents est librement modifiable
-- ensuite, pays par pays, depuis l'admin.
-- ---------------------------------------------------------------------
do $$
declare
  c record;
  n text;
  en_n text;  -- « en France », « au Luxembourg »
begin
  for c in
    select * from public.countries co
    where not exists (select 1 from public.country_sections s where s.country_id = co.id)
  loop
    n := c.name ->> 'fr';
    en_n := case when c.slug = 'luxembourg' then 'au ' || n else 'en ' || n end;

    -- Sections de la page pays
    insert into public.country_sections (country_id, kind, title, body, sort_order) values
      (c.id, 'why',      jsonb_build_object('fr', 'Pourquoi étudier ' || en_n || ' ?'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Atouts du pays pour les étudiants.</p>'), 1),
      -- les sections admission / visa / documents affichent automatiquement les étapes et pièces du pays
      (c.id, 'admission', jsonb_build_object('fr', 'Procédure d''admission'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Présentation de la procédure d''admission.</p>'), 2),
      (c.id, 'visa',     jsonb_build_object('fr', 'Procédure de visa'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Présentation de la procédure de visa.</p>'), 3),
      (c.id, 'documents', jsonb_build_object('fr', 'Documents requis'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Précisions générales sur les documents (traductions, légalisations…).</p>'), 4),
      (c.id, 'timeline', jsonb_build_object('fr', 'Calendrier et délais'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Périodes de candidature, rentrées, délais de traitement.</p>'), 5),
      (c.id, 'costs',    jsonb_build_object('fr', 'Coûts estimés'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Frais de scolarité, logement, vie courante, frais de visa.</p>'), 6);

    -- Procédure d'admission
    insert into public.procedure_steps (country_id, procedure, title, description, duration_label, sort_order) values
      (c.id, 'admission', '{"fr":"[À COMPLÉTER] Étape d''admission 1"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 1),
      (c.id, 'admission', '{"fr":"[À COMPLÉTER] Étape d''admission 2"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 2),
      (c.id, 'admission', '{"fr":"[À COMPLÉTER] Étape d''admission 3"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 3);

    -- Procédure de visa
    insert into public.procedure_steps (country_id, procedure, title, description, duration_label, sort_order) values
      (c.id, 'visa', '{"fr":"[À COMPLÉTER] Étape de visa 1"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 1),
      (c.id, 'visa', '{"fr":"[À COMPLÉTER] Étape de visa 2"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 2),
      (c.id, 'visa', '{"fr":"[À COMPLÉTER] Étape de visa 3"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 3);

    -- Documents requis (exemples génériques à ajuster)
    insert into public.required_documents (country_id, procedure, name, description, sort_order) values
      (c.id, 'admission', '{"fr":"[À COMPLÉTER] Document 1"}', '{"fr":"[À COMPLÉTER] Précisions (format, traduction, légalisation…)"}', 1),
      (c.id, 'admission', '{"fr":"[À COMPLÉTER] Document 2"}', '{"fr":"[À COMPLÉTER] Précisions"}', 2),
      (c.id, 'visa',      '{"fr":"[À COMPLÉTER] Document 3"}', '{"fr":"[À COMPLÉTER] Précisions"}', 3);

    -- FAQ du pays
    insert into public.country_faqs (country_id, question, answer, sort_order) values
      (c.id, jsonb_build_object('fr', '[À COMPLÉTER] Question fréquente sur les études ' || en_n || ' ?'), '{"fr":"<p>[À COMPLÉTER] Réponse.</p>"}', 1),
      (c.id, jsonb_build_object('fr', '[À COMPLÉTER] Deuxième question sur les études ' || en_n || ' ?'), '{"fr":"<p>[À COMPLÉTER] Réponse.</p>"}', 2);

    -- Étapes du suivi de dossier (espace client), modifiables par pays
    insert into public.dossier_stage_templates (country_id, label, is_decision, sort_order) values
      (c.id, '{"fr":"Contrat signé"}',              false, 1),
      (c.id, '{"fr":"Dossier en préparation"}',     false, 2),
      (c.id, '{"fr":"Candidature envoyée"}',        false, 3),
      (c.id, '{"fr":"En attente de réponse"}',      false, 4),
      (c.id, '{"fr":"Décision d''admission"}',      true,  5),
      (c.id, '{"fr":"Demande de visa"}',            false, 6),
      (c.id, '{"fr":"Décision de visa"}',           true,  7),
      (c.id, '{"fr":"Départ"}',                     false, 8);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Contenus généraux
-- ---------------------------------------------------------------------
insert into public.site_stats (key, label, value, suffix, sort_order) values
  ('candidates', '{"fr":"Candidats accompagnés"}', 0, '+', 1),
  ('success',    '{"fr":"Taux de réussite"}',      0, '%', 2),
  ('countries',  '{"fr":"Pays de destination"}',   9, '',  3)
on conflict (key) do nothing;

insert into public.faqs (question, answer, sort_order)
select * from (values
  ('{"fr":"Comment se déroule l''accompagnement ?"}'::jsonb, '{"fr":"<p>L''accompagnement se fait en fonction des besoins de chaque candidat.</p><p>Avant la signature d''un contrat, le candidat a un entretien avec un membre de l''équipe Afrigate Travel afin d''analyser son profil. Il a tout le temps de poser ses questions sur la procédure avant de se décider et de signer un contrat avec l''agence.</p>"}'::jsonb, 1),
  ('{"fr":"Quels sont vos tarifs ?"}'::jsonb, '{"fr":"<p>Les frais varient selon le pays de destination. Ils sont disponibles sur la page de chaque pays : vous y trouverez le détail des coûts (frais d''accompagnement, scolarité, logement, vie courante, visa…).</p>"}'::jsonb, 2),
  ('{"fr":"Combien de temps dure la procédure ?"}'::jsonb, '{"fr":"<p>Une procédure dure en général <strong>4 à 5 mois</strong>, voire plus.</p><p>Sa durée dépend surtout de votre disponibilité et de votre niveau de préparation sur tous les plans : documentation, financement, etc.</p>"}'::jsonb, 3)
) v(question, answer, sort_order)
where not exists (select 1 from public.faqs);

insert into public.testimonials (author_name, author_detail, quote, is_published, sort_order)
select * from (values
  ('[À COMPLÉTER] Prénom N.', '{"fr":"[À COMPLÉTER] Étudiant·e en …"}'::jsonb, '{"fr":"[À COMPLÉTER] Témoignage d''exemple — à remplacer par un vrai témoignage."}'::jsonb, true, 1),
  ('[À COMPLÉTER] Prénom N.', '{"fr":"[À COMPLÉTER] Étudiant·e en …"}'::jsonb, '{"fr":"[À COMPLÉTER] Témoignage d''exemple — à remplacer par un vrai témoignage."}'::jsonb, true, 2)
) v(author_name, author_detail, quote, is_published, sort_order)
where not exists (select 1 from public.testimonials);

insert into public.site_settings (key, value, is_public) values
  ('agency',       '{"name":"AFRIGATE TRAVEL","slogan":"Votre voyage, notre mission","city":"Conakry","country":"Guinée"}', true),
  ('contact',      '{"phone":"+40 757 256 574","whatsapp":"40757256574","phone2":"+224 610 32 44 03","whatsapp2":"224610324403","email":"[À COMPLÉTER]","address":"Notre partenaire YL Group Consulting Voyage, à la T8 (Conakry, Guinée)"}', true),
  ('social',       '{"facebook":"","instagram":"","tiktok":"","linkedin":""}', true),
  ('booking',      '{"timezone":"Africa/Conakry","min_notice_hours":24,"max_days_ahead":30,"video_provider":"jitsi"}', false)
on conflict (key) do nothing;

-- Disponibilités d'exemple : du lundi au vendredi, 9 h – 17 h (heure de Conakry), créneaux de 30 min
insert into public.availability_rules (weekday, start_time, end_time, slot_minutes)
select d, '09:00', '17:00', 30 from generate_series(1, 5) d
where not exists (select 1 from public.availability_rules);
