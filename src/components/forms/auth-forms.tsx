"use client";

import { useActionState } from "react";
import { Link } from "@/i18n/navigation";
import { Input } from "@/components/ui/input";
import { Alert, Field } from "@/components/ui/form-controls";
import { SubmitButton } from "@/components/forms/submit-button";
import { requestPasswordReset, signIn, updatePassword } from "@/app/actions/auth";

export function SignInForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const [state, action] = useActionState(signIn, undefined);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="suite" value={next ?? ""} />
      {linkError && <Alert variant="warning">Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau.</Alert>}
      <Field id="email" label="E-mail">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field id="password" label="Mot de passe">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      {state?.error && <Alert variant="error">{state.error}</Alert>}
      <SubmitButton size="lg" className="w-full">Se connecter</SubmitButton>
      <Link href="/mot-de-passe-oublie" className="text-center text-sm text-muted-foreground hover:text-foreground">
        Mot de passe oublié ?
      </Link>
    </form>
  );
}

export function ResetRequestForm() {
  const [state, action] = useActionState(requestPasswordReset, undefined);
  return (
    <form action={action} className="grid gap-4">
      <Field id="email" label="E-mail">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      {state?.error && <Alert variant="error">{state.error}</Alert>}
      {state?.success && <Alert variant="success">{state.success}</Alert>}
      <SubmitButton size="lg" className="w-full">Recevoir un lien</SubmitButton>
      <Link href="/connexion" className="text-center text-sm text-muted-foreground hover:text-foreground">
        Retour à la connexion
      </Link>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action] = useActionState(updatePassword, undefined);
  return (
    <form action={action} className="grid gap-4">
      <Field id="password" label="Nouveau mot de passe" hint="10 caractères minimum.">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
      </Field>
      <Field id="confirm" label="Confirmer le mot de passe">
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required />
      </Field>
      {state?.error && <Alert variant="error">{state.error}</Alert>}
      <SubmitButton size="lg" className="w-full">Enregistrer</SubmitButton>
    </form>
  );
}
