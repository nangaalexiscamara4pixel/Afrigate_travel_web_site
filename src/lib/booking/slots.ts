// Calcul des créneaux de rendez-vous. Module pur (sans dépendance) : testé par tests/booking.test.ts.

export type Rule = { weekday: number; start_time: string; end_time: string; slot_minutes: number; timezone: string; is_active: boolean };
export type Exception = { date: string; start_time: string | null; end_time: string | null };
export type Busy = { starts_at: string; ends_at: string };
export type Slot = { start: string; end: string };

/** Décalage (ms) entre l'heure locale du fuseau `tz` et UTC à l'instant `date`. */
export function tzOffsetMs(date: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** « 2026-12-01 » + « 09:30 » dans le fuseau `tz` → instant UTC. Gère les changements d'heure. */
export function zonedToUtc(date: string, time: string, tz: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let utc = guess - tzOffsetMs(new Date(guess), tz);
  utc = guess - tzOffsetMs(new Date(utc), tz);
  return new Date(utc);
}

/** Date calendaire (AAAA-MM-JJ) et jour de semaine (0 = dimanche) d'un instant dans un fuseau. */
export function localDate(date: Date, tz: string): { iso: string; weekday: number; time: string } {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (t: string) => f.find((p) => p.type === t)!.value;
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { iso: `${get("year")}-${get("month")}-${get("day")}`, weekday, time: `${get("hour")}:${get("minute")}` };
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const toTime = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/**
 * Créneaux libres à partir de `now` : règles hebdomadaires actives, moins les jours/plages
 * bloqués, moins les rendez-vous existants, en respectant le délai de prévenance.
 */
export function computeSlots(opts: {
  rules: Rule[];
  exceptions: Exception[];
  busy: Busy[];
  now: Date;
  daysAhead: number;
  minNoticeHours: number;
  agencyTz: string;
}): Slot[] {
  const { rules, exceptions, busy, now, daysAhead, minNoticeHours, agencyTz } = opts;
  const earliest = now.getTime() + minNoticeHours * 3_600_000;
  const busyRanges = busy.map((b) => [new Date(b.starts_at).getTime(), new Date(b.ends_at).getTime()] as const);
  const today = localDate(now, agencyTz).iso;
  const slots: Slot[] = [];

  for (let i = 0; i <= daysAhead; i++) {
    const day = addDays(today, i);
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
    const dayExceptions = exceptions.filter((e) => e.date === day);
    if (dayExceptions.some((e) => !e.start_time || !e.end_time)) continue; // journée bloquée

    for (const rule of rules.filter((r) => r.is_active && r.weekday === weekday)) {
      for (let m = toMin(rule.start_time); m + rule.slot_minutes <= toMin(rule.end_time); m += rule.slot_minutes) {
        const blocked = dayExceptions.some((e) => m < toMin(e.end_time!) && m + rule.slot_minutes > toMin(e.start_time!));
        if (blocked) continue;
        const start = zonedToUtc(day, toTime(m), rule.timezone).getTime();
        const end = start + rule.slot_minutes * 60_000;
        if (start < earliest) continue;
        if (busyRanges.some(([bs, be]) => start < be && end > bs)) continue;
        slots.push({ start: new Date(start).toISOString(), end: new Date(end).toISOString() });
      }
    }
  }
  return slots.sort((a, b) => a.start.localeCompare(b.start));
}
