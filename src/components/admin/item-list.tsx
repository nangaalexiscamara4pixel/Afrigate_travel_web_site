"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/form-controls";
import { Badge } from "@/components/ui/badge";
import { ActionButton, ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { RichText } from "@/components/admin/rich-text";
import { ENTITIES, type EntityKey, type FieldDef } from "@/config/admin-entities";
import { deleteCountryItem, moveCountryItem, saveCountryItem } from "@/app/actions/admin-content";

type Row = Record<string, unknown> & { id: string };
const fr = (v: unknown) => (v && typeof v === "object" ? ((v as { fr?: string }).fr ?? "") : String(v ?? ""));

function FieldInput({ f, row }: { f: FieldDef; row?: Row }) {
  const value = row?.[f.name];
  const id = `${f.name}-${row?.id ?? "new"}`;
  switch (f.type) {
    case "checkbox":
      return (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name={f.name} defaultChecked={row ? Boolean(value) : true} className="size-4 accent-[var(--brand-orange)]" /> {f.label}
        </label>
      );
    case "select":
      return (
        <label className="grid gap-1 text-sm" htmlFor={id}>
          {f.label}
          <Select id={id} name={f.name} defaultValue={String(value ?? f.options[0].value)}>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </label>
      );
    case "rich":
      return (
        <div className="grid gap-1 text-sm">
          {f.label}
          <RichText name={f.name} defaultValue={fr(value)} label={f.label} />
        </div>
      );
    case "textarea":
      return (
        <label className="grid gap-1 text-sm" htmlFor={id}>
          {f.label}
          <Textarea id={id} name={f.name} rows={2} defaultValue={fr(value)} className="min-h-0" />
        </label>
      );
    default:
      return (
        <label className="grid gap-1 text-sm" htmlFor={id}>
          {f.label}
          <Input id={id} name={f.name} defaultValue={fr(value)} required={f.required} />
        </label>
      );
  }
}

function ItemForm({ kind, countryId, row, onDone }: { kind: EntityKey; countryId: string; row?: Row; onDone?: () => void }) {
  const def = ENTITIES[kind];
  return (
    <ActionForm action={saveCountryItem.bind(null, kind, countryId)} className="grid gap-3 rounded-xl bg-muted/50 p-4">
      {row && <input type="hidden" name="id" value={row.id} />}
      {def.fields.map((f) => (
        <FieldInput key={f.name} f={f} row={row} />
      ))}
      <div className="flex gap-2">
        <SubmitButton size="sm">Enregistrer</SubmitButton>
        {onDone && (
          <Button type="button" size="sm" variant="ghost" onClick={onDone}>
            Fermer
          </Button>
        )}
      </div>
    </ActionForm>
  );
}

/** Liste éditable (ajout, modification, suppression, ordre) d'un type d'élément d'un pays. */
export function ItemList({ kind, countryId, rows }: { kind: EntityKey; countryId: string; rows: Row[] }) {
  const def = ENTITIES[kind];
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const scoped = def.scope ? Object.groupBy(rows, (r) => String(r[def.scope!])) : { "": rows };

  return (
    <div className="grid gap-4">
      {def.help && <p className="text-sm text-muted-foreground">{def.help}</p>}
      {Object.entries(scoped).map(([scope, list]) => (
        <div key={scope} className="grid gap-2">
          {scope && <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">{scope === "admission" ? "Admission" : scope === "visa" ? "Visa" : "Autre"}</p>}
          <ol className="grid gap-2">
            {(list ?? []).map((r, i, arr) => (
              <li key={r.id} className="rounded-xl border bg-card">
                <div className="flex items-center gap-2 p-3">
                  <span className="w-6 text-center text-sm text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{fr(r[def.titleField]) || "(sans titre)"}</span>
                  {"kind" in r && <Badge variant="secondary">{String(r.kind)}</Badge>}
                  {(r.is_visible === false || r.is_published === false) && <Badge variant="outline">Masqué</Badge>}
                  <ActionButton size="icon" variant="ghost" aria-label="Monter" disabled={i === 0} run={() => moveCountryItem(kind, r.id, countryId, -1)}>
                    <ArrowUp />
                  </ActionButton>
                  <ActionButton size="icon" variant="ghost" aria-label="Descendre" disabled={i === arr.length - 1} run={() => moveCountryItem(kind, r.id, countryId, 1)}>
                    <ArrowDown />
                  </ActionButton>
                  <Button size="icon" variant="ghost" aria-label="Modifier" onClick={() => setEditing(editing === r.id ? null : r.id)}>
                    <Pencil />
                  </Button>
                  <ActionButton size="icon" variant="ghost" className="text-destructive" aria-label="Supprimer" confirmText="Supprimer cet élément ?" run={() => deleteCountryItem(kind, r.id, countryId)}>
                    <Trash2 />
                  </ActionButton>
                </div>
                {editing === r.id && (
                  <div className="border-t p-3">
                    <ItemForm kind={kind} countryId={countryId} row={r} onDone={() => setEditing(null)} />
                  </div>
                )}
              </li>
            ))}
          </ol>
        </div>
      ))}
      {!rows.length && <p className="text-sm text-muted-foreground">Aucun élément.</p>}
      {adding ? (
        <ItemForm kind={kind} countryId={countryId} onDone={() => setAdding(false)} />
      ) : (
        <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setAdding(true)}>
          <Plus /> Ajouter
        </Button>
      )}
    </div>
  );
}
