<p align="center">
  <img
    src="public/icon-512.png"
    alt="Japanese bento box logo for the Bento money tracker"
    width="256"
    height="256"
  />
</p>

# Bento

Bento is an offline money tracker for **subscriptions**, **trips**, and **transactions** stored only on this device. Spreadsheet imports and JSON backups are included as well.

Documentation questions live in the [`docs/`](docs/) directory.

## Load it on a phone

The live PWA is [https://jamieatucker.github.io/Bento/](https://jamieatucker.github.io/Bento/). GitHub Pages paths are case-sensitive, so the repo name must stay `Bento`.

1. Open the deployed site (or `npm run preview` after a production build) in Safari on iPhone/iPad or Chrome on Android.
2. **iPhone / iPad:** tap Share, then **Add to Home Screen**.
3. **Android / desktop Chrome:** use the install banner, or the install icon in the address bar.
4. Open **Bento** from the home screen. After the first load it works offline. Allow notifications if you want a heads-up when a subscription bill is soon due.

The production service worker is required for install and offline use, so `npm run dev` is for editing, not for adding the app to a phone.

## Run it locally on a computer

Use **Node 18+** (this project is tested on Node 24):

```bash
export PATH="$HOME/.local/n/bin:$PATH"
npm install
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/). Data stays in IndexedDB (`FinanceTrackerDB`) for that browser and origin.

To try the installable offline build:

```bash
npm run build
npm run preview
```

Then open [http://localhost:4173/](http://localhost:4173/). On a Mac you can also double-click **Finance Tracker.app** in this folder; that launcher name is unchanged so the existing shortcut still works.

Useful commands: `npm test`, `npm run test:e2e`, `npm run lint`, `npm run storybook`.
