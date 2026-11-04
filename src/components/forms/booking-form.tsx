"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck2, ChevronLeft, ChevronRight, Loader2, Phone, Video } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, Field, Select, Textarea } from "@/components/ui/form-controls";
import { bookingSchema, type BookingInput } from "@/lib/validation";
import { bookAppointment } from "@/app/actions/booking";
import { dialCodes } from "@/config/dial-codes";
import { cn } from "@/lib/utils";

type Slot = { start: string; end: string };

const COMMON_TZ = ["Africa/Conakry", "Africa/Dakar", "Africa/Abidjan", "Africa/Lagos", "Africa/Douala", "Africa/Kinshasa", "Africa/Casablanca", "Europe/Paris", "Europe/Brussels", "Europe/Moscow", "Asia/Shanghai"];

const dayKey = (iso: string, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

export function BookingForm({ slots, countries }: { slots: Slot[]; countries: { slug: string; name: string }[] }) {
  const [tz, setTz] = useState("Africa/Conakry");
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [pending, start] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState<{ meetingUrl: string | null } | null>(null);
  const router = useRouter();

  // Fuseau horaire du candidat, détecté automatiquement
  useEffect(() => {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected) setTz(detected);
  }, []);

  const byDay = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots) {
      const k = dayKey(s.start, tz);
      map.set(k, [...(map.get(k) ?? []), s]);
    }
    return map;
  }, [slots, tz]);
  const days = [...byDay.keys()];
  const visibleDays = days.slice(weekOffset * 7, weekOffset * 7 + 7);

  const fmtDay = (k: string) =>
    new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${k}T12:00:00Z`));
  const fmtTime = (iso: string) => new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(new Date(iso));

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<BookingInput>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { dialCode: "224", mode: "phone", country: "", website: "", timezone: tz },
  });
  const mode = watch("mode");
  useEffect(() => setValue("timezone", tz), [tz, setValue]);

  const onSubmit = (v: BookingInput) => {
    setServerError(null);
    start(async () => {
      const res = await bookAppointment(v);
      if (res.ok) return setDone({ meetingUrl: res.meetingUrl });
      setServerError(res.error);
      Object.entries(res.fieldErrors ?? {}).forEach(([k, m]) => setError(k as keyof BookingInput, { message: m }));
      if (res.slotTaken) {
        setSlot(null);
        router.refresh();
      }
    });
  };

  if (done)
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="rounded-3xl border bg-card p-8 text-center shadow-soft sm:p-12">
        <CalendarCheck2 className="mx-auto size-14 text-success" />
        <h2 className="mt-4 text-2xl font-semibold">Demande de rendez-vous envoyée !</h2>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">
          {slot && `${fmtDay(dayKey(slot.start, tz))} à ${fmtTime(slot.start)} (${tz}). `}
          Un e-mail de confirmation avec l&apos;invitation pour votre agenda vient de vous être envoyé.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
      </motion.div>
    );

  if (!slots.length)
    return (
      <Alert variant="info">
        Aucun créneau n&apos;est disponible pour le moment. Écrivez-nous sur WhatsApp ou posez votre question : nous vous
        proposerons un horaire.
      </Alert>
    );

  return (
    <div className="grid gap-6 rounded-3xl border bg-card p-5 shadow-soft sm:p-8">
      {/* 1. Jour */}
      <section aria-labelledby="etape-jour">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="etape-jour" className="text-lg font-semibold">1. Choisissez un jour</h2>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Fuseau horaire
            <Select value={tz} onChange={(e) => setTz(e.target.value)} className="h-9 w-48 text-xs">
              {[...new Set([tz, ...COMMON_TZ])].map((z) => (
                <option key={z} value={z}>
                  {z.replace("_", " ")}
                </option>
              ))}
            </Select>
          </label>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="Jours précédents" disabled={weekOffset === 0} onClick={() => setWeekOffset((w) => w - 1)}>
            <ChevronLeft />
          </Button>
          <div className="grid flex-1 grid-cols-3 gap-2 sm:grid-cols-7">
            {visibleDays.map((k) => (
              <button
                key={k}
                onClick={() => {
                  setDay(k);
                  setSlot(null);
                }}
                aria-pressed={day === k}
                className={cn(
                  "rounded-xl border p-2 text-center text-sm transition-all",
                  day === k ? "border-orange bg-orange text-night shadow-glow" : "hover:border-orange/50 hover:bg-muted",
                )}
              >
                <span className="block font-medium capitalize">{fmtDay(k)}</span>
                <span className="text-xs opacity-75">{byDay.get(k)!.length} créneaux</span>
              </button>
            ))}
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Jours suivants"
            disabled={(weekOffset + 1) * 7 >= days.length}
            onClick={() => setWeekOffset((w) => w + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </section>

      {/* 2. Heure */}
      <AnimatePresence>
        {day && (
          <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} aria-labelledby="etape-heure" className="overflow-hidden">
            <h2 id="etape-heure" className="mb-3 text-lg font-semibold">2. Choisissez une heure</h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {byDay.get(day)?.map((s) => (
                <button
                  key={s.start}
                  onClick={() => {
                    setSlot(s);
                    setValue("startsAt", s.start, { shouldValidate: true });
                  }}
                  aria-pressed={slot?.start === s.start}
                  className={cn(
                    "rounded-xl border py-2.5 text-sm font-medium tabular-nums transition-all",
                    slot?.start === s.start ? "border-orange bg-orange text-night" : "hover:border-orange/50 hover:bg-muted",
                  )}
                >
                  {fmtTime(s.start)}
                </button>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3. Coordonnées */}
      <AnimatePresence>
        {slot && (
          <motion.form
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="relative grid gap-4"
            aria-labelledby="etape-infos"
          >
            <h2 id="etape-infos" className="text-lg font-semibold">3. Vos coordonnées</h2>
            <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
              <input tabIndex={-1} autoComplete="off" {...register("website")} />
            </div>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Type de rendez-vous">
              {(
                [
                  { v: "phone", label: "Appel téléphonique", icon: Phone },
                  { v: "video", label: "Visio (lien envoyé)", icon: Video },
                ] as const
              ).map((o) => (
                <label
                  key={o.v}
                  className={cn(
                    "flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium",
                    mode === o.v ? "border-orange bg-accent text-accent-foreground" : "hover:bg-muted",
                  )}
                >
                  <input type="radio" value={o.v} className="sr-only" {...register("mode")} />
                  <o.icon className="size-4" /> {o.label}
                </label>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="b-name" label="Nom complet" required error={errors.fullName?.message}>
                <Input id="b-name" autoComplete="name" {...register("fullName")} aria-invalid={!!errors.fullName || undefined} />
              </Field>
              <Field id="b-email" label="E-mail" required error={errors.email?.message}>
                <Input id="b-email" type="email" autoComplete="email" {...register("email")} aria-invalid={!!errors.email || undefined} />
              </Field>
            </div>
            <Field id="b-phone" label="Téléphone / WhatsApp" required error={errors.phone?.message}>
              <div className="flex gap-2">
                <Select aria-label="Indicatif" className="w-36 shrink-0" {...register("dialCode")}>
                  {dialCodes.map((d) => (
                    <option key={d.iso} value={d.code}>
                      {d.name} +{d.code}
                    </option>
                  ))}
                </Select>
                <Input id="b-phone" type="tel" autoComplete="tel-national" {...register("phone")} aria-invalid={!!errors.phone || undefined} />
              </div>
            </Field>
            <Field id="b-country" label="Pays visé">
              <Select id="b-country" {...register("country")}>
                <option value="">Pas encore décidé</option>
                {countries.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="b-reason" label="Motif de l'appel" required error={errors.reason?.message}>
              <Textarea id="b-reason" rows={3} {...register("reason")} aria-invalid={!!errors.reason || undefined} />
            </Field>
            <Field id="b-consent" label="" error={errors.consent?.message}>
              <label className="flex items-start gap-3 text-sm text-muted-foreground">
                <input id="b-consent" type="checkbox" className="mt-0.5 size-4 accent-[var(--brand-orange)]" {...register("consent")} />
                <span>
                  J&apos;accepte que mes données soient utilisées pour organiser ce rendez-vous (
                  <Link href="/confidentialite" className="text-highlight underline">
                    confidentialité
                  </Link>
                  ). <span className="text-destructive">*</span>
                </span>
              </label>
            </Field>
            {serverError && <Alert variant="error">{serverError}</Alert>}
            <Button type="submit" size="lg" disabled={pending} className="justify-self-start">
              {pending ? <Loader2 className="animate-spin" /> : <CalendarCheck2 />} Réserver ce créneau
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
