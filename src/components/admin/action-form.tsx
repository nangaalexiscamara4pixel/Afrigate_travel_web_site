"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Alert } from "@/components/ui/form-controls";
import { Button, type ButtonProps } from "@/components/ui/button";

type State = { error?: string; success?: string } | undefined;

/** Formulaire lié à une Server Action (form, state) avec affichage du résultat. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (state: State, form: FormData) => Promise<State>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error && <Alert variant="error" className="mt-3">{state.error}</Alert>}
      {state?.success && <Alert variant="success" className="mt-3">{state.success}</Alert>}
    </form>
  );
}

/** Bouton qui exécute une Server Action simple puis rafraîchit la page. */
export function ActionButton({
  run,
  confirmText,
  children,
  ...props
}: Omit<ButtonProps, "onClick"> & { run: () => Promise<unknown>; confirmText?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      {...props}
      disabled={pending || props.disabled}
      onClick={() => {
        if (confirmText && !confirm(confirmText)) return;
        start(async () => {
          const res = (await run()) as State;
          if (res?.error) alert(res.error);
          router.refresh();
        });
      }}
    >
      {children}
    </Button>
  );
}
