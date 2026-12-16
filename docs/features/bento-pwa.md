# Feature: Bento PWA shell

Created: 2026-12-16

## What it does

Bento is the installable offline shell around the existing money tools. The home screen name is Bento. The app can be added from Chromium or iOS, caches the shell for offline reload, and keeps controls clear of the iPhone island with safe-area padding. The skip-to-content link stays available for desktop keyboard use and is hidden on phone and touch PWAs.

## How it was implemented

`public/manifest.json` names the app and points at `./icon-192.png` and `./icon-512.png`. `index.html` links that manifest with relative paths and `viewport-fit=cover`. Vite builds with `base: './'` and `vite-plugin-pwa`, which emits `sw.js`. `public/sw.js` is the readable relative-path worker used as the source contract; the production build writes a Workbox `sw.js` that precaches hashed assets and imports `notification-sw.js` for bill-notification clicks, IndexedDB due-bill checks, and `push` events. `PwaInstallBanner` handles `beforeinstallprompt` and the iOS Share hint. `NotificationPermissionBanner` asks for notification permission. `PwaUpdateToast` asks before applying a waiting worker. GitHub Pages deploys that `dist/` build through `.github/workflows/pages.yml`.

## How to edit

- Name, colors, icons: `public/manifest.json`
- Precache list: `vite.config.ts` Workbox `globPatterns`
- Install copy: `src/components/organisms/PwaInstallBanner.tsx`
- Shell padding: `src/App.tsx`
