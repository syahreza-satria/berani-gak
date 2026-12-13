# Berani Gak?

An offline Truth or Dare party game for a group of friends sharing one phone, tablet or laptop.
No accounts and no server: all game data stays in the browser (IndexedDB).
The interface and built-in cards are in Indonesian.

## Features

- Random player picker that never picks the same person twice in a row when others are available.
- Truth or Dare cards filtered by difficulty and category, with 216 built-in cards in 9 categories. A player may pick Truth at most twice in a row (skips count), then has to take a Dare. The "Dewasa (18+)" category is never preselected.
- Players can join, leave (soft removal) and come back while a game is running.
- The running turn survives a refresh or a closed tab.
- Game history and per-player statistics.
- Undercover, a second party game on the same device (3–20 players): everyone gets a secret word, except the Undercover, who gets a similar one, and Mr. White, who gets none, then the group votes them out.
- Background music and sound effects (taps, typing, category choices, page changes, dialogs and every game moment), synthesized in the browser (no audio files), with a mute button.
- Card and category management, with built-in cards protected from deletion.
- JSON backup and restore (merge or replace).
- Installable PWA that works with no internet after the first load.

## Requirements

Node.js 22 or newer.

## Install and develop

```bash
npm install
npm run dev        # http://localhost:3000
```

The service worker is **not** active under `npm run dev`. Use a production build to try offline mode.

## Build and preview

```bash
npm run build      # static site in out/, plus the service worker
npm start          # serves out/ on http://localhost:3000
```

`npm run build` runs `next build` and then [scripts/build-sw.mjs](scripts/build-sw.mjs), which precaches every
exported file. Running `next build` on its own produces a site without offline support.

## Checks

```bash
npm run typecheck
npm run lint
npm test                               # unit and integration tests (Vitest)
npx playwright install chromium        # once
npm run build && npm run test:e2e      # browser tests, including offline and update flows
```

On Windows, if Vitest fails with `Cannot read properties of undefined (reading 'config')`, the terminal's
current folder has a lowercase drive letter (`c:\…`). `cd` into the project using `C:\…` and run it again.

## Deploy

Any static HTTPS host works. **HTTPS is required** for offline mode and installation (`localhost` is the
only exception, so a phone visiting your laptop's IP over plain HTTP will not work offline).

- **Vercel:** import the repository. [vercel.json](vercel.json) sets the build command and the `out` folder.
- **Cloudflare Pages:** build command `npm run build`, output directory `out`.
  [public/_headers](public/_headers) stops `sw.js` from being cached.

The app must be served from the root of a domain, not from a sub-path.

### Speed Insights (Vercel only)

Enable **Speed Insights** in the Vercel project's dashboard, then redeploy. Page speed measurements are sent
only from Vercel builds while the device is online. Game data is never sent, and query strings are removed.

## Using it offline at the gathering

Do this **before** you lose signal:

1. Open the deployed address on the device you will play on.
2. Install it: browser menu → **Install app** or **Add to Home Screen**.
3. Open the installed app and wait for **Siap Offline** on the home screen.
4. Turn on airplane mode, close the app and reopen it to make sure it starts.

On iOS the installed app keeps its own storage, separate from Safari, so add custom cards after installing.
Browsers can clear site data when storage is low or when you clear browsing data: export a backup from
**Pengaturan** if your cards matter to you.

### Updates

A new release downloads in the background and waits. The app shows **Versi baru sudah siap** and only
reloads when you tap **Perbarui**. Updating replaces cached files and leaves your data alone.

## Architecture

```text
src/
  app/             Screens (Next.js App Router, all statically exported)
  components/      UI: shadcn/ui primitives, game, players, shared
  modules/         Business logic per domain
    game/engine/   Pure functions: player pick, card pick, turn state machine
    game/services/ Game flow, coordinating the engine with the database
  infrastructure/  Dexie database, migrations, repositories, service worker
  data/            Built-in categories and cards
```

- IndexedDB is the source of truth. Zustand holds only animation, busy and service worker status.
- A turn moves through `selecting_player → choosing_type → revealing_content → active_challenge →
  recording_result`, stored on the session so it can be restored.
- Each revealed card is copied onto the session, then into history, so later edits never rewrite the past.

### Changing data

- **Database shape:** add a new version in
  [migrations](src/infrastructure/database/migrations/index.ts). Never edit a released one.
- **Built-in cards:** only append to the lists in [src/data](src/data), then raise `SEED_VERSION` in
  [seed.ts](src/infrastructure/database/seed.ts). Card IDs are derived from their position.

## Build notes

- Next.js 16.5 on Windows writes some route data files under folder names the browser does not request.
  `build-sw.mjs` renames them; on Linux and macOS that step does nothing.
- Fonts (Fredoka, Nunito) are downloaded during the build and served locally.
- The home logo and app icons are generated from [assets/logo.jpeg](assets/logo.jpeg). After changing it, run
  `node scripts/generate-icons.mjs`; the script assumes the same layout (cards above, lettering below).
