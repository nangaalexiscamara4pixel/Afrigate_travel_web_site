"use client";

import { useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading3, Italic, Link2, List, ListOrdered, Quote, Redo2, Undo2, Unlink } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Éditeur de texte riche (Tiptap). Le HTML produit est envoyé via un champ caché `name`
 * et assaini côté serveur à l'enregistrement.
 */
export function RichText({ name, defaultValue, label }: { name: string; defaultValue?: string; label?: string }) {
  const [html, setHtml] = useState(defaultValue ?? "");
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [3, 4] },
        link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" } },
      }),
    ],
    content: defaultValue ?? "",
    editorProps: {
      attributes: {
        class: "prose-content min-h-32 px-4 py-3 outline-none",
        ...(label ? { "aria-label": label } : {}),
      },
    },
    onUpdate: ({ editor }) => setHtml(editor.isEmpty ? "" : editor.getHTML()),
  });

  const btn = (active: boolean, onClick: () => void, label: string, Icon: typeof Bold) => (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn("flex size-8 items-center justify-center rounded-md hover:bg-muted", active && "bg-accent text-accent-foreground")}
    >
      <Icon className="size-4" />
    </button>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-input bg-card focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/20">
      <input type="hidden" name={name} value={html} />
      {editor && (
        <div className="flex flex-wrap gap-0.5 border-b bg-muted/40 p-1">
          {btn(editor.isActive("bold"), () => editor.chain().focus().toggleBold().run(), "Gras", Bold)}
          {btn(editor.isActive("italic"), () => editor.chain().focus().toggleItalic().run(), "Italique", Italic)}
          {btn(editor.isActive("heading", { level: 3 }), () => editor.chain().focus().toggleHeading({ level: 3 }).run(), "Intertitre", Heading3)}
          {btn(editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run(), "Liste à puces", List)}
          {btn(editor.isActive("orderedList"), () => editor.chain().focus().toggleOrderedList().run(), "Liste numérotée", ListOrdered)}
          {btn(editor.isActive("blockquote"), () => editor.chain().focus().toggleBlockquote().run(), "Citation", Quote)}
          {btn(editor.isActive("link"), () => {
            const prev = editor.getAttributes("link").href as string | undefined;
            const url = prompt("Adresse du lien (https://…)", prev ?? "https://");
            if (url === null) return;
            if (!url) editor.chain().focus().unsetLink().run();
            else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
          }, "Lien", Link2)}
          {editor.isActive("link") && btn(false, () => editor.chain().focus().unsetLink().run(), "Retirer le lien", Unlink)}
          <span className="mx-1 w-px bg-border" />
          {btn(false, () => editor.chain().focus().undo().run(), "Annuler", Undo2)}
          {btn(false, () => editor.chain().focus().redo().run(), "Rétablir", Redo2)}
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
