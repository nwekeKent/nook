# Nook

Nook is a local-first infinite workspace for arranging notes, code snippets, links, and task lists on a spatial canvas.

## Features

- Infinite DOM-based canvas with wheel panning and cursor-centered zoom
- Pointer-based card dragging and edge/corner resizing
- Markdown notes, deferred Shiki code highlighting, validated links, and task lists
- Editable card titles and collision-aware block creation
- A focused first-run empty state with no demo data added to new workspaces
- Smart paste for URLs, likely code, and plain text
- Session undo/redo with recoverable deletion
- IndexedDB persistence through Dexie
- Versioned JSON backup and replacement restore
- Installable PWA with offline app-shell caching and controlled update prompts
- Reduced-motion support and keyboard-accessible creation, movement, deletion, resizing, and canvas panning

## Local Data

Nook has no account, backend, analytics, or cloud synchronization. Blocks and viewport state are stored in IndexedDB in the current browser profile.

Browser storage can be cleared by browser settings or storage policies. Use **Workspace options → Export backup** to download a versioned JSON backup. Restoring a backup replaces the active workspace after validation and confirmation.

Remote favicon requests may contact the origin of a saved link. Link content remains usable when favicons are unavailable or the app is offline.

## Development

Requirements:

- Node.js 20+
- pnpm 10+

```bash
pnpm install
pnpm dev
```

The development server runs at `http://localhost:5500`.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Vite development server |
| `pnpm build` | Type-check and build the production app/PWA |
| `pnpm preview` | Preview the production build |
| `pnpm test` | Run unit and component tests |
| `pnpm test:watch` | Run unit tests in watch mode |
| `pnpm lint` | Run ESLint |
| `pnpm format` | Format the repository |
| `pnpm format:check` | Check formatting |
| `pnpm type-check` | Run TypeScript checks |
| `pnpm storybook` | Start Storybook on port 6006 |
| `pnpm build-storybook` | Build Storybook |

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Mod + Z` | Undo |
| `Mod + Shift + Z` | Redo |
| `Mod + Shift + N` | Create Note |
| `Mod + Shift + C` | Create Code |
| `Mod + Shift + L` | Create Link |
| `Mod + Shift + T` | Create Task |
| `Delete` / `Backspace` | Delete selected card when an editor is not focused |
| `Escape` | Leave editing and clear selection |
| `Alt` + arrow | Move the selected card by one world unit |
| `Alt + Shift` + arrow | Move the selected card by ten world units |
| Arrow keys while canvas is focused | Pan the canvas |
| `Shift` + arrow while canvas is focused | Pan the canvas by a larger step |
| Arrow keys on a resize handle | Resize by one world unit |
| `Shift` + arrow on a resize handle | Resize by ten world units |

## Architecture

```text
src/
├── blocks/        Block models, registry, and editors
├── canvas/        Viewport, card shell, gestures, toolbar, and commands
├── components/    Workspace composition and UI primitives
├── db/            Dexie database, schema validation, backup, and hydration
├── lib/           Markdown and syntax-highlighting utilities
├── pwa/           Controlled service-worker update UI
├── stores/        Zustand workspace, history, viewport, and persistence slices
├── stories/       Storybook examples and manual scale-profiling surfaces
└── test/          Representative and 100/250/500-block fixtures
```

Canvas transforms are rendered imperatively through `requestAnimationFrame`. Transient drag and resize geometry stays in DOM styles during a gesture and commits once when the gesture ends. Individual cards subscribe to their own Zustand records to avoid full-list rendering for one card update.

## Current Limitations

- Desktop browsers are the v1 target; phone and tablet editing are not optimized.
- Workspace data does not synchronize between browsers or devices.
- Link metadata is limited to user-entered titles, hostname derivation, and favicon attempts because arbitrary metadata requests are restricted by CORS.
- Automated browser tests are not part of the current workflow; cross-browser canvas, PWA installation, and offline reopening are verified manually.

See `docs/plan.md` and `docs/tech-stack.md` for product constraints and technical decisions. Use `docs/manual-validation.md` for browser/PWA release acceptance and `docs/performance.md` for large-workspace profiling.
