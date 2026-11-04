/**
 * Description des éléments éditables d'un pays (sections, étapes, documents, FAQ,
 * étapes de suivi). Partagée entre le formulaire générique (client) et les actions (serveur).
 */
export type FieldDef =
  | { name: string; label: string; type: "text"; localized?: boolean; required?: boolean }
  | { name: string; label: string; type: "textarea"; localized?: boolean }
  | { name: string; label: string; type: "rich"; localized?: boolean }
  | { name: string; label: string; type: "checkbox" }
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[] };

export type EntityKey = "section" | "step" | "document" | "faq" | "stage";

const PROCEDURES = [
  { value: "admission", label: "Admission" },
  { value: "visa", label: "Visa" },
  { value: "other", label: "Autre" },
];

export const ENTITIES: Record<
  EntityKey,
  { table: "country_sections" | "procedure_steps" | "required_documents" | "country_faqs" | "dossier_stage_templates"; title: string; titleField: string; scope?: string; fields: FieldDef[]; help?: string }
> = {
  section: {
    table: "country_sections",
    title: "Sections de la page",
    titleField: "title",
    help: "Les sections « Admission », « Visa » et « Documents » affichent automatiquement les étapes et pièces ci-dessous.",
    fields: [
      {
        name: "kind",
        label: "Type",
        type: "select",
        options: [
          { value: "why", label: "Pourquoi ce pays" },
          { value: "admission", label: "Admission (+ étapes)" },
          { value: "visa", label: "Visa (+ étapes)" },
          { value: "documents", label: "Documents (+ liste)" },
          { value: "timeline", label: "Calendrier / délais" },
          { value: "costs", label: "Coûts" },
          { value: "life", label: "Vie étudiante" },
          { value: "custom", label: "Section libre" },
        ],
      },
      { name: "title", label: "Titre", type: "text", localized: true, required: true },
      { name: "body", label: "Contenu", type: "rich", localized: true },
      { name: "is_visible", label: "Visible sur le site", type: "checkbox" },
    ],
  },
  step: {
    table: "procedure_steps",
    title: "Étapes de procédure",
    titleField: "title",
    scope: "procedure",
    fields: [
      { name: "procedure", label: "Procédure", type: "select", options: PROCEDURES },
      { name: "title", label: "Titre de l'étape", type: "text", localized: true, required: true },
      { name: "description", label: "Description", type: "rich", localized: true },
      { name: "duration_label", label: "Durée indicative", type: "text", localized: true },
    ],
  },
  document: {
    table: "required_documents",
    title: "Documents requis",
    titleField: "name",
    help: "« Pièce à téléverser » : le document apparaît dans l'espace client des nouveaux dossiers de ce pays.",
    fields: [
      { name: "procedure", label: "Procédure", type: "select", options: PROCEDURES },
      { name: "name", label: "Nom du document", type: "text", localized: true, required: true },
      { name: "description", label: "Précisions", type: "textarea", localized: true },
      { name: "is_mandatory", label: "Obligatoire", type: "checkbox" },
      { name: "client_upload", label: "Pièce à téléverser par le candidat", type: "checkbox" },
    ],
  },
  faq: {
    table: "country_faqs",
    title: "FAQ du pays",
    titleField: "question",
    fields: [
      { name: "question", label: "Question", type: "text", localized: true, required: true },
      { name: "answer", label: "Réponse", type: "rich", localized: true },
      { name: "is_published", label: "Publiée", type: "checkbox" },
    ],
  },
  stage: {
    table: "dossier_stage_templates",
    title: "Étapes du suivi de dossier (espace client)",
    titleField: "label",
    help: "Copiées dans chaque nouveau dossier de ce pays. « Étape de décision » : terminée = obtenue, échouée = refusée.",
    fields: [
      { name: "label", label: "Libellé", type: "text", localized: true, required: true },
      { name: "description", label: "Description", type: "textarea", localized: true },
      { name: "is_decision", label: "Étape de décision (obtenu / refusé)", type: "checkbox" },
    ],
  },
};
