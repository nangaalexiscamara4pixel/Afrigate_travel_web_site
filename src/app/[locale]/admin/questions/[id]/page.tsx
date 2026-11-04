import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MessageCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { Panel, QUESTION_STATUS, StatusBadge, formatDateTime } from "@/components/admin/ui";
import { QuestionReplyPanel, QuestionStatusControls } from "@/components/admin/question-reply";
import { studyLevels } from "@/config/dial-codes";
import { isCloudApiEnabled } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Question" };

export default async function QuestionDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: q } = await supabase.from("questions").select("*").eq("id", id).maybeSingle();
  if (!q) notFound();
  if (q.status === "new") await supabase.from("questions").update({ status: "in_progress" }).eq("id", id);

  const [{ data: replies }, { data: country }] = await Promise.all([
    supabase.from("question_replies").select("*").eq("question_id", id).order("created_at"),
    q.country_id ? supabase.from("countries").select("name").eq("id", q.country_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  const authorIds = [...new Set((replies ?? []).map((r) => r.sent_by).filter(Boolean))] as string[];
  const { data: authors } = authorIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", authorIds)
    : { data: [] };
  const authorName = new Map((authors ?? []).map((a) => [a.id, a.full_name]));

  return (
    <>
      <Link href="/admin/questions" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Boîte de réception
      </Link>
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-5">
          <Panel>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold">{q.full_name}</h1>
                <p className="text-sm text-muted-foreground">Reçue le {formatDateTime(q.created_at)}</p>
              </div>
              <StatusBadge map={QUESTION_STATUS} value={q.status === "new" ? "in_progress" : q.status} />
            </div>
            <p className="mt-5 text-base whitespace-pre-wrap">{q.message}</p>
          </Panel>

          <Panel title="Historique des réponses">
            {!replies?.length ? (
              <p className="text-sm text-muted-foreground">Aucune réponse pour l&apos;instant.</p>
            ) : (
              <ol className="grid gap-3">
                {replies.map((r) => (
                  <li key={r.id} className="rounded-xl bg-muted p-4 text-sm">
                    <p className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                      {r.channel === "email" ? <Mail className="size-3.5" /> : <MessageCircle className="size-3.5 text-[#25D366]" />}
                      {r.channel === "email" ? "E-mail" : "WhatsApp"} · {formatDateTime(r.created_at)}
                      {r.sent_by && authorName.get(r.sent_by) && ` · ${authorName.get(r.sent_by)}`}
                      {r.delivery_status === "not_sent_dev" && " · non envoyé (Resend non configuré)"}
                    </p>
                    <p className="whitespace-pre-wrap">{r.body}</p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <QuestionReplyPanel
            question={{ id: q.id, fullName: q.full_name, whatsapp: q.whatsapp, preferred: q.preferred_channel }}
            cloudApi={isCloudApiEnabled()}
          />
        </div>

        <div className="grid content-start gap-5">
          <Panel title="Candidat">
            <dl className="grid gap-2 text-sm">
              <div><dt className="text-muted-foreground">E-mail</dt><dd><a className="text-highlight hover:underline" href={`mailto:${q.email}`}>{q.email}</a></dd></div>
              <div><dt className="text-muted-foreground">WhatsApp</dt><dd>{q.whatsapp ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Destination</dt><dd>{country?.name?.fr ?? "Non précisée"}</dd></div>
              <div><dt className="text-muted-foreground">Niveau d&apos;études</dt><dd>{studyLevels.find((l) => l.value === q.study_level)?.label ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Réponse souhaitée</dt><dd>{q.preferred_channel === "whatsapp" ? "WhatsApp" : "E-mail"}</dd></div>
              <div><dt className="text-muted-foreground">Consentement RGPD</dt><dd>{formatDateTime(q.consent_at)}</dd></div>
            </dl>
          </Panel>
          <QuestionStatusControls id={q.id} status={q.status} />
        </div>
      </div>
    </>
  );
}
