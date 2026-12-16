# Gemini vs Lovable system prompts

Sources copied into this folder:

- `config/gemini-system-prompt.txt`
- `config/lovable-system-prompt.txt`

Master Prompt PDFs used for rules and delivery:

- `docs/MasterPrompt_WebsiteConsultancy.pdf`
- `docs/MasterPrompt_PromptEngineerAndCreator.pdf`

## What each prompt optimizes for

**Gemini prompt:** generate a complete React + TypeScript SPA in one XML `<changes>` payload. It wants a handful of files, no CSS files, `index.tsx` at the project root, and Tailwind in markup. That shape is useful for greenfield demos. It fights this repo: Bento already has `src/`, Dexie, Vite, CSS tokens, and tests.

**Lovable prompt:** edit an existing Vite + React + Tailwind + TypeScript app in small search-replace steps. It asks for discussion when the request is unclear, reuse of current files, modular components, and verification against the live preview. That matches a conversion of Finance-Tracker into Bento.

## Route chosen for this project

Follow Lovable’s *engineering* habits, not Gemini’s file-dump format, then apply the Website Consultancy Master Prompt on top:

1. Keep the existing Vite `src/` tree. Do not flatten files to the repo root.
2. Change UI in small modules (atoms, molecules, organisms). Leave Dexie and import math alone.
3. Prefer search-replace on class names and shell chrome over rewriting feature pages.
4. Use atomic design, WCAG 2.0, and GitHub Pages relative paths from the Master Prompt.
5. Document Memory Files, feature overviews, and Mermaid diagrams after the code lands.

Gemini’s “no CSS files” rule is rejected here: Bento tokens live in `src/theme/tokens.css` so brown/black/red can change in one place.
