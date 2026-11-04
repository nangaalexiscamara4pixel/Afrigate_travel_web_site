"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Sommaire collant de la page pays, dans le style de la barre du haut (fond bleu nuit plein,
 * texte clair), avec mise en évidence de la section visible.
 */
export function CountryNav({ items }: { items: { id: string; label: string }[] }) {
  const [current, setCurrent] = useState(items[0]?.id);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setCurrent(visible[0].target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    items.forEach((i) => {
      const el = document.getElementById(i.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [items]);

  // Garde le lien actif visible quand le sommaire défile horizontalement
  useEffect(() => {
    const ul = list.current;
    const active = ul?.querySelector<HTMLElement>(`[data-id="${current}"]`);
    if (!ul || !active) return;
    ul.scrollTo({ left: active.offsetLeft - ul.clientWidth / 2 + active.clientWidth / 2, behavior: "smooth" });
  }, [current]);

  return (
    <nav aria-label="Sommaire" className="dark">
      <ul
        ref={list}
        className="flex gap-1 overflow-x-auto rounded-full border border-white/10 bg-night/95 p-1.5 shadow-soft backdrop-blur-xl [scrollbar-width:none]"
      >
        {items.map((i) => (
          <li key={i.id} className="shrink-0">
            <a
              href={`#${i.id}`}
              data-id={i.id}
              aria-current={current === i.id ? "location" : undefined}
              className={cn(
                "block rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                current === i.id ? "bg-orange font-semibold text-night" : "text-white/85 hover:bg-white/10 hover:text-amber",
              )}
            >
              {i.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
