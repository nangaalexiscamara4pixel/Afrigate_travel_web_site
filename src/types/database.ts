/**
 * Types de la base Supabase, alignés sur supabase/migrations.
 * Une fois le projet Supabase branché, ce fichier peut être régénéré avec :
 *   npx supabase gen types typescript --project-id <id> > src/types/database.ts
 */
import type { Localized } from "@/lib/utils";

export type AppRole = "super_admin" | "counselor" | "client";
export type ProcedureKind = "admission" | "visa" | "other";
export type QuestionStatus = "new" | "in_progress" | "answered" | "archived";
export type ReplyChannel = "email" | "whatsapp";
export type AppointmentMode = "phone" | "video";
export type AppointmentStatus = "pending" | "confirmed" | "cancelled" | "completed" | "no_show";
export type DossierStatus = "active" | "completed" | "cancelled";
export type StepStatus = "pending" | "in_progress" | "completed" | "failed" | "skipped";
export type DocumentStatus = "missing" | "received" | "validated" | "needs_correction";
export type AgencyFileKind = "contract" | "certificate" | "guide" | "admission_letter" | "rejection_letter" | "other";
export type SectionKind = "why" | "admission" | "visa" | "documents" | "timeline" | "costs" | "life" | "custom";

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Profile = {
  id: string;
  role: AppRole;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  locale: string;
  timezone: string;
  created_at: string;
  updated_at: string;
};

export type Country = {
  id: string;
  slug: string;
  iso_code: string;
  name: Localized;
  tagline: Localized;
  intro: Localized;
  hero_image_url: string | null;
  card_image_url: string | null;
  accent_color: string;
  accent_color_alt: string | null;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
  sort_order: number;
  seo_title: Localized;
  seo_description: Localized;
  created_at: string;
  updated_at: string;
};

export type CountrySection = {
  id: string;
  country_id: string;
  kind: SectionKind;
  title: Localized;
  body: Localized;
  data: Json;
  is_visible: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ProcedureStep = {
  id: string;
  country_id: string;
  procedure: ProcedureKind;
  title: Localized;
  description: Localized;
  duration_label: Localized;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type RequiredDocument = {
  id: string;
  country_id: string;
  procedure: ProcedureKind;
  name: Localized;
  description: Localized;
  is_mandatory: boolean;
  client_upload: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type CountryFaq = {
  id: string;
  country_id: string;
  question: Localized;
  answer: Localized;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type DossierStageTemplate = {
  id: string;
  country_id: string;
  label: Localized;
  description: Localized;
  is_decision: boolean;
  sort_order: number;
  created_at: string;
};

export type Faq = {
  id: string;
  question: Localized;
  answer: Localized;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Testimonial = {
  id: string;
  author_name: string;
  author_detail: Localized;
  country_id: string | null;
  quote: Localized;
  photo_url: string | null;
  rating: number | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type SiteStat = {
  id: string;
  key: string;
  label: Localized;
  value: number;
  prefix: string;
  suffix: string;
  is_visible: boolean;
  sort_order: number;
};

export type SiteSetting = {
  key: string;
  value: Json;
  is_public: boolean;
  updated_at: string;
};

export type Question = {
  id: string;
  full_name: string;
  email: string;
  whatsapp: string | null;
  country_id: string | null;
  study_level: string | null;
  message: string;
  preferred_channel: ReplyChannel;
  status: QuestionStatus;
  assigned_to: string | null;
  consent_at: string;
  ip_hash: string | null;
  user_agent: string | null;
  created_at: string;
  updated_at: string;
};

export type QuestionReply = {
  id: string;
  question_id: string;
  channel: ReplyChannel;
  body: string;
  sent_by: string | null;
  provider: string | null;
  provider_message_id: string | null;
  delivery_status: string;
  created_at: string;
};

export type RateLimitHit = {
  id: number;
  bucket: string;
  created_at: string;
};

export type AvailabilityRule = {
  id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  slot_minutes: number;
  timezone: string;
  is_active: boolean;
  created_at: string;
};

export type AvailabilityException = {
  id: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
  reason: string | null;
  created_at: string;
};

export type Appointment = {
  id: string;
  question_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  country_id: string | null;
  reason: string;
  mode: AppointmentMode;
  starts_at: string;
  ends_at: string;
  candidate_timezone: string;
  status: AppointmentStatus;
  meeting_url: string | null;
  admin_note: string | null;
  reminder_sent_at: string | null;
  manage_token: string;
  consent_at: string;
  created_at: string;
  updated_at: string;
};

export type Dossier = {
  id: string;
  client_id: string;
  country_id: string;
  institution: string | null;
  program: string | null;
  intake: string | null;
  status: DossierStatus;
  counselor_id: string | null;
  contract_signed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DossierStep = {
  id: string;
  dossier_id: string;
  template_id: string | null;
  label: Localized;
  is_decision: boolean;
  status: StepStatus;
  client_note: string | null;
  sort_order: number;
  completed_at: string | null;
  updated_at: string;
};

export type DossierDocument = {
  id: string;
  dossier_id: string;
  required_document_id: string | null;
  label: Localized;
  status: DocumentStatus;
  storage_path: string | null;
  file_name: string | null;
  mime_type: "application/pdf" | "image/jpeg" | "image/png" | null;
  size_bytes: number | null;
  reviewer_comment: string | null;
  uploaded_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  sort_order: number;
  updated_at: string;
};

export type AgencyFile = {
  id: string;
  dossier_id: string;
  kind: AgencyFileKind;
  title: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  uploaded_by: string | null;
  created_at: string;
};

export type Message = {
  id: string;
  dossier_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
};

export type InternalNote = {
  id: string;
  dossier_id: string;
  author_id: string | null;
  body: string;
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
};

/** Colonnes ayant une valeur par défaut en base (facultatives à l'insertion). */
type DefaultedKeys = "id" | "created_at" | "updated_at";

type Table<Row, Optional extends keyof Row = never> = {
  Row: Row;
  Insert: Omit<Row, Extract<keyof Row, DefaultedKeys> | Optional> &
    Partial<Pick<Row, Extract<keyof Row, DefaultedKeys> | Optional>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, "role" | "full_name" | "email" | "phone" | "locale" | "timezone">;
      countries: Table<
        Country,
        | "tagline" | "intro" | "hero_image_url" | "card_image_url" | "accent_color" | "accent_color_alt"
        | "latitude" | "longitude" | "is_active" | "sort_order" | "seo_title" | "seo_description"
      >;
      country_sections: Table<CountrySection, "kind" | "body" | "data" | "is_visible" | "sort_order">;
      procedure_steps: Table<ProcedureStep, "description" | "duration_label" | "sort_order">;
      required_documents: Table<
        RequiredDocument,
        "procedure" | "description" | "is_mandatory" | "client_upload" | "sort_order"
      >;
      country_faqs: Table<CountryFaq, "answer" | "is_published" | "sort_order">;
      dossier_stage_templates: Table<DossierStageTemplate, "description" | "is_decision" | "sort_order">;
      faqs: Table<Faq, "answer" | "is_published" | "sort_order">;
      testimonials: Table<
        Testimonial,
        "author_detail" | "country_id" | "photo_url" | "rating" | "is_published" | "sort_order"
      >;
      site_stats: Table<SiteStat, "value" | "prefix" | "suffix" | "is_visible" | "sort_order">;
      site_settings: Table<SiteSetting, "is_public">;
      questions: Table<
        Question,
        "whatsapp" | "country_id" | "study_level" | "preferred_channel" | "status" | "assigned_to" | "ip_hash" | "user_agent"
      >;
      question_replies: Table<
        QuestionReply,
        "sent_by" | "provider" | "provider_message_id" | "delivery_status"
      >;
      rate_limit_hits: Table<RateLimitHit>;
      availability_rules: Table<AvailabilityRule, "slot_minutes" | "timezone" | "is_active">;
      availability_exceptions: Table<AvailabilityException, "start_time" | "end_time" | "reason">;
      appointments: Table<
        Appointment,
        | "question_id" | "country_id" | "mode" | "candidate_timezone" | "status" | "meeting_url"
        | "admin_note" | "reminder_sent_at" | "manage_token"
      >;
      dossiers: Table<
        Dossier,
        "institution" | "program" | "intake" | "status" | "counselor_id" | "contract_signed_at"
      >;
      dossier_steps: Table<
        DossierStep,
        "template_id" | "is_decision" | "status" | "client_note" | "sort_order" | "completed_at"
      >;
      dossier_documents: Table<
        DossierDocument,
        | "required_document_id" | "status" | "storage_path" | "file_name" | "mime_type" | "size_bytes"
        | "reviewer_comment" | "uploaded_at" | "reviewed_at" | "reviewed_by" | "sort_order"
      >;
      agency_files: Table<AgencyFile, "kind" | "uploaded_by">;
      messages: Table<Message, "read_at">;
      internal_notes: Table<InternalNote, "author_id">;
      notifications: Table<Notification, "body" | "link" | "read_at">;
    };
    Views: Record<string, never>;
    Functions: {
      is_staff: { Args: Record<string, never>; Returns: boolean };
      is_super_admin: { Args: Record<string, never>; Returns: boolean };
      owns_dossier: { Args: { p_dossier_id: string }; Returns: boolean };
    };
    Enums: {
      app_role: AppRole;
      procedure_kind: ProcedureKind;
      question_status: QuestionStatus;
      reply_channel: ReplyChannel;
      appointment_mode: AppointmentMode;
      appointment_status: AppointmentStatus;
      dossier_status: DossierStatus;
      step_status: StepStatus;
      document_status: DocumentStatus;
      agency_file_kind: AgencyFileKind;
    };
    CompositeTypes: Record<string, never>;
  };
};
