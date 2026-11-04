"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { uploadPublicImage } from "@/app/actions/admin-content";

/** Champ image : téléversement dans le bucket public, ou URL collée à la main. */
export function ImageField({ name, defaultValue, folder, label }: { name: string; defaultValue?: string | null; folder: string; label: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium">{label}</span>
      {url && (
        <div className="relative h-32 w-56 overflow-hidden rounded-xl border">
          <Image src={url} alt="" fill sizes="224px" className="object-cover" unoptimized />
          <button type="button" onClick={() => setUrl("")} className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white" aria-label="Retirer l'image">
            <X className="size-3.5" />
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm hover:bg-muted">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} Téléverser
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const fd = new FormData();
              fd.set("file", file);
              fd.set("folder", folder);
              start(async () => {
                const res = await uploadPublicImage(fd);
                if (res.url) setUrl(res.url);
                setError(res.error);
              });
            }}
          />
        </label>
        <Input name={name} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="ou collez une URL https://…" className="h-9 max-w-sm flex-1" />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
