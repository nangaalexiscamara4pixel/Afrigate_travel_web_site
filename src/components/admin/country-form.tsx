"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/form-controls";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { RichText } from "@/components/admin/rich-text";
import { ImageField } from "@/components/admin/image-field";
import { Flag } from "@/components/flag";
import { saveCountry } from "@/app/actions/admin-content";
import type { Country } from "@/types/database";

function ColorInput({ name, label, defaultValue }: { name: string; label: string; defaultValue: string }) {
  const [v, setV] = useState(defaultValue);
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <span className="flex gap-2">
        <input type="color" value={v || "#000000"} onChange={(e) => setV(e.target.value)} className="h-11 w-14 cursor-pointer rounded-lg border bg-card" aria-label={`${label} (sélecteur)`} />
        <Input name={name} value={v} onChange={(e) => setV(e.target.value)} placeholder="#RRGGBB" />
      </span>
    </label>
  );
}

/** Informations générales d'un pays (création et modification). */
export function CountryForm({ country }: { country?: Country }) {
  const [iso, setIso] = useState(country?.iso_code ?? "");
  return (
    <ActionForm action={saveCountry} className="grid gap-4">
      {country && <input type="hidden" name="id" value={country.id} />}
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="grid gap-1 text-sm">
          Nom du pays
          <Input name="name" defaultValue={country?.name.fr} required />
        </label>
        <label className="grid gap-1 text-sm">
          Identifiant d&apos;URL
          <Input name="slug" defaultValue={country?.slug} placeholder="ex. canada" pattern="[a-z0-9-]+" required />
        </label>
        <label className="grid gap-1 text-sm">
          Code ISO (drapeau)
          <span className="flex items-center gap-2">
            <Input name="iso_code" value={iso} onChange={(e) => setIso(e.target.value.toUpperCase().slice(0, 2))} placeholder="FR" required />
            {iso.length === 2 && <Flag iso={iso} className="h-6 w-9 shrink-0" />}
          </span>
        </label>
      </div>
      <label className="grid gap-1 text-sm">
        Accroche (sous le nom)
        <Input name="tagline" defaultValue={country?.tagline.fr} />
      </label>
      <div className="grid gap-1 text-sm">
        Introduction
        <RichText name="intro" defaultValue={country?.intro.fr} label="Introduction" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <ColorInput name="accent_color" label="Couleur d'accent" defaultValue={country?.accent_color ?? "#F7731F"} />
        <ColorInput name="accent_color_alt" label="Couleur secondaire (facultatif)" defaultValue={country?.accent_color_alt ?? ""} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Latitude (arc du globe)
          <Input name="latitude" type="number" step="any" defaultValue={country?.latitude ?? ""} />
        </label>
        <label className="grid gap-1 text-sm">
          Longitude
          <Input name="longitude" type="number" step="any" defaultValue={country?.longitude ?? ""} />
        </label>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <ImageField name="hero_image_url" label="Image du bandeau" folder="pays" defaultValue={country?.hero_image_url} />
        <ImageField name="card_image_url" label="Image de la carte (accueil)" folder="pays" defaultValue={country?.card_image_url} />
      </div>
      <fieldset className="grid gap-3 rounded-xl border p-4">
        <legend className="px-1 text-sm font-medium">Référencement (Google)</legend>
        <label className="grid gap-1 text-sm">
          Titre SEO (70 caractères max)
          <Input name="seo_title" maxLength={70} defaultValue={country?.seo_title.fr} />
        </label>
        <label className="grid gap-1 text-sm">
          Description SEO (170 caractères max)
          <Textarea name="seo_description" maxLength={170} rows={2} className="min-h-0" defaultValue={country?.seo_description.fr} />
        </label>
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_active" defaultChecked={country?.is_active ?? false} className="size-4 accent-[var(--brand-orange)]" /> Pays visible sur le site
      </label>
      <SubmitButton className="justify-self-start">Enregistrer</SubmitButton>
    </ActionForm>
  );
}
