import { buttonClass } from "@/components/ui/button";

export function ExportData() {
  return (
    <section aria-labelledby="export-data" className="flex flex-col gap-3 rounded-card surface p-5 text-text">
      <h2 id="export-data" className="font-label text-xs font-bold tracking-[0.1em] text-muted uppercase">
        Exportar meus dados
      </h2>
      <p className="text-sm text-muted">
        O JSON traz tudo: perfil, biblioteca, jornadas, reviews e diário, com links das suas imagens válidos por 7 dias.
        O CSV traz só a biblioteca, pronta para abrir numa planilha.
      </p>
      <div className="flex flex-wrap gap-2">
        <a href="/api/export?format=json" download className={buttonClass("secondary")}>
          Baixar JSON completo
        </a>
        <a href="/api/export?format=csv" download className={buttonClass("secondary")}>
          Baixar CSV da biblioteca
        </a>
      </div>
    </section>
  );
}
