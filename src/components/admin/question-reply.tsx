"use client";

import { useActionState, useState, useTransition } from "react";
import { Archive, Mail, MessageCircle, RotateCcw, Send, Trash2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Alert, Textarea } from "@/components/ui/form-controls";
import { SubmitButton } from "@/components/forms/submit-button";
import { Panel } from "@/components/admin/ui";
import { deleteQuestion, logWhatsAppReply, replyByEmail, setQuestionStatus } from "@/app/actions/admin-questions";
import { whatsappLink } from "@/config/site";
import { cn } from "@/lib/utils";
import type { QuestionStatus, ReplyChannel } from "@/types/database";

export function QuestionReplyPanel({
  question,
  cloudApi,
}: {
  question: { id: string; fullName: string; whatsapp: string | null; preferred: ReplyChannel };
  cloudApi: boolean;
}) {
  const [channel, setChannel] = useState<ReplyChannel>(question.whatsapp ? question.preferred : "email");
  const [emailState, emailAction] = useActionState(replyByEmail, undefined);
  const [waState, setWaState] = useState<{ error?: string; success?: string }>();
  const [body, setBody] = useState(`Bonjour ${question.fullName.split(" ")[0]},\n\n`);
  const [pending, start] = useTransition();
  const router = useRouter();

  const sendWhatsApp = (direct: boolean) => {
    if (!question.whatsapp) return;
    // ouverture immédiate (dans le geste de l'utilisateur) pour éviter le blocage des pop-ups
    if (!direct) window.open(whatsappLink(body, question.whatsapp), "_blank", "noopener");
    start(async () => {
      setWaState(await logWhatsAppReply(question.id, body, direct));
      router.refresh();
    });
  };

  return (
    <Panel title="Répondre">
      <div className="mb-4 grid grid-cols-2 gap-2" role="tablist">
        {(["whatsapp", "email"] as const).map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={channel === c}
            disabled={c === "whatsapp" && !question.whatsapp}
            onClick={() => setChannel(c)}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border p-2.5 text-sm font-medium disabled:opacity-40",
              channel === c ? "border-orange bg-accent text-accent-foreground" : "hover:bg-muted",
            )}
          >
            {c === "whatsapp" ? <MessageCircle className="size-4" /> : <Mail className="size-4" />}
            {c === "whatsapp" ? "WhatsApp" : "E-mail"}
            {question.preferred === c && <span className="text-xs opacity-70">(préféré)</span>}
          </button>
        ))}
      </div>

      {channel === "email" ? (
        <form action={emailAction} className="grid gap-3">
          <input type="hidden" name="questionId" value={question.id} />
          <Textarea name="body" rows={8} value={body} onChange={(e) => setBody(e.target.value)} required />
          {emailState?.error && <Alert variant="error">{emailState.error}</Alert>}
          {emailState?.success && <Alert variant="success">{emailState.success}</Alert>}
          <SubmitButton className="justify-self-start">
            <Send /> Envoyer l&apos;e-mail
          </SubmitButton>
        </form>
      ) : (
        <div className="grid gap-3">
          <Textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Message WhatsApp" />
          {waState?.error && <Alert variant="error">{waState.error}</Alert>}
          {waState?.success && <Alert variant="success">{waState.success}</Alert>}
          <div className="flex flex-wrap gap-2">
            <Button variant="whatsapp" disabled={pending} onClick={() => sendWhatsApp(false)}>
              <MessageCircle /> Ouvrir WhatsApp et marquer répondue
            </Button>
            {cloudApi && (
              <Button variant="secondary" disabled={pending} onClick={() => sendWhatsApp(true)}>
                <Send /> Envoyer directement (API)
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">Le message pré-rempli s&apos;ouvre dans WhatsApp : il vous reste à appuyer sur « Envoyer ».</p>
        </div>
      )}
    </Panel>
  );
}

export function QuestionStatusControls({ id, status }: { id: string; status: QuestionStatus }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<void>, after?: () => void) =>
    start(async () => {
      await fn();
      after ? after() : router.refresh();
    });

  return (
    <Panel title="Actions">
      <div className="grid gap-2">
        {status !== "archived" ? (
          <Button variant="outline" disabled={pending} onClick={() => run(() => setQuestionStatus(id, "archived"))}>
            <Archive /> Archiver
          </Button>
        ) : (
          <Button variant="outline" disabled={pending} onClick={() => run(() => setQuestionStatus(id, "in_progress"))}>
            <RotateCcw /> Désarchiver
          </Button>
        )}
        {status === "answered" && (
          <Button variant="ghost" disabled={pending} onClick={() => run(() => setQuestionStatus(id, "in_progress"))}>
            Repasser « en cours »
          </Button>
        )}
        <Button
          variant="ghost"
          className="text-destructive"
          disabled={pending}
          onClick={() => {
            if (confirm("Supprimer définitivement cette question et son historique (demande RGPD) ?"))
              run(() => deleteQuestion(id), () => router.push("/admin/questions"));
          }}
        >
          <Trash2 /> Supprimer (RGPD)
        </Button>
      </div>
    </Panel>
  );
}
