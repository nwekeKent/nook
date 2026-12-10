# Nook

[![CI](https://github.com/nwekeKent/nook/actions/workflows/ci.yml/badge.svg)](https://github.com/nwekeKent/nook/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A local-first infinite canvas for notes, code snippets, links, checklists and sticky notes. Everything stays in your browser: no account, no backend, no tracking, and it works offline once installed.

**[Try it live → nook.tochinweke.xyz](https://nook.tochinweke.xyz)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img alt="Nook workspace with a note, a code snippet, a checklist, a link, sticky notes and a folder on a dotted canvas" src="docs/screenshot-light.png">
</picture>

## Features

**Canvas**

- Infinite canvas with pan, momentum, zoom toward the cursor (25–200%) and zoom to fit
- Select and Hand tools, with `Space` to pan temporarily
- Drag and resize cards with snapping to other cards (with alignment guides) and to the grid
- Multi-select by `Shift`-click, box select or `Mod + A`, with bulk duplicate, colour, tidy, move and delete

**Cards**

- **Note:** Markdown with a small formatting toolbar, sanitised when rendered
- **Code:** live Shiki highlighting with automatic language detection and one-click copy
- **Link:** validated URLs with favicon and hostname
- **Task:** checklists with inline editing
- **Sticky:** coloured paper squares for quick scraps
- **Folder:** groups cards into a stack you can open, reorder, drop cards into and ungroup
- Smart paste turns a pasted URL into a link, code into a code card, and anything else into a note
- Card colours, tags with a multi-tag filter and tag rename, and editable titles

**Finding things**

- `Mod + K` fuzzy search across titles, content and tags, including cards inside folders, then jumps to the card
- A hint when cards are out of view, with **Show all**

**Data**

- Automatic IndexedDB saving through Dexie, writing only what changed
- Tabs and the installed app stay in sync without overwriting each other
- Undo and redo for every edit, with grouped keystrokes
- Versioned JSON backup and validated restore
- Persistent storage request and a storage usage readout

**App**

- Installable PWA that works offline, with an update prompt that never reloads mid-edit
- Light, dark and system themes with no flash on load
- Keyboard access for creating, moving, resizing and deleting cards, a screen-reader live region, and reduced-motion and reduced-transparency support

The full behaviour reference is in [docs/product-overview.md](docs/product-overview.md).

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 19, TypeScript, Tailwind CSS 4, Base UI (shadcn), Hugeicons, Motion |
| State | Zustand (viewport, blocks, history and persistence slices) |
| Storage | IndexedDB through Dexie, BroadcastChannel for cross-tab sync |
| Editors | Shiki highlighting, Marked and DOMPurify for Markdown |
| Build | Vite, vite-plugin-pwa, TanStack Router |
| Quality | Vitest and Testing Library, Playwright, Storybook, ESLint, Prettier, Husky and commitlint |
| Hosting | Vercel, with GitHub Actions CI |

The reasoning behind these choices is in [docs/tech-stack.md](docs/tech-stack.md) and [docs/interesting-decisions.md](docs/interesting-decisions.md).

## Your data

Nook has no account, backend, analytics or cloud sync. Cards and the viewport are stored in IndexedDB in your browser profile.

Browsers can clear site storage, so use **Workspace options → Export backup** to keep a copy. Restoring a backup replaces the workspace after validation and confirmation.

Link cards load the saved site's favicon, which contacts that site. Links work without favicons and offline.

## Getting started

Requirements: Node.js 24 (see `.nvmrc`) and pnpm 10+.

```bash
pnpm install
pnpm dev
```

The dev server runs at `http://localhost:5500`.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Vite dev server |
| `pnpm build` | Type-check and build the production app and PWA |
| `pnpm preview` | Preview the production build |
| `pnpm test` | Run unit and component tests |
| `pnpm test:watch` | Run unit tests in watch mode |
| `pnpm test:all` | Run every Vitest project, including Storybook tests |
| `pnpm test:e2e` | Run the Playwright suite in Chromium (starts the dev server) |
| `pnpm lint` | Run ESLint |
| `pnpm format` / `pnpm format:check` | Format, or check formatting |
| `pnpm type-check` | Run TypeScript checks |
| `pnpm storybook` / `pnpm build-storybook` | Run Storybook on port 6006, or build it |
| `pnpm icons` | Regenerate the PWA icons from the SVG sources |

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `N` `C` `L` `T` `S` | New note, code, link, task or sticky |
| `V` / `H`, hold `Space` | Select tool / Hand tool, pan while held |
| `Mod + K` | Search cards and jump to one |
| `Mod + Z` / `Mod + Shift + Z` | Undo / redo |
| `Mod + A`, `Shift + click`, `Shift + drag` | Select all, add to selection, box select |
| `Mod + D` | Duplicate selection |
| `Mod + ]` / `Mod + [` | Bring to front / send to back |
| `Alt + arrows` (`+ Shift`) | Move selection by 1 (10) units |
| `Alt` while dragging | Drag or resize without snapping |
| `Delete` / `Backspace` | Delete selection |
| `Shift + 1` | Zoom to fit |
| `Escape` | Stop editing and clear selection |

The full list is in [docs/product-overview.md](docs/product-overview.md#10-keyboard-shortcut-reference) and in the app under **Workspace options → Keyboard shortcuts**.

## Architecture

```text
src/
├── blocks/        Block models, registry, and each type's editor
├── canvas/        Viewport, card shell, gestures, snapping, search, toolbar
├── components/    Workspace composition and UI primitives
├── db/            Dexie database, schema validation, backup, cross-tab sync
├── lib/           Markdown and syntax-highlighting utilities
├── pwa/           Service-worker update prompt
├── routes/        TanStack Router routes
├── stores/        Zustand workspace store and its slices
├── stories/       Storybook examples and scale-profiling surfaces
└── test/          Representative and 100/250/500-card fixtures
```

Canvas transforms are applied imperatively through `requestAnimationFrame`. Drag and resize geometry stays in DOM styles during a gesture and commits to the store once at the end. Each card subscribes only to its own record, so editing one card doesn't re-render the rest.

## CI and deployment

[CI](.github/workflows/ci.yml) runs on every pull request and every push to `main`. It checks formatting, lint, types and unit tests, then builds. The Playwright suite runs locally.

Vercel deploys a preview for every pull request and deploys `main` to production. `vercel.json` sets the build, an SPA fallback, long-lived caching for hashed assets, revalidation for `index.html` and the service worker, and basic security headers. No environment variables are needed.

To deploy your own copy, import the repository in Vercel and set the production branch to `main`.

## Limitations

- One workspace. There's no sync across browsers or devices, and no sharing.
- No arrows between cards, and no image or file cards.
- Link previews are limited to favicon and hostname, because CORS blocks fetching page metadata.
- Desktop-first. Touch and phone editing aren't optimised.
- Undo history resets on reload.

Planned and possible work is tracked in [docs/features-ideas.md](docs/features-ideas.md) and [docs/improvements.md](docs/improvements.md).

## Docs

- [Product overview](docs/product-overview.md): everything a user can do today
- [Tech stack](docs/tech-stack.md): technical choices and constraints
- [Interesting decisions](docs/interesting-decisions.md): notable engineering choices and why
- [Plan](docs/plan.md): the original product plan
- [Performance](docs/performance.md): profiling large workspaces
- [Manual validation](docs/manual-validation.md): browser and PWA release checklist
- [Improvements](docs/improvements.md) and [Feature ideas](docs/features-ideas.md): what could come next

## License

[MIT](LICENSE)
