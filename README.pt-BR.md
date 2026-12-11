<p align="center">
  <img src=".github/icon.svg" alt="Save State" width="96" height="96" />
</p>

<h1 align="center">Save State</h1>

<p align="center">
  <a href="https://github.com/localhost-ayu/save-state/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/localhost-ayu/save-state/ci.yml?branch=main&label=CI" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-PolyForm%20Noncommercial-blue" alt="License: PolyForm Noncommercial" /></a>
  <img src="https://img.shields.io/badge/Next.js-16.4-black?logo=nextdotjs" alt="Next.js 16.4" />
  <img src="https://img.shields.io/badge/React-19.3-149eca?logo=react&logoColor=white" alt="React 19.3" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Supabase-Postgres-3ecf8e?logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Node-24-5fa04e?logo=nodedotjs&logoColor=white" alt="Node 24" />
  <a href="https://savestate.grazzioli.dev"><img src="https://img.shields.io/badge/Live-savestate.grazzioli.dev-7fd1ff" alt="Live: savestate.grazzioli.dev" /></a>
</p>

<p align="center"><a href="README.md">English</a> · <strong>Português</strong></p>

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
- **Perfil público** montado com módulos que você reordena e esconde: jogando agora, números do ano, favoritos numerados (arraste para reordenar), finalizados do ano, as três reviews mais recentes completas e um carrossel de screenshots. Todas as reviews públicas ficam em `/u/<username>/reviews`, dez por página. Links compartilhados ganham uma prévia 1200×630 com banner, avatar e números do ano nas cores do seu tema, e perfis públicos entram no `/sitemap.xml`; os privados mostram só uma imagem genérica do Save State.
- **Editor de tema**: cor ou imagem de fundo com escurecimento e desfoque, cor e opacidade dos cards, liquid glass, cantos de retos a arredondados, cor de destaque e tipografia. As cores de texto são calculadas a partir do fundo, e o seletor de cor confere o contraste antes de salvar.
- **Capas personalizadas** com recorte no formato do card.
- **Galeria de finalizados**: todos os jogos zerados, agrupados pelo ano em que você terminou, com nota e horas.
- **Galeria de screenshots** em `/gallery`: todas as screenshots numa grade estilo masonry, com filtro por jogo e ano, lightbox (as setas do teclado passam de uma para outra) e edição em lote de legenda, privacidade e "mostrar no perfil". As screenshots marcadas com "mostrar no perfil" (também dá para marcar embaixo de cada screenshot na página do jogo) são as do carrossel do perfil; se nenhuma estiver marcada, aparecem as públicas mais recentes. Screenshots privadas nunca aparecem no perfil. As públicas também ganham uma página em `/u/<usuário>/gallery`.
- **Login sem senha**: o e-mail traz um link e um código; abra o link ou digite o código na tela de login (útil quando o e-mail está em outro aparelho). O código só aparece se os templates de e-mail "Magic link" e "Confirm signup" do Supabase tiverem `{{ .Token }}`.
- **Instalável** na tela inicial do celular, e você pode excluir sua conta e tudo o que há nela pelos ajustes.

## Retrospectiva

Um resumo do ano que abre de 1º de dezembro a 3 de janeiro (horário de São Paulo). Em janeiro, mostra o ano que acabou.

- **Horas do ano**: horas de toda jornada encerrada no ano (finalizada ou abandonada) mais as jornadas em andamento que começaram nele. Uma jornada que começou no ano anterior e terminou neste conta inteira neste ano. As horas por mês são distribuídas igualmente pelos dias que cada jornada cobre dentro do ano.
- **Finalizados**: uma jornada concluída que terminou no ano, ou o jogo marcado como Finalizado sem jornada concluída com data, cujo status mudou no ano. Platinas contam quando o jogo também foi finalizado no ano.
- **Top 5**: nota, depois horas. Você pode escolher e reordenar os seus; escolhas que não existem mais voltam para a ordem padrão.
- A versão pública só existe para perfis públicos e nunca mostra reviews ou registros do diário privados.
- **Imagem para compartilhar**: o último slide mostra a imagem de story (1080×1920) com Compartilhar (Web Share API, quando o aparelho compartilha arquivos) e Baixar. Ela fica em `/u/<username>/wrapped/<ano>/story`, para a dona ou para perfis públicos. A retrospectiva pública também ganha uma imagem Open Graph de 1200×630. As duas usam as cores e a fonte do tema; capa que não carrega vira o disquete vazio.
- **Mês a mês**: cada mês mostra os jogos finalizados nele e depois os iniciados nele. No Wrapped público aparecem só os finalizados.
- **Movimento**: os slides acompanham o arraste, os números rolam e a linha do tempo dos meses anda sozinha. Com movimento reduzido ligado, os slides só aparecem com fade, os números já mostram o valor final e a linha do tempo abre no mês com mais horas e só muda quando você toca num mês.
- **Ajustes de movimento** (Ajustes › Movimento): níveis Desligado, Sutil, Padrão e Divertido, intensidade, velocidade, liga/desliga por efeito e a mola (rigidez, amortecimento, massa), salvos no navegador. Enquanto você não escolhe, vale o movimento reduzido do sistema; Desligado também desliga as animações em JS (roleta, retrospectiva).

## Exportar dados

`GET /api/export?format=json|csv` baixa os seus dados, gerados na hora e nunca guardados. Sem login, a resposta é 401. No app, fica em Ajustes → Perfil.

- **JSON**: e-mail da conta, perfil, tema, biblioteca, os jogos do catálogo que você usa, jornadas, reviews, diário, metadados das screenshots e as escolhas da Retrospectiva. As imagens não vão no arquivo: `media.files` lista cada caminho do Storage com uma URL assinada que vale 7 dias (`media.expiresAt`).
- **CSV**: uma linha por jogo da biblioteca com título, plataforma, status, nota, platina, posse, horas totais e início e fim da jornada mais recente (pela data de fim, depois pela de início). As datas mantêm a precisão (`2025`, `2025-03`, `2025-03-14`). UTF-8 com BOM para o Excel abrir os acentos certos; células de texto que começam com `=`, `+`, `-`, `@`, tab ou retorno de carro ganham um `'` na frente, para a planilha nunca rodá-las como fórmula.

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

## Importar de CSV

Traga a biblioteca de uma planilha ou de outro site com um CSV neste formato. Importar o mesmo arquivo de novo não duplica nada. Envie em Ajustes → Importar: aparece uma prévia para escolher quais linhas entram, e você escolhe o jogo certo quando o casamento com o IGDB é ambíguo.

```csv
titulo;plataforma;status;nota;platina;posse;data_inicio;data_fim;horas;review
Hollow Knight;Switch;Finalizado;9,5;sim;digital;01/02/2024;03/2024;42;"Difícil, mas justo."
Hades;PC;Jogando;;;digital|assinatura;10/05/2025;;12,5;
Pokémon Red;Game Boy;Backlog;;;mídia física;;;;
```

- **Colunas**: só `titulo` é obrigatória; a ordem não importa e colunas desconhecidas são ignoradas. Os nomes em inglês também valem (`title`, `platform`, `rating`, `platinum`, `ownership`, `started_on`, `finished_on`, `hours`).
- **Arquivo**: até 1 MB e 2000 linhas, em UTF-8 ou na codificação do Excel no Windows, separado por vírgula, ponto e vírgula ou tab.
- **Status**: `backlog`, `playing`, `paused`, `shelved`, `dropped`, `completed`, os nomes em português ou sinônimos comuns (`zerado`, `concluído`, `quero jogar`, `finished`...). Em branco, ele é sugerido pelas datas: com data de fim vira Finalizado, só com início vira Jogando, sem datas vira Backlog.
- **Nota**: de 0 a 10, de 0,5 em 0,5 (`8,5` funciona). Frações são convertidas, então `4.5/5` vira 9.
- **Datas**: `10/03/2024`, `2024-03-10`, ou só o mês (`03/2024`, `2024-03`) ou o ano (`2024`) quando você não lembra o dia.
- **Horas**: `12`, `12,5`, `12h` ou `12:30`. Datas e horas viram uma jornada.
- **Review**: reviews importadas entram como privadas; deixe públicas na página de cada jogo.
- **Platina**: `sim`/`yes`/`x`/`1` ou em branco. **Posse**: `mídia física`, `digital`, `emprestado`, `métodos alternativos`, `assinatura` (ou os nomes em inglês), vários separados por `|`.
- **Duplicados**: a linha é ignorada quando o jogo já está na biblioteca, pelo jogo do IGDB ou, nos manuais, por título e plataforma (sem diferenciar maiúsculas, acentos e pontuação). Linhas repetidas no mesmo arquivo contam uma vez.
- **Vindo do Backloggd**: arquivos exportados com o toolkit da comunidade para o Backloggd são reconhecidos automaticamente pelo cabeçalho (`Game Name`, `In Backlog`...). Não é uma exportação oficial do Backloggd, então o formato pode mudar. `Currently Playing` vira Jogando; senão, `Played` vira Finalizado; senão, `In Backlog` ou `In Wishlist` vira Backlog; sem nenhuma marcação, o status é sugerido pelas datas. `Rating` 0 é sem nota, `Mastered` é platina, `Total Hours` e `Total Minutes` somam as horas, e o `ID` é o jogo exato do IGDB, sem busca por título. Outras listas podem ser copiadas para este modelo.

## Importar da Steam

Cole o link do seu perfil da Steam (`steamcommunity.com/id/<nome>` ou `/profiles/<id>`), o nome personalizado ou o SteamID64, revise a prévia e confirme.

- **Perfil público**: o perfil e os "Detalhes de jogos" precisam estar públicos nas configurações de privacidade da Steam; senão, a lista volta vazia.
- **Casamento**: cada jogo é ligado ao IGDB pelo app id da Steam; quando o IGDB não tem esse vínculo, entra a busca por título da importação de CSV.
- **Status**: sugerido pelo tempo de jogo: jogado nas últimas duas semanas vira Jogando, jogado antes vira Pausado, nunca jogado vira Backlog. Dá para trocar antes de confirmar.
- **Horas**: o tempo da Steam fica separado das suas jornadas, então nunca sobrescreve as horas que você digitou.
- **Sincronizar de novo**: atualiza só as horas da Steam dos jogos já importados (ou que já estão na biblioteca pelo IGDB) e lista os jogos novos para importar.
- **Duplicados**: as mesmas regras da importação de CSV, mais o app id da Steam.

## RetroAchievements

Informe seu usuário do RetroAchievements e sincronize para trazer o progresso de todo jogo em que você desbloqueou alguma coisa.

- **Casamento**: o RetroAchievements não tem id do IGDB, então cada jogo é sugerido por título e console (ignorando maiúsculas, acentos, pontuação e "The", então "Legend of Zelda, The" encontra "The Legend of Zelda"). Nada é ligado antes de você confirmar, e dá para escolher outro jogo da biblioteca ou desfazer a ligação depois.
- **Console**: uma sugestão na mesma plataforma da entrada da biblioteca (ou, quando a entrada não tem plataforma, numa das plataformas do jogo) vem primeiro; o mesmo título em outro console também aparece, marcado como não exato. Hacks e subsets mantêm as marcações no título, então não são sugeridos para o jogo original.
- **Progresso**: conquistas desbloqueadas sobre o total do set, as de hardcore à parte, e o maior prêmio: Beaten (softcore ou hardcore), Completed (todas as conquistas em softcore) ou Mastered (todas em hardcore).
- **Platina**: Mastered é um selo próprio e nunca marca a platina sozinho; você decide.
- **Sincronizar de novo**: atualiza o progresso de todos os jogos, ligados ou não. Os jogos já ligados continuam ligados.
- **Privacidade**: seu usuário do RetroAchievements fica visível só para você. Num perfil público, o progresso dos jogos ligados é público como o resto da biblioteca.

## Próximos passos

No ar em [savestate.grazzioli.dev](https://savestate.grazzioli.dev). O que vem por aí:

- Uma retrospectiva anual (Wrapped) com os seus números.
- Busca e paginação na biblioteca, exportação de dados.
- Importação de CSV e do Backloggd, sincronização com Steam e RetroAchievements.
- Reviews e galeria no perfil público, um caderno no estilo blog.
- Nova landing page, SEO e imagens de compartilhamento, e-mails com a identidade do app.
- Testes end-to-end.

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
| `STEAM_WEB_API_KEY`                                                                       | [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey)                            |
| `RA_API_KEY`                                                                              | Web API key em Settings → Keys no [retroachievements.org](https://retroachievements.org/settings) |

O IGDB é opcional: sem as chaves, a busca fica desligada, mas o cadastro manual funciona. As chaves da Steam e do RetroAchievements também são opcionais: sem elas, essas integrações ficam escondidas.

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

### Testes end-to-end

O Playwright usa o app de verdade com o Supabase local e entra pelo link mágico capturado no servidor de e-mail local. Cada teste cria o próprio usuário e cadastra jogos manualmente, então as chaves da IGDB não são necessárias.

```bash
npm run db:start
npx playwright install chromium
npm run build && npm run test:e2e
```

O app precisa da URL e das chaves do Supabase local no `.env.local`. O CI roda a mesma suíte no job `e2e` e publica o relatório e os traces quando falha.

## Scripts

| Script                                | O que faz                                                        |
| ------------------------------------- | ---------------------------------------------------------------- |
| `dev` / `build` / `start`             | Next.js                                                          |
| `lint`, `typecheck`, `test`, `format` | Qualidade de código                                              |
| `test:e2e`                            | Testes end-to-end com Playwright (precisa de `db:start` e build) |
| `check`                               | Lint, typecheck e testes                                         |
| `db:start` / `db:stop` / `db:reset`   | Supabase local                                                   |
| `db:migration <nome>`                 | Nova migration                                                   |
| `db:push`                             | Aplica as migrations no projeto vinculado                        |
| `db:types`                            | Gera os tipos do banco em `src/types/database.generated.ts`      |
| `docker:up` / `docker:down`           | Sobe ou derruba o container do app                               |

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
