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
