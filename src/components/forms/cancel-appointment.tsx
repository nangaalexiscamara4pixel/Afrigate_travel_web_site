"use client";

import { useState, useTransition } from "react";
import { XCircle } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/form-controls";
import { cancelByToken } from "@/app/actions/booking";

export function CancelAppointmentButton({ token }: { token: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const router = useRouter();
  return (
    <div className="grid gap-2">
      {error && <Alert variant="error">{error}</Alert>}
      <Button
        variant="outline"
        className="justify-self-start text-destructive"
        disabled={pending}
        onClick={() => {
          if (!confirm("Annuler ce rendez-vous ?")) return;
          start(async () => {
            const res = await cancelByToken(token);
            if (!res.ok) setError(res.error);
            router.refresh();
          });
        }}
      >
        <XCircle /> Annuler le rendez-vous
      </Button>
    </div>
  );
}
