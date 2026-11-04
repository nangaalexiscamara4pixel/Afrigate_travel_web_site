"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Send } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form-controls";
import type { Message } from "@/types/database";
import { cn } from "@/lib/utils";

/**
 * Fil d'échanges candidat ↔ agence. Utilisé dans l'espace client et dans l'admin
 * (`send` est la Server Action correspondante). Rafraîchissement automatique toutes les 30 s.
 */
export function MessagesPanel({
  messages,
  meId,
  names,
  send,
  readOnly = false,
}: {
  messages: Message[];
  meId: string;
  names: Record<string, string>;
  send: (body: string) => Promise<{ ok?: boolean; error?: string }>;
  /** Aperçu de l'admin : fil affiché sans formulaire d'envoi. */
  readOnly?: boolean;
}) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const router = useRouter();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setInterval(() => router.refresh(), 30_000);
    return () => clearInterval(id);
  }, [router]);
  useEffect(() => end.current?.scrollIntoView({ block: "nearest" }), [messages.length]);

  return (
    <div className="grid gap-3">
      <div className="grid max-h-[28rem] gap-3 overflow-y-auto rounded-xl bg-muted/50 p-3" aria-live="polite">
        {messages.length === 0 && <p className="p-4 text-center text-sm text-muted-foreground">Aucun message. Écrivez-nous ici !</p>}
        {messages.map((m) => {
          const mine = m.sender_id === meId;
          return (
            <div key={m.id} className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm", mine ? "justify-self-end rounded-br-sm bg-orange text-night" : "justify-self-start rounded-bl-sm bg-card shadow-soft")}>
              <p className="whitespace-pre-wrap">{m.body}</p>
              <p className={cn("mt-1 text-[11px]", mine ? "text-night/70" : "text-muted-foreground")}>
                {names[m.sender_id] ?? ""} · {new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date(m.created_at))}
              </p>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      {!readOnly && (
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!body.trim()) return;
          start(async () => {
            const res = await send(body);
            if (res.error) return setError(res.error);
            setBody("");
            setError(undefined);
            router.refresh();
          });
        }}
      >
        <Textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Votre message…" aria-label="Votre message" className="min-h-0" />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" size="sm" disabled={pending || !body.trim()} className="justify-self-end">
          {pending ? <Loader2 className="animate-spin" /> : <Send />} Envoyer
        </Button>
      </form>
      )}
    </div>
  );
}
