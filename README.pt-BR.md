# Save State

[English](README.md) · **Português**

Um diário pessoal de jogos: sua biblioteca, jornadas, reviews, screenshots e um perfil público com a sua cara. Feito para o celular tanto quanto para o computador.

![Biblioteca com fundo personalizado, cards de vidro e destaque vermelho](.github/screenshots/library.webp)

## Por quê

Backloggd e MyAnimeList são ótimos para catalogar, mas são iguais para todo mundo e pensam mais no catálogo do que na sua história. O Save State inverte isso: primeiro um diário pessoal, em que cada jogo guarda suas jornadas, horas, notas e memórias, dentro de um tema que você mesmo monta.

## Funcionalidades

- **Biblioteca** com busca no IGDB ou cadastro manual (ótimo para cartuchos de NDS), capas verticais, filtros por status com contagem e filtro de platinados.
- **Status** que refletem como a gente joga de verdade: Backlog, Jogando, Pausado, Congelado, Abandonado e Finalizado, mais a marcação de platina e como você tem o jogo (mídia física, digital, emprestado, assinatura ou "métodos alternativos").
- **Kanban** com arrastar e soltar (mouse, toque e teclado), colunas que viram pílulas, busca dentro do quadro e adição rápida de qualquer lugar.
- **Jornadas**: cada vez que você joga tem datas próprias (pode ser só o mês ou o ano, quando você não lembra o dia) e horas, com totais do ano e de sempre. Mudar o status abre ou fecha a jornada sozinho.
- **Diário**: review por jogo e registros com data, cada um privado ou público, e screenshots com legenda que podem ser ligadas a um registro.
- **Roleta da próxima aventura**, ponderada pela prioridade de cada jogo, sorteando entre quantos status e plataformas você quiser.
- **Perfil público** montado com módulos que você reordena e esconde: jogando agora, números do ano, favoritos numerados (arraste para reordenar), finalizados do ano, reviews recentes e galeria.
- **Editor de tema**: cor ou imagem de fundo com escurecimento e desfoque, cor e opacidade dos cards, liquid glass, cantos de retos a arredondados, cor de destaque e tipografia. As cores de texto são calculadas a partir do fundo, e o seletor de cor confere o contraste antes de salvar.
- **Capas personalizadas** com recorte no formato do card.
- **Galeria de finalizados**: todos os jogos zerados, agrupados pelo ano em que você terminou, com nota e horas.
- **Instalável** na tela inicial do celular, e você pode excluir sua conta e tudo o que há nela pelos ajustes.

## Retrospectiva

Um resumo do ano que abre de 1º de dezembro a 3 de janeiro (horário de São Paulo). Em janeiro, mostra o ano que acabou.

- **Horas do ano**: horas de toda jornada encerrada no ano (finalizada ou abandonada) mais as jornadas em andamento que começaram nele. Uma jornada que começou no ano anterior e terminou neste conta inteira neste ano. As horas por mês são distribuídas igualmente pelos dias que cada jornada cobre dentro do ano.
- **Finalizados**: uma jornada concluída que terminou no ano, ou o jogo marcado como Finalizado sem jornada concluída com data, cujo status mudou no ano. Platinas contam quando o jogo também foi finalizado no ano.
- **Top 5**: nota, depois horas. Você pode escolher e reordenar os seus; escolhas que não existem mais voltam para a ordem padrão.
- A versão pública só existe para perfis públicos e nunca mostra reviews ou registros do diário privados.
- **Imagem para compartilhar**: o último slide mostra a imagem de story (1080×1920) com Compartilhar (Web Share API, quando o aparelho compartilha arquivos) e Baixar. Ela fica em `/u/<username>/wrapped/<ano>/story`, para a dona ou para perfis públicos. A retrospectiva pública também ganha uma imagem Open Graph de 1200×630. As duas usam as cores e a fonte do tema; capa que não carrega vira o disquete vazio.
- **Movimento**: os slides acompanham o arraste, os números rolam e a linha do tempo dos meses anda sozinha. Com movimento reduzido ligado, os slides só aparecem com fade, os números já mostram o valor final e a linha do tempo abre no mês com mais horas e só muda quando você toca num mês.

## Prints

|                                  Kanban                                  |                                    Página do jogo                                     |
| :----------------------------------------------------------------------: | :-----------------------------------------------------------------------------------: |
|    ![Kanban com colunas minimizadas](.github/screenshots/kanban.webp)    | ![Página do jogo com status, expectativa e prioridade](.github/screenshots/game.webp) |
|                            **Perfil público**                            |                                     **Aparência**                                     |
| ![Perfil público com banner e módulos](.github/screenshots/profile.webp) |  ![Editor de tema com verificação de contraste](.github/screenshots/appearance.webp)  |

<p align="center">
  <img src=".github/screenshots/mobile-library.webp" alt="Biblioteca no celular" width="260" />
  <img src=".github/screenshots/mobile-kanban.webp" alt="Kanban no celular com abas por coluna" width="260" />
  <img src=".github/screenshots/mobile-profile.webp" alt="Perfil público no celular" width="260" />
</p>

## RetroAchievements

Informe seu usuário do RetroAchievements e sincronize para trazer o progresso de todo jogo em que você desbloqueou alguma coisa.

- **Casamento**: o RetroAchievements não tem id do IGDB, então cada jogo é sugerido por título e console (ignorando maiúsculas, acentos, pontuação e "The", então "Legend of Zelda, The" encontra "The Legend of Zelda"). Nada é ligado antes de você confirmar, e dá para escolher outro jogo da biblioteca ou desfazer a ligação depois.
- **Console**: uma sugestão na mesma plataforma da entrada da biblioteca (ou, quando a entrada não tem plataforma, numa das plataformas do jogo) vem primeiro; o mesmo título em outro console também aparece, marcado como não exato. Hacks e subsets mantêm as marcações no título, então não são sugeridos para o jogo original.
- **Progresso**: conquistas desbloqueadas sobre o total do set, as de hardcore à parte, e o maior prêmio: Beaten (softcore ou hardcore), Completed (todas as conquistas em softcore) ou Mastered (todas em hardcore).
- **Platina**: Mastered é um selo próprio e nunca marca a platina sozinho; você decide.
- **Sincronizar de novo**: atualiza o progresso de todos os jogos, ligados ou não. Os jogos já ligados continuam ligados.
- **Privacidade**: seu usuário do RetroAchievements fica visível só para você. Num perfil público, o progresso dos jogos ligados é público como o resto da biblioteca.

## Refinos para a v1

O que falta antes da primeira versão pública:

- Deploy de produção na Vercel com um projeto Supabase hospedado.
- Revisão visual de todos os temas prontos, Papel e Vidro principalmente.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres com RLS, Auth, Storage) · IGDB · dnd-kit · Zod · Vitest · GitHub Actions · Docker

## Começando

Você precisa do Node 24 (`.nvmrc`) e do Docker, se quiser o banco rodando localmente.

```bash
npm install
cp .env.example .env.local
```

Preencha o `.env.local`:

| Variável                                                                                  | Onde obter                                                                                        |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys, ou a saída de `npm run db:start`                          |
| `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET`                                                    | Crie uma aplicação em [dev.twitch.tv/console/apps](https://dev.twitch.tv/console/apps)            |
| `RA_API_KEY`                                                                              | Web API key em Settings → Keys no [retroachievements.org](https://retroachievements.org/settings) |

O IGDB é opcional: sem as chaves, a busca fica desligada, mas o cadastro manual funciona. A chave do RetroAchievements também é opcional: sem ela, a integração fica escondida.

### Banco

Local, com Docker (Studio em [127.0.0.1:54323](http://127.0.0.1:54323), e-mails de login em [127.0.0.1:54324](http://127.0.0.1:54324)):

```bash
npm run db:start
```

Ou um projeto Supabase hospedado:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npm run db:push
```

### Desenvolvimento

```bash
npm run dev
```

Abra [localhost:3000](http://localhost:3000). No Supabase, adicione `http://localhost:3000/auth/callback` (e a URL de produção) em Authentication → URL Configuration → Redirect URLs.

## Scripts

| Script                                | O que faz                                                   |
| ------------------------------------- | ----------------------------------------------------------- |
| `dev` / `build` / `start`             | Next.js                                                     |
| `lint`, `typecheck`, `test`, `format` | Qualidade de código                                         |
| `check`                               | Lint, typecheck e testes                                    |
| `db:start` / `db:stop` / `db:reset`   | Supabase local                                              |
| `db:migration <nome>`                 | Nova migration                                              |
| `db:push`                             | Aplica as migrations no projeto vinculado                   |
| `db:types`                            | Gera os tipos do banco em `src/types/database.generated.ts` |
| `docker:up` / `docker:down`           | Sobe ou derruba o container do app                          |

## Deploy

### Vercel

1. Importe o repositório do GitHub na Vercel.
2. Adicione as variáveis do `.env.example` em Settings → Environment Variables, com `NEXT_PUBLIC_SITE_URL` apontando para o domínio de produção.

### Docker

O mesmo código gera uma imagem standalone (`Dockerfile`), útil para rodar em casa ou numa VPS:

```bash
npm run docker:up
```

As variáveis `NEXT_PUBLIC_*` entram no build da imagem; as demais são lidas do `.env.local` em tempo de execução. Com o Supabase local, defina `DOCKER_SUPABASE_URL=http://host.docker.internal:54321` para o servidor dentro do container alcançar o banco, enquanto o navegador continua usando `127.0.0.1`.

## Licença

[PolyForm Noncommercial 1.0.0](LICENSE). Você pode usar, estudar e modificar para fins não comerciais, mantendo os avisos obrigatórios e o crédito ao autor. Para uma licença comercial, use o formulário indicado no `LICENSE`.

Dados de jogos fornecidos pelo [IGDB](https://www.igdb.com). Progresso de conquistas fornecido pelo [RetroAchievements](https://retroachievements.org). O Save State é um projeto pessoal, sem afiliação com Sony, Nintendo, Microsoft, Valve, IGDB, Twitch, RetroAchievements ou qualquer publisher. Nomes, capas e marcas pertencem aos respectivos donos.

Feito por [Nathã Grazzioli (localhost-ayu)](https://github.com/localhost-ayu) · natha@grazzioli.dev
