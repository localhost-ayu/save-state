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

<p align="center"><strong>English</strong> · <a href="README.pt-BR.md">Português</a></p>

A personal game journal: your library, playthroughs, reviews, screenshots and a public profile that looks the way you want. Made for the phone as much as the desktop.

![Library with a custom background, glass cards and red accent](.github/screenshots/library.webp)

## Why

Tools like Backloggd and MyAnimeList are great for cataloguing, but they look the same for everyone and care more about the catalogue than your own history. Save State is the other way around: a private diary first, where each game keeps its playthroughs, hours, notes and memories, wrapped in a theme you set yourself.

## Features

- **Library** with IGDB search or manual entry (handy for physical NDS carts), vertical covers, status filters with counts and a platinum filter.
- **Statuses** that match how people actually play: Backlog, Playing, Paused, Shelved, Dropped and Finished, plus a platinum check and how you own it (physical, digital, borrowed, subscription or "alternative methods").
- **Kanban** with drag and drop (mouse, touch and keyboard), columns that collapse into pills, search inside the board and quick add from anywhere.
- **Playthroughs**: every run has its own dates (they can be just a month or a year when you don't remember the day) and hours, so you get totals for the year and all time. Changing a status opens or closes a playthrough on its own.
- **Journal**: a review per game plus dated entries, each one private or public, and screenshots with captions that can be linked to an entry.
- **Next-adventure roulette** weighted by each game's priority, drawing from as many statuses and platforms as you like.
- **Public profile** built from modules you can reorder and hide: now playing, yearly numbers, numbered favorites (drag to reorder), finished this year, the three latest reviews in full and a screenshot carousel. Every public review lives at `/u/<username>/reviews`, ten per page. Shared links get a 1200×630 preview with the banner, avatar and yearly numbers in your theme colors, and public profiles are listed in `/sitemap.xml`; private ones show only a generic Save State image.
- **Theme editor**: background color or image with dim and blur, card color and opacity, liquid glass, corner radius from square to round, accent color and font family. Text colors are computed from the background, and the color picker checks contrast before you save.
- **Custom covers** with cropping to the card's shape.
- **Finished gallery**: every completed game grouped by the year you finished it, with rating and hours.
- **Screenshot gallery** at `/gallery`: every screenshot in a masonry grid, filtered by game and year, with a lightbox (arrow keys move between shots) and batch edits for caption, privacy and "show on profile". Screenshots marked "show on profile" (also a toggle under each screenshot on the game page) are the ones in the profile carousel; if none are marked, the latest public ones show. Private screenshots never appear on the profile. Public screenshots also get a page at `/u/<username>/gallery`.
- **Passwordless sign-in**: the email brings a link and a code; open the link or type the code on the login page (handy when the email is on another device). The code only shows up if the Supabase "Magic link" and "Confirm signup" email templates include `{{ .Token }}`.
- **Installable** on the phone's home screen, and you can delete your account and everything in it from the settings.

## Wrapped

A yearly recap that opens from December 1st to January 3rd (São Paulo time). In January it shows the year that just ended.

- **Hours of the year**: hours of every playthrough that ended in the year (finished or dropped) plus playthroughs still in progress that started in it. A run that started last year and ended this year counts fully in this year. Hours per month spread each run evenly over the days it covers inside the year.
- **Finished**: a completed playthrough ended in the year, or the game is marked Finished without a dated completed playthrough and its status changed in the year. Platinums count when the game was also finished in the year.
- **Top 5**: rating, then hours. You can pick and reorder your own; picks that no longer exist fall back to the default order.
- The public version only exists for public profiles and never shows private reviews or journal entries.
- **Stories**: `/wrapped` opens the year in full-screen slides. Tap the sides, swipe or use the arrow keys to move, hold or press the pause button to stop. Public profiles also get `/u/<username>/wrapped/<year>`, linked from the profile while the recap is open. Run `WRAPPED_PREVIEW=1 npm run dev` to open it outside the window.
- **Share image**: the last slide shows the story image (1080×1920) with Share (Web Share API, when the device can share files) and Download. It is served at `/u/<username>/wrapped/<year>/story`, for the owner or for public profiles. Public recaps also get a 1200×630 Open Graph image. Both use the owner's theme colors and font; a cover that fails to load becomes the empty floppy placeholder.
- **Month by month**: each month shows the games finished in it, then the ones started in it. On a public Wrapped only finished games appear.
- **Motion**: slides follow the drag, numbers roll and the month timeline plays on its own. With reduced motion turned on, slides only fade, numbers show their final value and the timeline opens on the busiest month and changes only when you tap a month.
- **Motion settings** (Settings › Motion): presets Off, Subtle, Default and Playful, intensity and speed sliders, per-effect switches and spring stiffness, damping and mass, saved in the browser. Until you pick something, the system reduced-motion setting decides. In code, `src/features/motion/motion.config.ts` holds the presets and writes `--motion-speed`, `--motion-intensity`, `--ease-spring`, `data-motion` and `data-motion-skip` on `<html>` before first paint; CSS durations are written as `calc(N * var(--ms))` so they all follow the speed slider, and distances are multiplied by `var(--motion-intensity)`. JS animations check `prefersReducedMotion()`, which is true for Off, or for the system reduced-motion setting while nothing was picked.

## Data export

`GET /api/export?format=json|csv` downloads your own data, built on demand and never stored. Signed-out requests get a 401.

- **JSON**: account email, profile, theme, library, the catalog games you use, playthroughs, reviews, journal, screenshot metadata and Wrapped picks. Images are not embedded: `media.files` lists every Storage path with a signed URL that lasts 7 days (`media.expiresAt`).
- **CSV**: one row per library entry with title, platform, status, rating, platinum, ownership, total hours and the start and end of the latest playthrough (by finish date, then start date). Dates keep their precision (`2025`, `2025-03`, `2025-03-14`). UTF-8 with BOM so Excel opens accents correctly; text cells starting with `=`, `+`, `-`, `@`, tab or carriage return get a leading `'` so spreadsheets never run them as formulas.

## Screenshots

|                                   Kanban                                    |                                     Game page                                     |
| :-------------------------------------------------------------------------: | :-------------------------------------------------------------------------------: |
|      ![Kanban with collapsed columns](.github/screenshots/kanban.webp)      | ![Game page with status, expectation and priority](.github/screenshots/game.webp) |
|                             **Public profile**                              |                                  **Appearance**                                   |
| ![Public profile with banner and modules](.github/screenshots/profile.webp) |     ![Theme editor with contrast check](.github/screenshots/appearance.webp)      |

<p align="center">
  <img src=".github/screenshots/mobile-library.webp" alt="Library on mobile" width="260" />
  <img src=".github/screenshots/mobile-kanban.webp" alt="Kanban on mobile with column tabs" width="260" />
  <img src=".github/screenshots/mobile-profile.webp" alt="Public profile on mobile" width="260" />
</p>

## Importing from CSV

Bring a library from a spreadsheet or another tracker with a CSV in this format. Importing the same file again does not create duplicates. Upload it in Settings → Import: you get a preview to pick which rows come in, and you choose the right game when the IGDB match is ambiguous.

```csv
title,platform,status,rating,platinum,ownership,started_on,finished_on,hours,review
Hollow Knight,Switch,completed,9.5,yes,digital,2024-02-01,2024-03,42,"Hard, but fair."
Hades,PC,playing,,,digital|subscription,10/05/2025,,12.5,
Pokémon Red,Game Boy,backlog,,,physical,,,,
```

- **Columns**: only `title` is required; order does not matter and unknown columns are ignored. Portuguese headers work too (`titulo`, `plataforma`, `nota`, `platina`, `posse`, `data_inicio`, `data_fim`, `horas`).
- **File**: up to 1 MB and 2000 rows, UTF-8 or the Windows encoding spreadsheets use, separated by commas, semicolons or tabs.
- **Status**: `backlog`, `playing`, `paused`, `shelved`, `dropped`, `completed`, the Portuguese labels, or common synonyms (`finished`, `zerado`, `quero jogar`, `on hold`...). When blank, it is suggested from the dates: finish date means completed, start date means playing, otherwise backlog.
- **Rating**: 0 to 10 in steps of 0.5 (`8,5` works). Fractions are scaled, so `4.5/5` becomes 9.
- **Dates**: `2024-03-10`, `10/03/2024`, or just the month (`2024-03`, `03/2024`) or year (`2024`) when you do not remember the day.
- **Hours**: `12`, `12,5`, `12h` or `12:30`. Dates and hours become a playthrough.
- **Review**: imported reviews are private; make them public on each game's page.
- **Platinum**: `yes`/`sim`/`x`/`1` or blank. **Ownership**: `physical`, `digital`, `borrowed`, `alternative`, `subscription` (or their Portuguese names), several separated by `|`.
- **Duplicates**: a row is skipped when the game is already in your library, by IGDB game or, for manual entries, by title and platform (ignoring case, accents and punctuation). Repeated rows in the same file count once.
- **From Backloggd**: files exported with the community Backloggd toolkit are recognized automatically by their header (`Game Name`, `In Backlog`...). This is not an official Backloggd export, so the format can change. `Currently Playing` becomes playing, otherwise `Played` becomes completed, otherwise `In Backlog` or `In Wishlist` becomes backlog; with no flag, the status is suggested from the dates. `Rating` 0 means no rating, `Mastered` means platinum, `Total Hours` and `Total Minutes` add up to the hours, and `ID` is the exact IGDB game, so it skips the title search. Other lists can be copied into this template.

## Importing from Steam

Paste your Steam profile link (`steamcommunity.com/id/<name>` or `/profiles/<id>`), the custom name, or the SteamID64, review the preview and confirm.

- **Public profile**: both the profile and "Game details" must be public in Steam's privacy settings, otherwise the list comes back empty.
- **Matching**: each game is linked to IGDB by its Steam app id; when IGDB has no link, the title search from the CSV import is used.
- **Status**: suggested from playtime: played in the last two weeks means playing, played before means paused, never played means backlog. You can change it before confirming.
- **Hours**: Steam playtime is stored apart from your playthroughs, so it never overwrites hours you typed.
- **Sync again**: updates only the Steam hours of games already imported (or already in your library through IGDB) and lists new games to import.
- **Duplicates**: the same rules as the CSV import, plus the Steam app id.

## RetroAchievements

Tell Save State your RetroAchievements username and sync to bring in your progress on every game you have unlocked something in.

- **Matching**: RetroAchievements has no IGDB id, so each game is suggested by title and console (ignoring case, accents, punctuation and "The", so "Legend of Zelda, The" finds "The Legend of Zelda"). Nothing is linked until you confirm, and you can pick another game from your library or unlink it later.
- **Console**: a suggestion on the same platform as the library entry (or, when the entry has none, one of the game's platforms) comes first; a title match on another console is still offered, marked as not exact. Hacks and subsets keep their tags, so they are not suggested for the original game.
- **Progress**: unlocked achievements out of the set's total, hardcore unlocks apart, and the highest award: Beaten (softcore or hardcore), Completed (every achievement in softcore) or Mastered (every achievement in hardcore).
- **Platinum**: Mastered is a badge of its own and never marks the platinum check; you decide.
- **Sync again**: refreshes the progress of every game, linked or not. Games already linked keep their link.
- **Privacy**: your RetroAchievements username is visible only to you. On a public profile, the progress of linked games is public like the rest of the library.

## Roadmap

Live at [savestate.grazzioli.dev](https://savestate.grazzioli.dev). Coming next:

- A yearly Wrapped with your numbers.
- Library search and pagination, data export.
- Import from CSV and Backloggd, Steam and RetroAchievements sync.
- Reviews and a gallery on the public profile, a blog-style journal.
- A new landing page, SEO and share images, branded e-mails.
- End-to-end tests.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres with RLS, Auth, Storage) · IGDB · dnd-kit · Zod · Vitest · GitHub Actions · Docker

## Getting started

You need Node 24 (`.nvmrc`) and Docker if you want the database running locally.

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable                                                                                  | Where to get it                                                                                      |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys, or the output of `npm run db:start`                          |
| `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET`                                                    | Create an application at [dev.twitch.tv/console/apps](https://dev.twitch.tv/console/apps)            |
| `STEAM_WEB_API_KEY`                                                                       | [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey)                               |
| `RA_API_KEY`                                                                              | Web API key under Settings → Keys on [retroachievements.org](https://retroachievements.org/settings) |

IGDB is optional: without the keys, search is turned off but manual entry still works. The Steam and RetroAchievements keys are optional too: without them, those integrations are hidden.

### Database

Local, with Docker (Studio at [127.0.0.1:54323](http://127.0.0.1:54323), sign-in e-mails at [127.0.0.1:54324](http://127.0.0.1:54324)):

```bash
npm run db:start
```

Or a hosted Supabase project:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npm run db:push
```

### Development

```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000). In Supabase, add `http://localhost:3000/auth/callback` (and your production URL) under Authentication → URL Configuration → Redirect URLs.

### End-to-end tests

Playwright drives the real app against the local Supabase and signs in through the magic link caught by the local mail server. Each test creates its own user, and games are added manually, so IGDB keys are not needed.

```bash
npm run db:start
npx playwright install chromium
npm run build && npm run test:e2e
```

The app needs the local Supabase URL and keys in `.env.local`. CI runs the same suite in the `e2e` job and uploads the report and traces when it fails.

## Scripts

| Script                                | What it does                                                   |
| ------------------------------------- | -------------------------------------------------------------- |
| `dev` / `build` / `start`             | Next.js                                                        |
| `lint`, `typecheck`, `test`, `format` | Code quality                                                   |
| `test:e2e`                            | Playwright end-to-end tests (needs `db:start` and a build)     |
| `check`                               | Lint, typecheck and tests                                      |
| `db:start` / `db:stop` / `db:reset`   | Local Supabase                                                 |
| `db:migration <name>`                 | New migration                                                  |
| `db:push`                             | Apply migrations to the linked project                         |
| `db:types`                            | Generate database types into `src/types/database.generated.ts` |
| `docker:up` / `docker:down`           | Start or stop the app container                                |

## Deploy

### Vercel

1. Import the GitHub repository on Vercel.
2. Add the variables from `.env.example` under Settings → Environment Variables, with `NEXT_PUBLIC_SITE_URL` set to the production domain.

### Docker

The same code builds a standalone image (`Dockerfile`), useful at home or on a VPS:

```bash
npm run docker:up
```

`NEXT_PUBLIC_*` variables are baked in at build time; the rest are read from `.env.local` at runtime. With local Supabase, set `DOCKER_SUPABASE_URL=http://host.docker.internal:54321` so the server inside the container can reach the database while the browser keeps using `127.0.0.1`.

## License

[PolyForm Noncommercial 1.0.0](LICENSE). You can use, study and modify it for noncommercial purposes, as long as you keep the required notices and credit the author. For a commercial license, use the form linked in the `LICENSE`.

Game data provided by [IGDB](https://www.igdb.com). Achievement progress provided by [RetroAchievements](https://retroachievements.org). Save State is a personal project with no affiliation with Sony, Nintendo, Microsoft, Valve, IGDB, Twitch, RetroAchievements or any publisher. Names, covers and trademarks belong to their owners.

Made by [Nathã Grazzioli (localhost-ayu)](https://github.com/localhost-ayu) · natha@grazzioli.dev
