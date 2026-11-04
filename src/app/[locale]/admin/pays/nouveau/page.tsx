import type { Metadata } from "next";
import { PageHeader, Panel } from "@/components/admin/ui";
import { CountryForm } from "@/components/admin/country-form";

export const metadata: Metadata = { title: "Nouveau pays" };

export default function NewCountry() {
  return (
    <>
      <PageHeader title="Ajouter un pays" description="Le pays reste masqué tant que vous ne cochez pas « visible »." />
      <Panel>
        <CountryForm />
      </Panel>
    </>
  );
}
