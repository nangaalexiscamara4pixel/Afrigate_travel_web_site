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
