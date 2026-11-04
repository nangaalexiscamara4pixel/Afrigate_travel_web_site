"use client";

import { useRef, useState } from "react";
import { Download, FileText, Loader2, Upload } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DOCUMENT_STATUS } from "@/components/admin/ui";
import { createClient } from "@/lib/supabase/client";
import { confirmDocumentUpload, createDocumentUpload, getDownloadUrl } from "@/app/actions/client";
import { ACCEPT_ATTR, MAX_CLIENT_FILE, formatSize, isAllowedMime } from "@/lib/files";
import type { AgencyFile, DossierDocument } from "@/types/database";

async function openDownload(kind: "document" | "agency", id: string) {
  const res = await getDownloadUrl(kind, id);
  if ("url" in res && res.url) window.location.href = res.url;
  else alert(res.error ?? "Téléchargement impossible");
}

function UploadButton({ doc }: { doc: DossierDocument }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const router = useRouter();

  const onFile = async (file: File) => {
    setError(undefined);
    if (!isAllowedMime(file.type)) return setError("PDF, JPG ou PNG uniquement.");
    if (file.size > MAX_CLIENT_FILE) return setError("10 Mo maximum.");
    setBusy(true);
    try {
      const prep = await createDocumentUpload({ documentId: doc.id, fileName: file.name, mime: file.type, size: file.size });
      if ("error" in prep && prep.error) throw new Error(prep.error);
      const { path, token } = prep as { path: string; token: string };
      const { error: upErr } = await createClient().storage.from("client-documents").uploadToSignedUrl(path, token, file, { contentType: file.type });
      if (upErr) throw new Error(upErr.message);
      const done = await confirmDocumentUpload({ documentId: doc.id, path, fileName: file.name, mime: file.type, size: file.size });
      if ("error" in done && done.error) throw new Error(done.error);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid justify-items-end gap-1">
      <input
        ref={input}
        type="file"
        accept={ACCEPT_ATTR}
        className="sr-only"
        aria-label={`Déposer : ${doc.label.fr}`}
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
      />
      <Button size="sm" variant={doc.status === "needs_correction" ? "default" : "secondary"} disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <Loader2 className="animate-spin" /> : <Upload />} {doc.status === "needs_correction" ? "Renvoyer" : "Déposer"}
      </Button>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/** `readOnly` : aperçu de l'admin, sans dépôt ni téléchargement. */
export function DocumentsPanel({ documents, readOnly = false }: { documents: DossierDocument[]; readOnly?: boolean }) {
  const done = documents.filter((d) => d.status === "validated").length;
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">
        {done}/{documents.length} documents validés · formats acceptés : PDF, JPG, PNG (10 Mo max).
      </p>
      <ul className="grid gap-2">
        {documents.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
            <FileText className="size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{d.label.fr}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge variant={DOCUMENT_STATUS[d.status].variant}>{DOCUMENT_STATUS[d.status].label}</Badge>
                {d.file_name && (
                  <button disabled={readOnly} onClick={() => openDownload("document", d.id)} className="inline-flex items-center gap-1 hover:text-foreground disabled:pointer-events-none">
                    <Download className="size-3" /> {d.file_name} {d.size_bytes ? `(${formatSize(d.size_bytes)})` : ""}
                  </button>
                )}
              </div>
              {d.status === "needs_correction" && d.reviewer_comment && (
                <p className="mt-2 rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning">À corriger : {d.reviewer_comment}</p>
              )}
            </div>
            {!readOnly && ["missing", "needs_correction"].includes(d.status) && <UploadButton doc={d} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

const KIND_LABEL: Record<AgencyFile["kind"], string> = {
  contract: "Contrat",
  certificate: "Attestation",
  guide: "Guide",
  admission_letter: "Lettre d'admission",
  rejection_letter: "Lettre de réponse",
  other: "Document",
};

export function AgencyFilesPanel({ files, readOnly = false }: { files: AgencyFile[]; readOnly?: boolean }) {
  if (!files.length) return <p className="text-sm text-muted-foreground">Aucun document pour l&apos;instant.</p>;
  return (
    <ul className="grid gap-2">
      {files.map((f) => (
        <li key={f.id} className="flex items-center gap-3 rounded-xl border p-3">
          <FileText className={f.kind === "admission_letter" ? "size-5 text-success" : "size-5 text-muted-foreground"} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{f.title}</p>
            <p className="text-xs text-muted-foreground">
              {KIND_LABEL[f.kind]} · {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(f.created_at))} · {formatSize(f.size_bytes)}
            </p>
          </div>
          <Button size="sm" variant="outline" disabled={readOnly} onClick={() => openDownload("agency", f.id)}>
            <Download /> Télécharger
          </Button>
        </li>
      ))}
    </ul>
  );
}
