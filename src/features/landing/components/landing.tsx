import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { coverUrl } from "@/lib/integrations/igdb/client";
import { SiteFooter } from "@/components/site-footer";

const COVERS = [
  { title: "Elden Ring", image: "co4jni" },
  { title: "Persona 4 Golden", image: "co1n1x" },
  { title: "Bloodborne", image: "cob99l" },
  { title: "The Legend of Zelda: Breath of the Wild", image: "co3p2d" },
  { title: "Red Dead Redemption 2", image: "co1q1f" },
  { title: "Cyberpunk 2077", image: "coaih8" },
];

function Tile({ index, className }: { index: number; className?: string }) {
  const cover = COVERS[index % COVERS.length];
  return (
    <div
      className={`relative aspect-[3/4] overflow-hidden rounded-[calc(var(--card-radius)*0.45)] bg-surface-raised ${className ?? ""}`}
    >
      <Image src={coverUrl(cover.image)} alt="" fill sizes="160px" className="object-cover" />
    </div>
  );
}

function Floppy({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <path
        d="M12 4h66l14 14v70a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z"
        fill="var(--surface-solid)"
        stroke="var(--page-text)"
        strokeWidth="2"
      />
      <rect
        x="28"
        y="4"
        width="40"
        height="24"
        rx="2"
        fill="var(--surface-raised)"
        stroke="var(--page-text)"
        strokeWidth="2"
      />
      <rect x="54" y="8" width="8" height="16" rx="1" fill="var(--page-text)" />
      <rect x="18" y="44" width="64" height="44" rx="3" fill="var(--accent)" />
      <text
        x="50"
        y="62"
        textAnchor="middle"
        fontSize="6"
        letterSpacing="1.2"
        fill="var(--accent-contrast)"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        MEMORY CARD
      </text>
      <text
        x="50"
        y="80"
        textAnchor="middle"
        fontSize="15"
        fontWeight="700"
        fill="var(--accent-contrast)"
        style={{ fontFamily: "var(--font-heading)" }}
      >
        SAVE
      </text>
    </svg>
  );
}

function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function LibraryDemo() {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {[0, 1, 4, 3].map((index) => (
        <div key={index} className="relative">
          <Tile index={index} />
          {index === 1 && (
            <span className="absolute -top-1.5 -right-1.5 rounded-pill bg-accent-fill px-1.5 py-0.5 font-label text-[8px] font-bold text-accent-fill-contrast">
              MINHA CAPA
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function KanbanDemo() {
  return (
    <div className="relative grid grid-cols-3 gap-1.5 font-label text-[9px] tracking-[0.08em] text-muted uppercase">
      {["Backlog", "Jogando", "Zerado"].map((column) => (
        <div key={column} className="flex h-28 flex-col gap-1.5 rounded-[6px] bg-surface-raised p-1.5">
          {column}
        </div>
      ))}
      <div className="absolute top-6 left-0 w-[calc((100%-0.75rem)/3)] animate-[lp-kanban_5s_var(--ease-spring)_infinite] px-1.5">
        <div className="flex items-center gap-1.5 rounded-[5px] border border-border bg-surface-solid p-1 shadow-lg">
          <Tile index={3} className="w-5 shrink-0" />
          <span className="truncate text-text normal-case">{COVERS[3].title}</span>
        </div>
      </div>
    </div>
  );
}

function TimelineDemo() {
  const bars = [
    { left: "2%", width: "22%" },
    { left: "18%", width: "30%" },
    { left: "40%", width: "14%" },
    { left: "52%", width: "40%" },
  ];
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-6 font-label text-[9px] text-muted uppercase">
        {["jan", "mar", "mai", "jul", "set", "nov"].map((month) => (
          <span key={month}>{month}</span>
        ))}
      </div>
      {bars.map((bar, index) => (
        <div key={index} className="relative h-5 rounded bg-surface-raised">
          <span
            className="absolute inset-y-0 origin-left animate-[lp-grow_4s_var(--ease-out-expo)_infinite] rounded bg-accent"
            style={{ left: bar.left, width: bar.width, animationDelay: `${index * 180}ms` }}
          />
        </div>
      ))}
    </div>
  );
}

function RouletteDemo() {
  return (
    <div className="flex items-center gap-4">
      <div className="relative h-32 w-24 overflow-hidden rounded-[8px] ring-2 ring-accent">
        <div className="flex animate-[lp-reel_4.5s_var(--ease-spring)_infinite] flex-col">
          {[4, 0, 2, 1].map((index) => (
            <Tile key={index} index={index} className="h-32 w-24 rounded-none" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1 font-label text-[10px] text-muted">
        <span>ALTA · 4×</span>
        <span>MÉDIA · 2×</span>
        <span>BAIXA · 1×</span>
      </div>
    </div>
  );
}

function JournalDemo() {
  return (
    <div className="flex flex-col gap-2 rounded-[8px] bg-surface-raised p-3">
      <span className="font-label text-[9px] text-muted">SESSÃO · 12 NOV</span>
      {["92%", "78%", "55%"].map((width, index) => (
        <span
          key={width}
          className="h-2 origin-left animate-[lp-grow_5s_ease-out_infinite] rounded-full bg-border-strong"
          style={{ width, animationDelay: `${index * 400}ms` }}
        />
      ))}
      <span className="mt-1 self-start rounded-pill bg-accent-fill px-2 py-0.5 font-label text-[9px] font-bold text-accent-fill-contrast">
        NOTA 9,5
      </span>
    </div>
  );
}

function ThemeDemo() {
  return (
    <div className="flex items-center gap-3">
      <div className="size-24 shrink-0 animate-[lp-theme_6s_ease-in-out_infinite] bg-accent shadow-lg" />
      <div className="flex flex-col gap-2">
        {["#7FD1FF", "#FFB86B", "#C2461F"].map((color) => (
          <span key={color} className="size-6 rounded-full ring-2 ring-border" style={{ background: color }} />
        ))}
      </div>
    </div>
  );
}

const FEATURES: Array<{ title: string; body: string; demo: ReactNode }> = [
  {
    title: "Biblioteca com memória",
    body: "Busque qualquer jogo na IGDB, organize por status e troque a capa oficial pela sua.",
    demo: <LibraryDemo />,
  },
  {
    title: "Kanban da jogatina",
    body: "Arraste do backlog para o jogando, e do jogando para o zerado.",
    demo: <KanbanDemo />,
  },
  {
    title: "Linha do tempo",
    body: "Quando começou, quando terminou: cada jogo no seu ano, mês a mês.",
    demo: <TimelineDemo />,
  },
  {
    title: "Roleta do backlog",
    body: "Sem saber o que jogar? Sorteie, com mais chance para o que você priorizou.",
    demo: <RouletteDemo />,
  },
  {
    title: "Diário e reviews",
    body: "Anote cada sessão, guarde screenshots e escreva a review quando zerar.",
    demo: <JournalDemo />,
  },
  {
    title: "Do seu jeito",
    body: "Cor, fonte, vidro e fundo: o app e o seu perfil público com a sua cara.",
    demo: <ThemeDemo />,
  },
];

function roll(value: number) {
  return (
    <>
      <span aria-hidden="true" className="lp-roll-view" style={{ "--num": value } as CSSProperties} />
      <span className="sr-only">{value}</span>
    </>
  );
}

/** Landing and sign-in in one page: the login card sits in the hero, features below. */
export function Landing({ login }: { login: ReactNode }) {
  return (
    <>
      <main className="flex flex-1 flex-col gap-20 pb-16 sm:gap-28">
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-[max(1rem,env(safe-area-inset-left))] pt-[max(1.5rem,env(safe-area-inset-top))] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:pt-16">
          <div className="flex stagger flex-col gap-6">
            <div className="flex items-center gap-3 text-page">
              <Floppy className="size-11 animate-drop" />
              <span className="font-display text-xl font-bold">Save State</span>
            </div>
            <h1 className="font-display text-[clamp(2.6rem,10vw,4.75rem)] leading-[0.95] font-bold tracking-tight text-page">
              Cada jogo zerado merece um save.
            </h1>
            <p className="max-w-lg text-lg text-page-muted">
              Seu diário de jogos: biblioteca, kanban, linha do tempo, roleta do backlog e reviews. Tudo num memory card
              com a sua cara.
            </p>
            <div
              id="entrar"
              className="flex max-w-md scroll-mt-6 flex-col gap-4 rounded-card surface p-5 text-text shadow-2xl sm:p-6"
            >
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-xl font-semibold">Entre com seu e-mail</h2>
                <p className="text-sm text-muted">
                  Sem senha: a gente manda um link e você entra. A conta é criada no primeiro acesso.
                </p>
              </div>
              {login}
            </div>
            <a
              href="#recursos"
              className="group flex min-h-11 press items-center gap-2 self-start text-sm font-medium text-page transition"
            >
              Ver o que tem dentro
              <Arrow className="size-4 rotate-90 animate-nudge" />
            </a>
          </div>

          <div aria-hidden="true" className="relative hidden h-[30rem] lg:block">
            <div className="absolute inset-x-10 bottom-10 flex justify-center">
              {[2, 0, 1].map((index, position) => (
                <Tile
                  key={index}
                  index={index}
                  className={`w-40 shadow-2xl ${
                    position === 0
                      ? "-mr-12 origin-bottom -rotate-12"
                      : position === 2
                        ? "-ml-12 origin-bottom rotate-12"
                        : "z-10 -translate-y-6"
                  } animate-land`}
                />
              ))}
            </div>
            <Floppy className="absolute top-0 left-1/2 z-20 size-56 animate-drop -translate-x-1/2 drop-shadow-2xl [animation-delay:250ms]" />
            <div className="absolute right-0 bottom-0 z-20 flex animate-land flex-col rounded-card surface px-4 py-3 text-text shadow-xl [animation-delay:600ms]">
              <span className="font-display text-3xl font-bold">
                <span className="roll" style={{ "--num": 412 } as CSSProperties} /> h
              </span>
              <span className="font-label text-[10px] tracking-[0.1em] text-muted">JOGADAS EM 2026 · EXEMPLO</span>
            </div>
          </div>
        </section>

        <section
          id="recursos"
          aria-labelledby="recursos-titulo"
          className="mx-auto flex w-full max-w-6xl scroll-mt-6 flex-col gap-6 px-[max(1rem,env(safe-area-inset-left))]"
        >
          <div className="flex flex-col gap-2">
            <h2 id="recursos-titulo" className="font-display text-3xl font-bold text-page sm:text-4xl">
              Tudo o que fica salvo
            </h2>
            <p className="text-page-muted sm:hidden">Deslize para o lado.</p>
          </div>
          <ul className="-mx-4 flex snap-row scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <li
                key={feature.title}
                className="flex w-[82%] shrink-0 reveal flex-col gap-4 rounded-card surface p-5 text-text sm:w-auto"
              >
                <div aria-hidden="true" className="flex h-36 items-center overflow-hidden px-1.5 pt-1.5">
                  <div className="w-full">{feature.demo}</div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-display text-lg font-semibold">{feature.title}</h3>
                  <p className="text-sm text-muted">{feature.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="font-label text-[11px] text-page-muted">Capas de exemplo via IGDB.com</p>
        </section>

        <section className="mx-auto w-full max-w-6xl px-[max(1rem,env(safe-area-inset-left))]">
          <div className="flex reveal flex-col gap-6 rounded-card bg-accent-fill p-6 text-accent-fill-contrast shadow-2xl sm:flex-row sm:items-center sm:p-10">
            <div className="flex flex-1 flex-col gap-3">
              <span className="self-start rounded-pill bg-accent-fill-contrast px-3 py-1 font-label text-[11px] font-bold tracking-[0.1em] text-accent-fill">
                NOVO · DE 1/12 A 3/1
              </span>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">Wrapped: seu ano em stories</h2>
              <p className="max-w-md">
                Horas, platinas, o mês mais intenso, seu top 5 e uma imagem pronta para compartilhar.
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-4 sm:gap-8" aria-label="Exemplo de Wrapped">
              {[
                ["horas", 412],
                ["zerados", 23],
                ["platinas", 4],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="font-label text-[11px] tracking-[0.1em] uppercase">{label}</dt>
                  <dd className="font-display text-4xl font-bold sm:text-5xl">{roll(value as number)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-5 px-4 text-center">
          <Floppy className="size-20 reveal" />
          <h2 className="font-display text-3xl font-bold text-page">Seu primeiro save leva um minuto.</h2>
          <a
            href="#entrar"
            className="group flex min-h-12 w-full max-w-sm press items-center justify-center gap-2 rounded-control bg-accent-fill px-6 font-semibold text-accent-fill-contrast shadow-xl transition sm:w-auto"
          >
            Criar meu memory card
            <Arrow className="size-5 animate-nudge" />
          </a>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
