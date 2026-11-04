// Tests unitaires du calcul de créneaux et du fichier .ics.
// Lancement : npm test   (Node 22.18+ exécute directement le TypeScript)
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeSlots, localDate, zonedToUtc } from "../src/lib/booking/slots.ts";
import { buildIcs } from "../src/lib/booking/ics.ts";

const base = {
  rules: [{ weekday: 2, start_time: "09:00", end_time: "11:00", slot_minutes: 30, timezone: "Africa/Conakry", is_active: true }],
  exceptions: [],
  busy: [],
  agencyTz: "Africa/Conakry",
  minNoticeHours: 0,
  daysAhead: 7,
};
// Lundi 30 novembre 2026, 08:00 UTC ; le mardi 1er décembre a 4 créneaux (9h, 9h30, 10h, 10h30)
const monday = new Date("2026-11-30T08:00:00Z");

test("conversion fuseau → UTC (Conakry = UTC+0, Paris = UTC+1 en hiver, UTC+2 en été)", () => {
  assert.equal(zonedToUtc("2026-12-01", "09:00", "Africa/Conakry").toISOString(), "2026-12-01T09:00:00.000Z");
  assert.equal(zonedToUtc("2026-12-01", "09:00", "Europe/Paris").toISOString(), "2026-12-01T08:00:00.000Z");
  assert.equal(zonedToUtc("2026-07-01", "09:00", "Europe/Paris").toISOString(), "2026-07-01T07:00:00.000Z");
  assert.deepEqual(localDate(new Date("2026-12-01T23:30:00Z"), "Asia/Shanghai").iso, "2026-12-02");
});

test("génère les créneaux d'une règle hebdomadaire", () => {
  const slots = computeSlots({ ...base, now: monday });
  assert.deepEqual(
    slots.map((s) => s.start),
    ["2026-12-01T09:00:00.000Z", "2026-12-01T09:30:00.000Z", "2026-12-01T10:00:00.000Z", "2026-12-01T10:30:00.000Z"],
  );
});

test("exclut les créneaux déjà réservés (pas de double réservation)", () => {
  const slots = computeSlots({ ...base, now: monday, busy: [{ starts_at: "2026-12-01T09:30:00Z", ends_at: "2026-12-01T10:00:00Z" }] });
  assert.equal(slots.length, 3);
  assert.ok(!slots.some((s) => s.start === "2026-12-01T09:30:00.000Z"));
});

test("respecte les jours bloqués et les plages bloquées", () => {
  assert.equal(computeSlots({ ...base, now: monday, exceptions: [{ date: "2026-12-01", start_time: null, end_time: null }] }).length, 0);
  const partial = computeSlots({ ...base, now: monday, exceptions: [{ date: "2026-12-01", start_time: "09:00", end_time: "10:00" }] });
  assert.deepEqual(partial.map((s) => s.start), ["2026-12-01T10:00:00.000Z", "2026-12-01T10:30:00.000Z"]);
});

test("respecte le délai de prévenance", () => {
  const slots = computeSlots({ ...base, now: new Date("2026-12-01T08:00:00Z"), minNoticeHours: 2, daysAhead: 3 });
  assert.deepEqual(slots.map((s) => s.start), ["2026-12-01T10:00:00.000Z", "2026-12-01T10:30:00.000Z"]);
});

test("ignore les règles désactivées", () => {
  const slots = computeSlots({ ...base, now: monday, rules: [{ ...base.rules[0], is_active: false }] });
  assert.equal(slots.length, 0);
});

test("fichier .ics valide", () => {
  const ics = buildIcs({
    uid: "abc@afrigate",
    start: new Date("2026-12-01T09:00:00Z"),
    end: new Date("2026-12-01T09:30:00Z"),
    summary: "Appel AFRIGATE TRAVEL; conseil, études",
    description: "Ligne 1\nLigne 2",
  });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART:20261201T090000Z\r\n/);
  assert.match(ics, /SUMMARY:Appel AFRIGATE TRAVEL\\; conseil\\, études/);
  assert.match(ics, /DESCRIPTION:Ligne 1\\nLigne 2/);
  assert.ok(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
});
