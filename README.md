# FinanceTracker

Offline-first personal finance PWA: **subscriptions**, **trip budgets** (date-range timelines plus a vacation planner), and **transactions**, with CSV/TSV/XLSX import. Data stays in IndexedDB via Dexie—no backend.

## Stack

React · TypeScript · Tailwind CSS · Vite · Dexie.js · D3 · vite-plugin-pwa · Vitest · Playwright

## Running the app locally

Everything runs on your machine; there is no server account and no API key. Your data stays in this browser.

### Easiest: double-click the app

In Finder, open this project folder and double-click **Finance Tracker**. One Terminal window opens and starts the app, and your browser opens to [http://localhost:5173/](http://localhost:5173/).

Your data lives in one browser *profile*. The app looks through Brave, Chrome, and Edge for the profile that already has Finance Tracker trips on this port, and opens that one. To force a browser or profile, create `.finance-tracker.local` in this folder:

```
FINANCE_TRACKER_BROWSER=Brave Browser
FINANCE_TRACKER_PROFILE=Default
```

The profile is the folder name shown at `brave://version` → Profile Path (for example `Profile 4`). Leave `FINANCE_TRACKER_PROFILE` empty for Safari or Firefox, or leave `FINANCE_TRACKER_BROWSER` empty to use your default browser. `FINANCE_TRACKER_DETECT=0` skips the scan and uses Brave's Browsing profile. To move trips from another profile, open the app there, go to **Settings → Download backup .json**, then restore that file in the profile you use.

Leave that Terminal window open while you use the app. Press `Ctrl+C` in it (or close the window) when you want to stop. Double-clicking the app again while it is already running just brings the browser back.

The first time macOS may ask whether Finance Tracker can control Terminal. Choose Allow. If Finder says the app is from an unidentified developer, right-click it, choose **Open**, then **Open** again.

Keep `Finance Tracker.app` inside this folder. It runs the `finance-tracker` command next to it, and that command finds Node for you (including the Node 24 install under `~/.local/n`, so you do not have to fix `PATH` yourself).

From Terminal, the same thing is:

```bash
cd "/Users/jamietucker/Downloads/Projects by Cursor/FinanceTracker"
./finance-tracker
```

`./finance-tracker --check` prints the Node version, the browser and profile it will open, and exits without starting the app.

The steps below are the same thing typed by hand, plus how to test the installable offline build. Editing files while `./finance-tracker` is running still hot-reloads.

### 1. Use the right Node

Vite 8 needs **Node 18+** (Node 24 is what this project is built and tested against). On this machine the default `node` on `PATH` is still v16, which fails with a cryptic engine/syntax error, so put the newer Node first in **every new terminal**:

```bash
export PATH="$HOME/.local/n/bin:$PATH"
node -v   # expect v24.x — if you see v16, the export didn't take
```

To stop repeating that, add the same `export` line to your `~/.bashrc` (or `~/.zshrc`).

### 2. Install dependencies

```bash
cd "/Users/jamietucker/Downloads/Projects by Cursor/FinanceTracker"
npm install
```

Only needed the first time, after pulling changes, or if `node_modules` is missing.

### 3. Start the dev server

```bash
npm run dev
```

Open **http://localhost:5173/**. The page hot-reloads as you edit `src/`. Stop the server with `Ctrl+C`.

Your data lives in the browser's IndexedDB (`FinanceTrackerDB`), tied to that browser profile and origin — so `localhost:5173` and `localhost:4173` each have their own separate data. Use **Settings → Download backup .json** before clearing browser data or switching machines.

### 4. Try the offline / installable version

The service worker only exists in a production build, so offline mode can't be tested via `npm run dev`:

```bash
npm run build     # writes dist/ including the service worker
npm run preview   # serves the built app at http://localhost:4173/
```

With that open, use DevTools → Network → **Offline** (or turn off Wi-Fi) and reload: the app shell and all your data still load. The install icon in the browser's address bar adds it as a standalone desktop/mobile app.

### Commands

| Command | What it does |
|---------|--------------|
| Double-click `Finance Tracker.app` | Starts the app and opens it in your browser |
| `./finance-tracker` | Same thing, from Terminal |
| `npm run dev` | Dev server with hot reload at `:5173` |
| `npm run build` | Typecheck + production build into `dist/` |
| `npm run preview` | Serve the built app at `:4173` (needed for offline/PWA testing) |
| `npm test` | Unit + DB tests (Vitest, 121 tests) |
| `npm run test:e2e` | Playwright offline-import smoke test against the built app |
| `npm run lint` | oxlint |

`npm run test:e2e` builds and previews the app itself, so don't run it while `npm run preview` is already using port 4173 (or pick another port: `E2E_PORT=4180 npm run test:e2e`). On a fresh machine it also needs the browser once: `npx playwright install chromium`.

### If something goes wrong

| Symptom | Fix |
|---------|-----|
| Double-click does nothing, or macOS blocks the app | Right-click `Finance Tracker` → Open → Open. Allow it to control Terminal if asked |
| Syntax/engine error on any npm command | Wrong Node — use `./finance-tracker` (it picks Node 18+ itself), or re-run the `export PATH` line from step 1 |
| `Port 5173 is in use` | An old dev server is still running: `pkill -f vite`, or `npm run dev -- --port 5174` |
| Blank page after an update | Stale service worker: DevTools → Application → Service Workers → **Unregister**, then hard-reload |
| Want to start from empty data | DevTools → Application → IndexedDB → delete `FinanceTrackerDB`, then reload (export a backup first) |
| Trips or other data look missing | Run `./finance-tracker --check` to see which profile it opens. Move data with Settings → backup .json. Finished trips move to Settings → Removed trips (kept 30 days) after the retention period, which you can change under Finished trips |
| Two Terminal windows open | Make sure `Finance Tracker.app/Contents/Resources/open-terminal.applescript` is present (the launcher uses it) |
| Import says "no rows mapped" | Open Settings, then the mapping dropdowns, and point the required roles (marked `*`) at the right columns |

## Layout

| Path | Role |
|------|------|
| `Finance Tracker.app` | Double-click to start the app (must stay in this folder) |
| `finance-tracker` | Terminal command that starts the app and opens the browser |
| `src/features/*` | Modular feature pages |
| `src/db/` | Dexie schema + repositories |
| `src/lib/` | Parsers, FK helpers, trip/timeline math, chart series |
| `src/components/charts/` | D3 pie, bar, and progress (subscriptions + trip budgets) |
| `docs/` | PRD, architecture, technical, feature overview |
| `tasks/` | Plan, active context, changelog |
| `diagrams/` | Mermaid system overview |
| `tests/` | Unit + DB tests (Vitest) |
| `e2e/` | Playwright: import + offline shell, Trip Budgets planner |

## Theme

Cyan (primary), black (secondary), and grey (tertiary). Type is sized for WCAG 2 AA contrast and 44px targets. Tokens in `src/index.css` and `tailwind.config.js`.

## Documentation

Start with `docs/product_requirement_docs.md` and `docs/feature-overview.md`.
