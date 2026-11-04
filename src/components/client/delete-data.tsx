"use client";

import { useState, useTransition } from "react";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/form-controls";
import { requestDataDeletion } from "@/app/actions/client";

export function DeleteDataButton() {
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);
  if (sent) return <Alert variant="success">Votre demande a été transmise à l&apos;agence.</Alert>;
  return (
    <Button
      variant="outline"
      className="text-destructive"
      disabled={pending}
      onClick={() => {
        if (!confirm("Demander la suppression de toutes vos données ? Votre suivi de dossier ne sera plus accessible.")) return;
        start(async () => {
          await requestDataDeletion();
          setSent(true);
        });
      }}
    >
      <ShieldAlert /> Demander la suppression de mes données
    </Button>
  );
}
