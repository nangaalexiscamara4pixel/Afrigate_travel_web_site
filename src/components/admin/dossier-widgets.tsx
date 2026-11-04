"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Download, Eye, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { staffDownloadUrl } from "@/app/actions/admin-dossiers";

type Kind = "document" | "agency";

async function download(kind: Kind, id: string) {
  const res = await staffDownloadUrl(kind, id, true);
  if (res.url) window.location.href = res.url;
  else alert(res.error);
}

/**
 * Visionneuse d'un fichier privé : PDF ou image affiché dans une fenêtre par-dessus la page,
 * avec boutons « Télécharger » et « Fermer » (touche Échap aussi).
 */
export function FileViewer({ kind, id, fileName, mime }: { kind: Kind; id: string; fileName: string; mime?: string | null }) {
  const [url, setUrl] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [dl, startDl] = useTransition();
  const isImage = mime?.startsWith("image/") || /\.(jpe?g|png)$/i.test(fileName);

  useEffect(() => {
    if (!url) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setUrl(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [url]);

  const open = () =>
    start(async () => {
      const res = await staffDownloadUrl(kind, id);
      if (res.url) setUrl(res.url);
      else alert(res.error);
    });

  return (
    <>
      <Button type="button" size="sm" variant="outline" disabled={pending} onClick={open}>
        {pending ? <Loader2 className="animate-spin" /> : <Eye />} Ouvrir
      </Button>
      <Button type="button" size="sm" variant="ghost" disabled={dl} onClick={() => startDl(() => download(kind, id))} aria-label={`Télécharger ${fileName}`}>
        {dl ? <Loader2 className="animate-spin" /> : <Download />}
      </Button>

      {url &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={fileName}
            className="fixed inset-0 z-[200] flex flex-col bg-black/80 p-3 backdrop-blur-sm sm:p-6"
            onClick={() => setUrl(null)}
          >
            <div className="mx-auto flex w-full max-w-5xl items-center gap-2 pb-3 text-white" onClick={(e) => e.stopPropagation()}>
              <p className="min-w-0 flex-1 truncate font-medium">{fileName}</p>
              <Button size="sm" variant="secondary" disabled={dl} onClick={() => startDl(() => download(kind, id))}>
                <Download /> Télécharger
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setUrl(null)} autoFocus>
                <X /> Fermer
              </Button>
            </div>
            <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 items-center justify-center overflow-hidden rounded-xl bg-white" onClick={(e) => e.stopPropagation()}>
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt={fileName} className="max-h-full max-w-full object-contain" />
              ) : (
                <iframe src={url} title={fileName} className="size-full" />
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
