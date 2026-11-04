"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { markNotificationsRead } from "@/app/actions/client";
import type { Notification } from "@/types/database";
import { cn } from "@/lib/utils";

export function NotificationsBell({ items }: { items: Notification[] }) {
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const unread = items.filter((n) => !n.read_at).length;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        className="relative flex size-11 items-center justify-center rounded-full hover:bg-muted"
        aria-label={`Notifications${unread ? ` (${unread} non lues)` : ""}`}
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          if (!open && unread) start(async () => { await markNotificationsRead(); router.refresh(); });
        }}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 flex size-4.5 items-center justify-center rounded-full bg-orange text-[10px] font-bold text-night">{unread}</span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border bg-popover shadow-soft"
          >
            <p className="border-b px-4 py-3 text-sm font-semibold">Notifications</p>
            <ul className="max-h-96 overflow-y-auto">
              {items.length === 0 && <li className="p-4 text-sm text-muted-foreground">Aucune notification.</li>}
              {items.map((n) => (
                <li key={n.id} className={cn("border-b px-4 py-3 text-sm last:border-0", !n.read_at && "bg-accent/40")}>
                  <p className="font-medium">{n.title}</p>
                  {n.body && <p className="mt-0.5 text-muted-foreground">{n.body}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(n.created_at))}
                  </p>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
