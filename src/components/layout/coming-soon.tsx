import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/** Page d'attente pour les rubriques construites aux étapes suivantes. */
export function ComingSoon({ title, step, children }: { title: string; step: number; children?: React.ReactNode }) {
  const t = useTranslations("common");
  return (
    <main className="container-page flex min-h-[70svh] flex-col items-start justify-center gap-5 pt-32 pb-16">
      <Badge variant="todo">Étape {step}</Badge>
      {children}
      <h1 className="text-4xl font-semibold sm:text-6xl">{title}</h1>
      <p className="text-lg text-muted-foreground">{t("comingSoon")}</p>
      <Button asChild variant="outline">
        <Link href="/">
          <ArrowLeft /> {t("backHome")}
        </Link>
      </Button>
    </main>
  );
}
