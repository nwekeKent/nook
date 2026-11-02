# Infinite Personal Workspace: Technical Decisions

This document records the technical choices for v1. `docs/plan.md` is the canonical product and implementation plan. `package.json` is the authority for installed package versions.

The guiding principles are local-first operation, responsive spatial interactions, a small dependency surface, and an extensible block system.

## Implementation Note

The documented v1 stack is now active: Zustand, Dexie, Motion, Shiki, and `vite-plugin-pwa` are installed. The workspace hydrates from IndexedDB, persists blocks and viewport state, supports versioned backup/restore and session history, and builds an offline-capable app shell. Automated checks cover unit/component behavior and static Storybook builds; cross-browser canvas and PWA acceptance are performed manually.

## 1. Rendering Model

Nook is an infinite-canvas application rendered with normal DOM elements and CSS transforms. It does not use the HTML `<canvas>` drawing API.

The canvas contains two conceptual layers:

```text
Viewport (fixed to the browser window)
└── World (translated and scaled)
    ├── Note card
    ├── Code card
    ├── Link card
    └── Task card
```

Each card remains normal React and HTML. This preserves native text editing, form controls, links, focus, accessibility semantics, CSS styling, and browser selection behavior.

The world has no stored boundary. Its viewport transform is represented by:

```ts
type Viewport = {
  x: number;
  y: number;
  zoom: number;
};
```

Cards use world coordinates and absolute positioning. The world container receives a transform equivalent to:

```css
transform: translate(var(--viewport-x), var(--viewport-y))
  scale(var(--viewport-zoom));
transform-origin: 0 0;
```

Viewport culling may be added after profiling, but DOM rendering remains the v1 model.

## 2. Core Stack

| Layer | Decision | Reason |
| --- | --- | --- |
| UI framework | React 19 | Existing application foundation and appropriate for rich DOM-based cards |
| Build tool | Vite 8 | Fast client-side development and static production output |
| Language | TypeScript 6 | Type-safe block unions, registry definitions, commands, and persistence |
| Routing | TanStack Router | Existing type-safe route foundation |
| Styling | Tailwind CSS 4 | Existing styling system with semantic design-token support |
| UI primitives | shadcn/ui and Base UI | Existing accessible component foundation |
| Icons | Hugeicons | Consistent stroke icons rendered through `HugeiconsIcon` |
| State | Zustand | Selector-based subscriptions and lightweight command-oriented state |
| Persistence | Dexie and IndexedDB | Async structured local storage with schema migrations |
| Spatial gestures | Native Pointer and Wheel Events | One coordinate and gesture system with full control over editable cards |
| Code highlighting | Shiki | High-quality syntax highlighting outside active text editing |
| Offline delivery | vite-plugin-pwa | Installable app shell, offline reopening, and controlled updates |
| Testing | Vitest, Testing Library, and Storybook | Unit/component coverage, static UI builds, and manual browser profiling surfaces |

Nook supports light, dark, and system themes from **Workspace options → Theme**. Colors use semantic tokens with a `.dark` override. The preference is stored in `localStorage` (not IndexedDB) because an inline script in `index.html` must read it synchronously before first paint to avoid a theme flash. System mode follows OS changes live, and the `theme-color` meta tag is updated to match.

## 3. Planned Dependencies

Add these packages when their implementation phase begins:

```bash
pnpm add zustand dexie shiki vite-plugin-pwa
```

Do not add these packages for v1:

- `react-zoom-pan-pinch`
- `@dnd-kit/core`
- `lucide-react`

Pan, zoom, drag, and resize are closely coupled in a free-form spatial editor. Owning them through one native event system avoids competing transforms and pointer ownership.

## 4. Supported Environment

v1 targets desktop browsers with mouse and trackpad input:

- Current Chrome
- Current Safari
- Current Firefox

Tablet and phone editing are not v1 requirements. Pointer Events should still be used instead of mouse-only events so later touch support does not require replacing the interaction foundation.

## 5. Canvas Interactions

### Panning and Zooming

- Wheel and two-finger trackpad scrolling pan the viewport.
- `Ctrl/Cmd + wheel` zooms toward the cursor.
- Trackpad pinch zoom uses the browser's corresponding wheel gesture.
- Visible zoom controls provide zoom in, zoom out, and zoom to fit.
- Zoom is clamped to documented minimum and maximum values.
- Cursor-centered zoom preserves the world coordinate beneath the pointer.

Mouse wheels and trackpads both produce wheel events and cannot always be reliably distinguished. Modifier-based zoom avoids device heuristics and produces consistent cross-browser behavior.

### Block Dragging and Resizing

- The card header is the drag surface.
- Card content remains available for editing and selection.
- Resize handles belong to the shared card shell.
- Pointer capture keeps a gesture active when the pointer leaves its original element.
- Pointer deltas are converted to world deltas using the current zoom.
- Transient movement stays local during a gesture.
- Final position or dimensions commit to Zustand and persistence on gesture end.

### Selection

v1 supports one selected block at a time. Selection state should still use an ID set internally so future multi-selection does not require redesigning the state shape.

Clicking empty canvas space clears selection. Dragging a block brings it to the front.

## 6. Data Model

Block content is a discriminated union. Do not use `Record<string, unknown>` for persisted content.

```ts
type BlockType = 'note' | 'code' | 'link' | 'task';

type BlockBase<TType extends BlockType, TContent> = {
  id: string;
  type: TType;
  title?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  createdAt: number;
  updatedAt: number;
  content: TContent;
};

type NoteBlock = BlockBase<'note', { text: string }>;

type CodeBlock = BlockBase<
  'code',
  {
    language: string;
    code: string;
  }
>;

type LinkBlock = BlockBase<
  'link',
  {
    url: string;
    pageTitle?: string;
    favicon?: string;
    preview?: string;
  }
>;

type TaskBlock = BlockBase<
  'task',
  {
    items: Array<{
      id: string;
      text: string;
      done: boolean;
    }>;
  }
>;

type Block = NoteBlock | CodeBlock | LinkBlock | TaskBlock;
```

`BlockBase.title` is an optional user-defined card title. `LinkBlock.content.pageTitle` is metadata describing the linked page. Keeping them separate avoids overwriting user intent when metadata changes.

IDs use `crypto.randomUUID()`.

Connections are deferred to v1.1 and will use a separate persisted model and table.

## 7. Block Registry

The registry is the only place that maps a block type to type-specific rendering and creation behavior.

Each registration provides:

- React component
- Hugeicons icon definition
- Human-readable label
- Default dimensions
- Minimum dimensions
- Initial content factory

Canvas code must not switch on block type. Block components must not own spatial position, selection, viewport, or persistence behavior.

## 8. State Architecture

Use one Zustand workspace store composed from internal slices:

- Blocks
- Viewport
- Selection
- History
- Persistence status

This keeps subscriptions narrow while allowing create, delete, undo, and restore operations to update related state atomically.

After startup hydration, Zustand is authoritative for the active session. Components read state and invoke actions through the store; they do not call Dexie directly.

High-frequency pointer state may live in component refs or temporary local state during gestures. Only meaningful committed values enter the global store.

### Hook and Component Boundaries

Nook uses feature hooks to orchestrate behavior and thin controller components to connect those hooks to presentational views.

- Hooks own event handlers, gesture lifecycle, and multi-step workflows.
- Presentational components receive data, refs, and callbacks through props.
- Presentational components do not subscribe to Zustand or access Dexie.
- Pure coordinate math remains in framework-independent utility functions.
- Zustand slices own state transitions.
- Repository modules own IndexedDB access.
- Rendering operations such as mapping data to JSX may remain in views.

Avoid both a single workspace god-hook and a hook for every trivial action. Hooks should represent cohesive features such as `useCanvasViewport`, `useBlockDrag`, `useBlockResize`, and `useWorkspacePersistence`.

## 9. Persistence

Dexie wraps IndexedDB and remains the durable source of workspace data between sessions.

The initial schema contains:

- `blocks`, keyed by block ID
- `settings`, containing the single workspace viewport and schema metadata

Persistence behavior:

- Hydrate Zustand from Dexie before presenting the restored workspace.
- Persist create and delete operations immediately.
- Persist move and resize operations at gesture end.
- Debounce text and checklist content writes.
- Attempt to flush pending content when the document becomes hidden.
- Never write on every pointer-move event.
- Expose `saving`, `saved`, and `error` status to the UI.
- Add explicit Dexie versions and migrations for every persisted schema change.
- Write only what changed. Store records are immutable, so the persistence slice diffs the current block map against the last persisted one by reference and issues `bulkPut`/`bulkDelete` for changed and removed blocks only. Viewport-only saves touch just the `viewport` setting.
- Full replacement (`replaceWorkspace`) is reserved for first launch and backup restore.

### Multiple Tabs

Nook may be open in several tabs or in a tab and the installed PWA at once. After each successful save, a tab posts the changed block IDs on the `nook-workspace` `BroadcastChannel` (`src/db/workspace-sync.ts`). Other tabs reload those records from IndexedDB, merge them into their store, and mark them as persisted so they are not written back. A restore broadcasts a `reset` and other tabs reload the whole workspace.

Because writes are per block, two tabs only conflict when they edit the same block, and then the last save wins. Receiving a remote change clears that tab's undo history, since restoring an older snapshot would roll back the other tab's work. Viewport changes are not applied across tabs; each tab keeps its own view.

IndexedDB writes can fail because of browser policies, storage limits, or private browsing. Failures must remain visible while preserving the current in-memory state.

## 10. Undo and Redo

v1 includes bounded, session-only undo and redo history.

History records meaningful commits:

- Create block
- Delete block
- Move block
- Resize block
- Grouped content-editing session

Pointer movements and individual keystrokes do not create history entries. Native input undo may operate while an editor has focus; workspace undo applies when canvas-level shortcuts are handled.

Deleting a block is immediate and displays an Undo toast instead of a confirmation dialog.

History is not persisted across reloads.

Snapshots are the previous block-map references rather than deep copies. Because every mutation replaces only the changed record, unchanged blocks are shared between snapshots and an undo step costs one map of pointers, not a clone of every block.

## 11. JSON Backup and Restore

Because browser storage can be cleared, v1 includes manual JSON export and import.

```ts
type WorkspaceBackup = {
  schemaVersion: 1;
  exportedAt: number;
  viewport: Viewport;
  blocks: Block[];
};
```

Import must validate the schema before modifying active data. Restore behavior should be explicit about whether it replaces or merges the workspace; replacement is the simpler v1 default.

Backup is a durability feature, not a sharing or cloud-sync system.

## 12. Code Blocks

The v1 Code block uses a normal textarea while editing and deferred or cached Shiki output when not actively editing.

This avoids the complexity and bundle cost of Monaco or CodeMirror while preserving native text editing behavior. Highlighting must not run on every keystroke for large blocks.

## 13. Link Blocks

Link blocks remain client-only in v1:

- Store the URL immediately.
- Derive and display the hostname.
- Allow users to edit the shared card title.
- Fetch the site's favicon with a neutral globe icon fallback.
- Clearly tolerate offline and failed favicon requests.
- Do not depend on guaranteed Open Graph metadata.
- Do not add a serverless metadata proxy or public scraping API.

Fetching a remote favicon contacts the linked host. This behavior should be documented as part of local-data and privacy guidance.

## 14. Offline and PWA Behavior

v1 is an installable Progressive Web App.

`vite-plugin-pwa` provides:

- Web app manifest
- Install metadata and icons
- Service-worker generation
- Static app-shell caching
- Offline reopening after the first successful load
- Controlled update detection

When a new deployment is available, the app prompts the user to refresh. It must not automatically reload during active work.

IndexedDB stores workspace data independently from the service-worker asset cache. Core workspace data remains available offline; remote favicons may not.

## 15. Testing and Performance

### Unit Tests

- Screen-to-world and world-to-screen conversion
- Cursor-centered zoom calculations
- Zoom clamping
- Drag and resize delta conversion
- Registry defaults
- Store commands and history grouping
- Backup validation
- Persistence migrations

### Component Tests

- Shared card selection and controls
- Editing safeguards
- Delete and Undo behavior
- Save status
- Block-specific editors

### Manual Browser Validation

- Pan and zoom in Chrome, Safari, and Firefox where automation permits
- Drag and resize at multiple zoom levels
- Create, edit, reload, and restore
- Offline reopening
- PWA update prompt
- JSON export and replacement import

Performance is profiled with 100, 250, and 500-block fixtures. Viewport culling is added only when measurements demonstrate the need.

The release checklist is maintained in `docs/manual-validation.md`; the repeatable profiling procedure is maintained in `docs/performance.md`.

## 16. Suggested Source Structure

```text
src/
├── blocks/
│   ├── code/
│   ├── link/
│   ├── note/
│   ├── task/
│   ├── BlockRenderer.tsx
│   ├── block-registry.ts
│   └── types.ts
├── canvas/
│   ├── CanvasController.tsx
│   ├── CanvasView.tsx
│   ├── CanvasToolbar.tsx
│   ├── CardShell.tsx
│   ├── geometry.ts
│   ├── viewport.constants.ts
│   ├── viewport.types.ts
│   └── hooks/
│       └── useCanvasViewport.ts
├── db/
│   ├── database.ts
│   ├── workspace-repository.ts
│   └── workspace-sync.ts
├── stores/
│   ├── workspace-store.ts
│   └── slices/
├── components/
│   └── ui/
└── routes/
```

Create new directories and abstractions only when implementation requires them.

## 17. Deployment

Vite produces a static build. Nook deploys to Vercel through its Git integration: pull requests get preview URLs and `main` deploys to production. `vercel.json` sets the install and build commands, an SPA fallback rewrite, long-lived immutable caching for hashed `/assets/*`, always-revalidate caching for `/`, `/index.html`, and `/sw.js` (so service-worker updates are noticed promptly), and basic security headers. HTTPS is required for reliable service-worker and PWA behavior outside localhost.

GitHub Actions (`.github/workflows/ci.yml`) runs format, lint, type-check, unit tests, and a production build on pull requests and pushes to `main`. Node is pinned to 24 through `.nvmrc` (CI) and `engines` (Vercel). The generated `src/routeTree.gen.ts` is committed so `tsc` works on a fresh checkout before Vite has generated it.

v1 requires no application server, account system, cloud database, or environment variables.

## 18. Future Cloud Sync

Cloud sync is not part of v1. Components must not access Dexie directly so a future sync coordinator can be inserted behind store commands and repository boundaries.

No cloud provider is selected now. Choosing one before validating the local workspace would create premature architecture constraints.
