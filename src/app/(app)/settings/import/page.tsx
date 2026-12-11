import type { Metadata } from "next";
import { CsvImport } from "@/features/imports/components/csv-import";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Importar" };

export default function ImportSettingsPage() {
  return (
    <Page>
      <div className="flex flex-col gap-6">
        <CsvImport />
      </div>
    </Page>
  );
}
