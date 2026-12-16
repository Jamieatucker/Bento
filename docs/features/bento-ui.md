# Feature: Bento compartments

Created: 2026-12-16

## What it does

The UI is a Japanese bento tray: brown wood, lacquer black, and shu red. Each money view sits in a compartment (`BentoCell`). Subscriptions, trip budgets, and transactions keep the same forms and math as Finance-Tracker.

## How it was implemented

Tokens live in `src/theme/tokens.css`. Type uses Shippori Mincho and Zen Kaku Gothic New. `BentoGrid` stacks cells on phones and uses a 12-column tray from tablet width. Feature pages still wrap content in `HudPanel`, which now re-exports `BentoCell`. Charts keep D3 layout; fills use the shu-led categorical palette. Subscription pie details appear on hover, tap, or keyboard focus. Phones and coarse-pointer screens also show a horizontal row of 44px name chips so every subscription is easy to browse. Arrow keys move along that row. The selected slice is restored after switching tabs in the same session. After scrolling, a Back to top button returns to the header. Desktop keyboard users can tab to Skip to content; phones do not show that control.

## How to edit

- Colors: `src/theme/tokens.css` and `THEME` in `src/lib/contrast.ts`
- Cell chrome: `src/components/molecules/BentoCell.tsx`
- Tray columns: `src/components/organisms/BentoGrid.tsx`
- Digest layout: `src/features/dashboard/Dashboard.tsx`
- Logo: `src/favicon.svg` plus PNG icons in `public/`
- Stories: `*.stories.tsx` beside each component
