"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => string; remove: (id: string) => void };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** Widget Cloudflare Turnstile — affiché uniquement si NEXT_PUBLIC_TURNSTILE_SITE_KEY est défini. */
export function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const callback = useRef(onToken);
  callback.current = onToken;

  useEffect(() => {
    if (!SITE_KEY) return;
    const tryRender = () => {
      if (!ref.current || !window.turnstile || widget.current) return false;
      widget.current = window.turnstile.render(ref.current, { sitekey: SITE_KEY, callback: (t: string) => callback.current(t), language: "fr" });
      return true;
    };
    if (tryRender()) return;
    const id = setInterval(() => tryRender() && clearInterval(id), 300);
    return () => {
      clearInterval(id);
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, []);

  if (!SITE_KEY) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="lazyOnload" />
      <div ref={ref} />
    </>
  );
}
