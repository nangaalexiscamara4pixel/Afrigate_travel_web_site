import { z } from "zod";

/** Numéro national (chiffres et espaces), combiné à l'indicatif pour donner un E.164. */
const nationalNumber = z
  .string()
  .trim()
  .regex(/^[0-9 ]{6,15}$/, "Numéro invalide (chiffres uniquement)");

export const questionSchema = z
  .object({
    fullName: z.string().trim().min(2, "Indiquez votre nom complet").max(120),
    email: z.email("Adresse e-mail invalide").max(200),
    dialCode: z.string().regex(/^\d{1,4}$/),
    whatsapp: nationalNumber.or(z.literal("")),
    country: z.string().max(60).optional(),
    studyLevel: z.string().max(40).optional(),
    message: z.string().trim().min(10, "Votre question doit contenir au moins 10 caractères").max(5000),
    channel: z.enum(["whatsapp", "email"]),
    consent: z.literal(true, { error: "Votre accord est nécessaire pour traiter votre demande" }),
    website: z.string().max(0).optional(), // pot de miel anti-robots : doit rester vide
    turnstileToken: z.string().optional(),
  })
  .refine((v) => v.channel !== "whatsapp" || v.whatsapp.length > 0, {
    path: ["whatsapp"],
    message: "Indiquez votre numéro WhatsApp pour une réponse par WhatsApp",
  });

export type QuestionInput = z.infer<typeof questionSchema>;

export const bookingSchema = z.object({
  startsAt: z.iso.datetime({ offset: true }),
  fullName: z.string().trim().min(2, "Indiquez votre nom complet").max(120),
  email: z.email("Adresse e-mail invalide").max(200),
  dialCode: z.string().regex(/^\d{1,4}$/),
  phone: nationalNumber,
  country: z.string().max(60).optional(),
  reason: z.string().trim().min(5, "Précisez le motif de l'appel").max(1000),
  mode: z.enum(["phone", "video"]),
  timezone: z.string().min(1).max(64),
  consent: z.literal(true, { error: "Votre accord est nécessaire pour réserver" }),
  website: z.string().max(0).optional(),
});

export type BookingInput = z.infer<typeof bookingSchema>;

export function toE164(dialCode: string, national: string): string {
  return `+${dialCode}${national.replace(/\D/g, "").replace(/^0+/, "")}`;
}
