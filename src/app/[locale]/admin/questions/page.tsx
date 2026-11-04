import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { Mail, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader, QUESTION_STATUS, StatusBadge, formatDateTime } from "@/components/admin/ui";
import { Select } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";
import { Flag } from "@/components/flag";
import type { QuestionStatus } from "@/types/database";

export const metadata: Metadata = { title: "Questions" };

const STATUSES = Object.keys(QUESTION_STATUS) as QuestionStatus[];

export default async function QuestionsInbox({ searchParams }: { searchParams: Promise<{ statut?: string; pays?: string }> }) {
  const { statut, pays } = await searchParams;
  const supabase = await createClient();
  const { data: countries } = await supabase.from("countries").select("id, slug, iso_code, name").order("sort_order");

  let query = supabase.from("questions").select("*").order("created_at", { ascending: false }).limit(200);
  if (statut && STATUSES.includes(statut as QuestionStatus)) query = query.eq("status", statut as QuestionStatus);
  else query = query.neq("status", "archived");
  const country = countries?.find((c) => c.slug === pays);
  if (country) query = query.eq("country_id", country.id);
  const { data: questions } = await query;
  const byId = new Map((countries ?? []).map((c) => [c.id, c]));

  return (
    <>
      <PageHeader title="Questions des candidats" description="Boîte de réception — les archivées sont masquées par défaut." />

      <form className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-4">
        <label className="grid gap-1 text-sm">
          Statut
          <Select name="statut" defaultValue={statut ?? ""} className="w-44">
            <option value="">Toutes (hors archivées)</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {QUESTION_STATUS[s].label}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1 text-sm">
          Pays
          <Select name="pays" defaultValue={pays ?? ""} className="w-44">
            <option value="">Tous</option>
            {countries?.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name.fr}
              </option>
            ))}
          </Select>
        </label>
        <Button type="submit" variant="secondary">Filtrer</Button>
      </form>

      {!questions?.length ? (
        <EmptyState>Aucune question pour ces filtres.</EmptyState>
      ) : (
        <ul className="grid gap-2">
          {questions.map((q) => {
            const c = q.country_id ? byId.get(q.country_id) : null;
            return (
              <li key={q.id}>
                <Link
                  href={`/admin/questions/${q.id}`}
                  className="grid gap-2 rounded-2xl border bg-card p-4 transition-colors hover:border-orange/50 sm:grid-cols-[1fr_auto] sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {q.status === "new" && <span className="size-2 rounded-full bg-orange" aria-label="Non lue" />}
                      <span className="font-semibold">{q.full_name}</span>
                      {c && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Flag iso={c.iso_code} className="h-3 w-4.5" /> {c.name.fr}
                        </span>
                      )}
                      {q.preferred_channel === "whatsapp" ? (
                        <MessageCircle className="size-4 text-[#25D366]" aria-label="Réponse WhatsApp" />
                      ) : (
                        <Mail className="size-4 text-muted-foreground" aria-label="Réponse e-mail" />
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm text-muted-foreground">{q.message}</p>
                  </div>
                  <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                    <StatusBadge map={QUESTION_STATUS} value={q.status} />
                    <span className="text-xs text-muted-foreground">{formatDateTime(q.created_at)}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
