import { useTranslations } from "next-intl";
import { whatsappLink } from "@/config/site";

/** Bouton WhatsApp flottant, présent sur tout le site public. */
export function WhatsAppFab() {
  const t = useTranslations("common");
  return (
    <a
      href={whatsappLink(t("whatsappPrefill"))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("whatsappAria")}
      className="group fixed right-4 bottom-4 z-50 flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgb(37_211_102/0.7)] transition-transform duration-300 hover:scale-110 sm:right-6 sm:bottom-6"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-30 motion-reduce:hidden" />
      <svg viewBox="0 0 32 32" className="relative size-7 fill-current" aria-hidden>
        <path d="M16.04 3C9.4 3 4 8.38 4 15c0 2.32.66 4.5 1.82 6.35L4 29l7.86-1.78A12.06 12.06 0 0 0 16.04 27C22.68 27 28 21.62 28 15S22.68 3 16.04 3Zm0 21.8c-1.86 0-3.6-.5-5.1-1.38l-.36-.22-4.66 1.06 1.1-4.5-.24-.38A9.7 9.7 0 0 1 6.2 15c0-5.4 4.42-9.8 9.84-9.8 5.4 0 9.76 4.4 9.76 9.8s-4.36 9.8-9.76 9.8Zm5.38-7.34c-.3-.15-1.74-.86-2-.96-.28-.1-.48-.15-.68.15-.2.3-.78.96-.96 1.16-.18.2-.36.22-.66.08-.3-.15-1.26-.46-2.4-1.48-.88-.8-1.48-1.76-1.66-2.06-.18-.3 0-.46.13-.6.14-.14.3-.36.46-.54.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.68-1.64-.94-2.24-.24-.58-.5-.5-.68-.5h-.58c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5s1.07 2.9 1.22 3.1c.15.2 2.1 3.2 5.08 4.48.7.3 1.26.48 1.7.62.7.22 1.36.2 1.86.12.57-.08 1.74-.7 2-1.4.24-.68.24-1.26.17-1.38-.07-.13-.27-.2-.57-.35Z" />
      </svg>
    </a>
  );
}
