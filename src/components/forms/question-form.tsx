"use client";

import { useState, useTransition } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, Field, Select, Textarea } from "@/components/ui/form-controls";
import { Turnstile } from "@/components/forms/turnstile";
import { questionSchema, type QuestionInput } from "@/lib/validation";
import { submitQuestion } from "@/app/actions/questions";
import { dialCodes, studyLevels } from "@/config/dial-codes";
import { cn } from "@/lib/utils";

type Props = { countries: { slug: string; name: string }[]; defaultCountry?: string };

export function QuestionForm({ countries, defaultCountry }: Props) {
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<QuestionInput>({
    resolver: zodResolver(questionSchema),
    defaultValues: {
      fullName: "",
      email: "",
      dialCode: "224",
      whatsapp: "",
      country: countries.some((c) => c.slug === defaultCountry) ? defaultCountry : "",
      studyLevel: "",
      message: "",
      channel: "whatsapp",
      website: "",
    },
  });
  const channel = watch("channel");

  const onSubmit = (values: QuestionInput) => {
    setServerError(null);
    startTransition(async () => {
      const res = await submitQuestion(values);
      if (res.ok) return setDone(true);
      setServerError(res.error);
      Object.entries(res.fieldErrors ?? {}).forEach(([k, m]) => setError(k as keyof QuestionInput, { message: m }));
    });
  };

  const aria = (name: keyof QuestionInput) => ({
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <AnimatePresence mode="wait">
      {done ? (
        <motion.div
          key="ok"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border bg-card p-8 text-center shadow-soft sm:p-12"
        >
          <CheckCircle2 className="mx-auto size-14 text-success" />
          <h2 className="mt-4 text-2xl font-semibold">Question envoyée !</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">
            Merci, nous vous répondons très vite par {channel === "whatsapp" ? "WhatsApp" : "e-mail"}. Un e-mail de
            confirmation vient de vous être envoyé.
          </p>
          <Button asChild size="lg" className="mt-6">
            <Link href="/rendez-vous">
              <CalendarDays /> Réserver un appel avec un conseiller
            </Link>
          </Button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          exit={{ opacity: 0, y: -10 }}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="relative grid gap-5 rounded-3xl border bg-card p-6 shadow-soft sm:p-8"
        >
          {/* Pot de miel : invisible pour les humains */}
          <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
            <label>
              Site web
              <input tabIndex={-1} autoComplete="off" {...register("website")} />
            </label>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="fullName" label="Nom complet" required error={errors.fullName?.message}>
              <Input id="fullName" autoComplete="name" {...register("fullName")} {...aria("fullName")} />
            </Field>
            <Field id="email" label="E-mail" required error={errors.email?.message}>
              <Input id="email" type="email" autoComplete="email" inputMode="email" {...register("email")} {...aria("email")} />
            </Field>
          </div>

          <Field
            id="whatsapp"
            label="Numéro WhatsApp"
            required={channel === "whatsapp"}
            error={errors.whatsapp?.message}
            hint="Choisissez l'indicatif de votre pays puis votre numéro."
          >
            <div className="flex gap-2">
              <Select aria-label="Indicatif" className="w-36 shrink-0" {...register("dialCode")}>
                {dialCodes.map((d) => (
                  <option key={d.iso} value={d.code}>
                    {d.name} +{d.code}
                  </option>
                ))}
              </Select>
              <Input id="whatsapp" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="6XX XX XX XX" {...register("whatsapp")} {...aria("whatsapp")} />
            </div>
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="country" label="Pays de destination souhaité">
              <Select id="country" {...register("country")}>
                <option value="">Je ne sais pas encore</option>
                {countries.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="studyLevel" label="Niveau d'études actuel">
              <Select id="studyLevel" {...register("studyLevel")}>
                <option value="">Choisir…</option>
                {studyLevels.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field id="message" label="Votre question" required error={errors.message?.message}>
            <Textarea id="message" rows={5} placeholder="Décrivez votre projet et votre question…" {...register("message")} {...aria("message")} />
          </Field>

          <fieldset className="grid gap-2">
            <legend className="mb-1.5 text-sm font-medium">Comment préférez-vous recevoir la réponse ?</legend>
            <Controller
              control={control}
              name="channel"
              render={({ field }) => (
                <div className="grid grid-cols-2 gap-3" role="radiogroup">
                  {(
                    [
                      { value: "whatsapp", label: "WhatsApp", icon: <span className="text-[#25D366]">●</span> },
                      { value: "email", label: "E-mail", icon: <Mail className="size-4" /> },
                    ] as const
                  ).map((o) => (
                    <label
                      key={o.value}
                      className={cn(
                        "flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition-all",
                        field.value === o.value ? "border-orange bg-accent text-accent-foreground shadow-glow" : "hover:bg-muted",
                      )}
                    >
                      <input
                        type="radio"
                        className="sr-only"
                        name={field.name}
                        value={o.value}
                        checked={field.value === o.value}
                        onChange={() => setValue("channel", o.value, { shouldValidate: true })}
                      />
                      {o.icon} {o.label}
                    </label>
                  ))}
                </div>
              )}
            />
          </fieldset>

          <Field id="consent" label="" error={errors.consent?.message}>
            <label className="flex items-start gap-3 text-sm text-muted-foreground">
              <input id="consent" type="checkbox" className="mt-0.5 size-4 accent-[var(--brand-orange)]" {...register("consent")} {...aria("consent")} />
              <span>
                J&apos;accepte que mes données soient utilisées par AFRIGATE TRAVEL pour répondre à ma demande, conformément à la{" "}
                <Link href="/confidentialite" className="text-highlight underline underline-offset-2">
                  politique de confidentialité
                </Link>
                . <span className="text-destructive">*</span>
              </span>
            </label>
          </Field>

          <Turnstile onToken={(t) => setValue("turnstileToken", t)} />

          {serverError && <Alert variant="error">{serverError}</Alert>}

          <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto sm:justify-self-start">
            {pending ? <Loader2 className="animate-spin" /> : <Send />} Envoyer ma question
          </Button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
