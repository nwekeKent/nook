# Infinite Personal Workspace Implementation Plan

## Product Goal

Build a local-first, infinite 2D workspace where users can create, arrange, resize, edit, and connect different kinds of information as cards on an unbounded canvas.

The v1 product supports four block types:

- Note
- Code
- Link
- Task

Canvas behavior and the shared card shell must remain independent from block content. Future block types should be added through a central registry without changes to core spatial logic.

## Guiding Constraints

- Local-first and fully functional offline
- No account, backend, or cloud synchronization in v1
- DOM-based rendering with CSS transforms
- Installable PWA that can reopen offline after its first successful load
- Desktop-first support for current Chrome, Safari, and Firefox
- Light, dark, and system themes built on semantic color tokens
- Smooth interaction with at least 100 visible blocks
- High-frequency gestures stay local during interaction and commit when the gesture ends
- Feature hooks orchestrate behavior while components remain presentational
- Pure geometry, store transitions, and persistence remain framework-independent
- Spatial organization is primary; folders and required categorization are excluded
- All block types use a shared card shell
- Accessibility and reduced-motion preferences are considered from the start

## Existing Foundation

The repository already includes:

- React 19
- TypeScript
- Vite
- TanStack Router
- Tailwind CSS v4
- shadcn/ui foundations
- Hugeicons
- Vitest and Testing Library
- Storybook
- ESLint and Prettier
- Husky and commitlint

## Current Implementation Status

The core v1 workflow is implemented:

- All four registered block types support creation, editing, titles, movement, resizing, and deletion.
- Canvas pan/zoom, cursor anchoring, momentum, reduced motion, and zoom controls are active.
- Drag and resize preview through local DOM state and commit once at gesture completion.
- Dexie schema v3 persists blocks, timestamps, dimensions, z-order, and viewport state.
- Startup hydration gates workspace rendering and exposes local save/error status.
- Session undo/redo, deletion recovery, JSON backup/restore, smart paste, and keyboard commands are active.
- The app manifest, app icons, service worker, offline shell, and controlled update prompt are configured.
- Unit/component tests, lint, formatting, type-check, app build, and Storybook build are automated.
- New profiles start with an empty workspace, while deterministic 100, 250, and 500-block fixtures are available only in tests and Storybook.
- Keyboard card movement, focused-canvas panning, focus recovery, and live announcements are active.

Manual validation remains required for current Chrome, Safari, and Firefox canvas behavior, installation, update prompts, and offline reopening. Large-workspace profiling remains an ongoing quality task rather than a release-blocking abstraction mandate.

## Required Tools and Libraries

### Application State

**Zustand**

Use Zustand for blocks, selection, viewport state, and canvas commands. It provides focused stores and selector-based subscriptions without the ceremony of Redux.

```bash
pnpm add zustand
```

### Local Persistence

**Dexie**

Use Dexie as the IndexedDB wrapper. Store block records and workspace viewport settings separately, with schema versioning from the beginning.

```bash
pnpm add dexie
```

### Gestures

Prefer native Pointer Events for canvas panning, block dragging, and resizing. This keeps the interaction layer controllable and independent from drag-and-drop abstractions designed primarily for lists.

Browser APIs:

- Pointer Events
- Pointer capture
- Wheel events
- `requestAnimationFrame`
- CSS transforms
- `ResizeObserver` where necessary

Add a gesture library only if native handling becomes unreasonably complex after the initial prototype.

The v1 interaction convention is:

- Wheel and two-finger trackpad scrolling pan the workspace
- `Ctrl/Cmd + wheel` and trackpad pinch zoom toward the cursor
- Visible controls provide zoom in, zoom out, and zoom to fit

### Code Highlighting

**Shiki** is the preferred syntax highlighter because it provides editor-quality highlighting and supports many languages. Highlighting should be deferred or cached so it does not run continuously while typing.

```bash
pnpm add shiki
```

An editable textarea can be paired with highlighted output when the editor is not focused. Monaco is intentionally avoided in v1 because of bundle size and interaction complexity.

### Link Metadata

No client-only solution can reliably fetch metadata from arbitrary websites because of CORS. For v1:

- Store the URL immediately
- Derive a hostname and request the site's favicon when possible
- Allow a user-defined card title independently from linked-page metadata
- Attempt metadata only where browser access permits
- Do not make a proxy or backend a v1 dependency
- Use a neutral icon when the favicon is unavailable or the app is offline

### Icons

**Hugeicons** (`@hugeicons/react` with `@hugeicons/core-free-icons`) is the single icon provider.

Use direct icon imports, render them through `HugeiconsIcon`, and store icon definitions in the block registry.

### IDs

Use the browser-native `crypto.randomUUID()` API. No ID package is required.

### Offline Delivery

**vite-plugin-pwa**

Use `vite-plugin-pwa` for the web app manifest, install metadata, app-shell caching, offline reopening, and controlled service-worker updates.

```bash
pnpm add vite-plugin-pwa
```

When a new deployment is available, prompt the user before refreshing rather than interrupting active work.

### Undo, Backup, and Recovery

Undo and redo use a bounded, session-only command history in the Zustand store. History entries represent meaningful commits such as completed moves, resizes, creates, deletes, and grouped editing sessions.

v1 also includes versioned JSON backup and replacement restore because IndexedDB can be cleared by browser policies or users.

### Testing and Profiling

Use the tools already installed:

- Vitest for state, geometry, registry, and persistence unit tests
- Testing Library for block editing and toolbar interactions
- Storybook for isolated card shells and block variants
- Static Storybook builds for isolated UI and manual profiling surfaces
- React DevTools Profiler and browser Performance tools for drag, pan, and zoom profiling

A small Playwright suite in `e2e/` covers the core flows in Chromium: create/edit/reload, zoomed drag, smart paste, backup round-trip, cross-tab sync, off-screen recovery, and the shortcuts dialog. Safari, Firefox, and PWA acceptance use the maintained manual checklist.

## Proposed Source Structure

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
│   ├── Canvas.tsx
│   ├── CanvasGrid.tsx
│   ├── CanvasToolbar.tsx
│   ├── CardShell.tsx
│   ├── SelectionLayer.tsx
│   ├── geometry.ts
│   └── viewport.ts
├── components/
│   └── ui/
├── db/
│   ├── database.ts
│   └── workspace-repository.ts
├── hooks/
├── stores/
│   └── workspace-store.ts
└── routes/
```

This structure may evolve as behavior becomes clearer. Avoid creating abstractions before at least two consumers need them.

## Core Data Model

Use a discriminated union so block content remains type-safe.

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
type CodeBlock = BlockBase<'code', { language: string; code: string }>;
type LinkBlock = BlockBase<
  'link',
  { url: string; pageTitle?: string; favicon?: string; preview?: string }
>;
type TaskBlock = BlockBase<
  'task',
  { items: Array<{ id: string; text: string; done: boolean }> }
>;

type Block = NoteBlock | CodeBlock | LinkBlock | TaskBlock;

type Viewport = {
  x: number;
  y: number;
  zoom: number;
};

type WorkspaceBackup = {
  schemaVersion: 1;
  exportedAt: number;
  viewport: Viewport;
  blocks: Block[];
};
```

`BlockBase.title` is the optional user-defined card title. `LinkBlock.content.pageTitle` describes the linked page and must not overwrite that title.

Persist connections in a separate table when that feature is implemented.

## Phase 0: Product and Technical Baseline

### Goals

- Replace starter-specific UI with a minimal workspace route
- Establish shared naming, data conventions, and quality checks
- Record performance and browser support expectations

### Work

- Confirm minimum viewport and test current Chrome, Safari, and Firefox
- Define zoom limits, default zoom, minimum card sizes, and canvas coordinate conventions
- Add Zustand, Dexie, Shiki, and vite-plugin-pwa as their phases begin
- Add the block model, viewport model, and block registry types
- Add unit-test helpers and representative block fixtures
- Keep generated files and build artifacts out of source control where appropriate

### Acceptance Criteria

- Type checking, linting, unit tests, and production build pass
- A new block type can be represented by the type system and registry without canvas changes
- Coordinate and viewport conventions are documented in code

## Phase 1: Persistent Canvas and Note Vertical Slice

### Goals

Validate the architecture through one complete workflow: open the workspace, create a note, move it, edit it, reload, and find everything restored.

### Work

- Build the full-screen canvas surface and world container
- Implement a subtle grid that remains useful across zoom levels
- Implement empty-space pointer panning
- Implement wheel and two-finger trackpad panning
- Implement cursor-centered `Ctrl/Cmd + wheel` and pinch zoom
- Clamp zoom from 25% to 200%, use 10% control increments, and provide a reset-view action
- Create one Zustand workspace store composed from internal slices
- Create the Dexie database and initial schema
- Hydrate blocks and viewport state at startup
- Persist meaningful changes with controlled or debounced writes
- Expose `saving`, `saved locally`, and `error` persistence states
- Implement the block registry and renderer
- Implement `CardShell` with selection, header drag handle, delete action, and visual states
- Implement Note blocks with editable text
- Add a toolbar action that creates a Note at the viewport center
- Restore viewport, block content, position, dimensions, and z-index after reload

### Interaction Rules

- Pointer movement updates transforms through local state or refs during a gesture
- Global state and IndexedDB update when the gesture ends
- Dragging a block brings it to the front
- Editing content must not accidentally pan or drag the canvas
- Zoom preserves the world coordinate under the cursor

### Acceptance Criteria

- Users can pan and zoom without visible jumps
- Users can create, select, edit, move, and delete Note blocks
- Reload restores the exact workspace and viewport state
- Wheel, trackpad, modifier zoom, and visible controls follow the documented convention
- Core geometry and store actions have unit tests

## Phase 2: Shared Card Resizing and Interaction Polish

### Goals

Complete common card behavior before adding more content types.

### Work

- Add corner or edge resize handles to `CardShell`
- Enforce registry-defined minimum and default dimensions
- Keep resizing stable at different zoom levels
- Clear selection when clicking empty canvas space
- Add keyboard deletion with input and editing safeguards
- Delete immediately with an Undo toast rather than a confirmation dialog
- Add bounded, session-only undo and redo for meaningful workspace commits
- Add Escape behavior for cancelling transient interaction state
- Define focus-visible and selected states
- Store selection as an ID set while limiting v1 interactions to one selected block
- Add optional shared card titles with a type-label fallback
- Add reduced-motion behavior
- Prevent native text selection during drag and resize without disrupting editing

### Acceptance Criteria

- Drag and resize behavior is implemented once in the shared shell
- Blocks cannot resize below their content-safe minimum
- Interactions work at minimum and maximum zoom
- Keyboard and pointer actions do not conflict with text editing
- Undo history groups completed gestures and editing sessions rather than raw events
- Card shell behavior is covered in Storybook and browser tests

## Phase 3: V1 Block Types

### Goals

Deliver Code, Link, and Task blocks using the shared registry and shell.

### Code Block

- Language selector
- Editable source content
- Syntax-highlighted read mode or non-editing layer
- Copy-to-clipboard action
- Deferred or cached highlighting to protect typing performance

### Link Block

- URL input and validation
- Derived hostname and remote favicon with an offline fallback
- Optional shared card title and separately stored linked-page title
- Safe external-link behavior
- Graceful fallback when metadata cannot be fetched

### Task Block

- Add, edit, complete, and remove checklist items
- Stable item IDs
- Keyboard-friendly item creation
- Completed styling without excessively reducing readability

### Registry Work

Each registration provides:

- Render component
- Hugeicons icon definition
- Human-readable label
- Default dimensions
- Minimum dimensions
- Content factory for new blocks

### Acceptance Criteria

- All four block types can be created, edited, moved, resized, deleted, and restored
- Adding each type requires no type-specific branch in canvas interaction code
- Invalid or partial content does not crash rendering or persistence
- Each block has focused component and state tests

## Phase 4: Creation and Smart Paste

### Goals

Make adding information immediate and low-friction.

### Work

- Build an accessible floating creation toolbar
- Add keyboard shortcuts for opening the creation menu
- Place new blocks at the pointer or viewport center with collision offsetting
- Handle clipboard paste when focus is on the canvas
- Detect URLs and create Link blocks
- Detect likely code conservatively and offer or create Code blocks
- Fall back to Note blocks for plain text
- Never intercept paste inside editable fields
- Focus the relevant editor after creating a block

### Acceptance Criteria

- Any v1 block can be created within two interactions
- Pasting a URL on the canvas creates a Link block
- Pasting normal text creates a Note block
- Smart detection has a safe fallback and never discards clipboard content
- Creation behavior works at arbitrary pan and zoom values

## Phase 5: Reliability, Performance, and Accessibility

### Goals

Meet the v1 quality bar before extending scope.

### Work

- Generate test workspaces containing 100, 250, and 500 blocks
- Profile pan, zoom, drag, hydration, and content editing
- Use narrow Zustand selectors to limit re-renders
- Memoize individual block rendering only where profiling justifies it
- Batch or debounce persistence writes while preserving durability
- Add viewport culling when profiling shows it is necessary
- Render a margin around the visible viewport to prevent pop-in
- Add database migration and corruption or error handling
- Add loading and persistence-error states
- Add versioned JSON export, validation, and replacement restore
- Add a web app manifest, install metadata, and app icons
- Cache the static app shell for offline reopening
- Prompt before activating service-worker updates
- Verify tab order, focus management, labels, and contrast
- Verify reduced-motion behavior
- Add tests for reload restoration and IndexedDB operations
- Test mouse, trackpad, keyboard, and touch or pointer behavior on supported browsers

### Performance Targets

- Pan, zoom, drag, and resize aim for 60 fps on a representative laptop
- No IndexedDB write on every pointer-move event
- No full block-list React render for one block's content update
- Initial load remains responsive with at least 100 persisted blocks

### Acceptance Criteria

- The app remains usable and visually stable with 100+ blocks
- Reload restoration is covered by repository tests and manual browser validation
- Persistence failures are visible and do not silently lose in-memory work
- A valid JSON backup can replace and restore the workspace
- The installed app reopens offline after its first successful load
- Core workflows are usable by keyboard where spatial interaction permits

## Phase 6: Connections (v1.1 Stretch Goal)

### Goals

Allow users to express visual relationships between blocks without coupling connections to block content.

### Work

- Add the `Connection` model and Dexie table
- Render connections in an SVG layer in world coordinates
- Add card connection handles
- Draw a temporary path while creating a connection
- Resolve connection targets and cancel invalid drops
- Update paths during block movement and resizing
- Select and delete connections
- Add optional labels only after unlabeled connections are stable

### Acceptance Criteria

- Connections remain attached while blocks move and resize
- Pan and zoom apply consistently to cards and lines
- Deleting a block removes or safely handles related connections
- Connection rendering does not trigger expensive updates across all blocks during drag

## Phase 7: V1 Release Preparation

### Goals

Ship a coherent local-only MVP rather than a collection of prototypes.

### Work

- Remove remaining starter content and development-only UI from production
- Add a short first-run empty state without a forced onboarding flow
- Add basic keyboard shortcut documentation
- Confirm IndexedDB schema migration behavior
- Run type-check, lint, unit, browser, and production build checks
- Perform a manual cross-browser interaction pass
- Document local-data behavior and current limitations
- Verify JSON backup and replacement restore with representative data
- Verify installability, offline reopening, and controlled update prompts

### V1 Definition of Done

- Note, Code, Link, and Task blocks are fully usable
- Blocks support creation, editing, selection, movement, resizing, and deletion
- Pan and cursor-centered zoom feel immediate
- All content and viewport state restore after reload
- The workspace is installable and reopens offline after its first successful load
- Users can export and restore a versioned JSON backup
- Completed canvas actions can be undone and redone during the active session
- 100+ blocks remain usable on representative hardware
- New block types can be registered without modifying canvas interaction logic

## Testing Strategy

### Unit Tests

- Screen-to-world and world-to-screen coordinate conversion
- Cursor-centered zoom calculations
- Viewport bounds and zoom clamping
- Block creation and registry defaults
- Selection, movement, resize, and z-index store actions
- Smart-paste classification
- Persistence serialization and migration
- History grouping and bounded undo/redo
- Backup schema validation

### Component Tests

- Card selection and controls
- Note editing
- Code language and copy behavior
- Link validation and fallback state
- Task item keyboard interactions
- Creation toolbar accessibility

### Manual Browser Validation

- Pan and zoom interaction
- Drag and resize at multiple zoom levels
- Create, edit, reload, and restore workflow
- Paste on canvas versus paste inside an editor
- Keyboard deletion and focus safeguards
- Offline reopening and service-worker update prompts
- JSON export and replacement restore

### Storybook Coverage

- Card shell states
- Each block type with empty, populated, selected, focused, and constrained-size examples
- Persistence and error UI states

## Architectural Guardrails

- Canvas code must not switch on block type
- Block components must not own spatial position or viewport state
- IndexedDB writes must not occur on every pointer move
- Persisted schema changes require explicit Dexie versions and migrations
- Derived UI state should not be persisted unless restoration requires it
- Undo and redo history remains session-only
- Do not introduce a backend to solve link previews in v1
- Do not add virtualization before profiling demonstrates the need
- Do not use array indexes as IDs for blocks or task items
- Avoid a general plugin architecture until external block extensions are a real requirement

## Risks and Mitigations

### Gesture Conflicts

Text selection, editing, panning, dragging, and resizing can compete for the same pointer events.

Mitigation: assign explicit interaction surfaces, use pointer capture, and define gesture priority before adding block complexity.

### Zoom Mathematics

Incorrect coordinate conversion creates jumping cards and zoom drift.

Mitigation: centralize geometry functions and test cursor-centered zoom and drag calculations independently.

### Persistence Churn

Writing every intermediate gesture state can hurt responsiveness and IndexedDB health.

Mitigation: keep gesture state transient and commit final values on pointer release, with debounced content writes.

### Link Preview Limitations

Browser CORS restrictions prevent reliable arbitrary metadata fetching.

Mitigation: design a useful URL card without metadata and treat richer previews as progressive enhancement.

### Syntax Highlighting Cost

Highlighting large code blocks during every keystroke may create input lag.

Mitigation: debounce highlighting, cache results, and separate editing from highlighted display.

### Large DOM Counts

Hundreds of rich cards may eventually make full DOM rendering expensive.

Mitigation: profile first, then add viewport culling while retaining a DOM-based editing model.

## Deferred Work

These items remain outside v1 unless requirements change:

- Accounts and authentication
- Cloud or multi-device synchronization
- Real-time collaboration
- Image, document, data, command, and idea blocks
- Semantic connection types
- Groups, boards, folders, or tags
- Search and find-on-canvas
- Sharing
- Multi-selection and marquee selection
- Mobile-first editing
- Canvas or WebGL rendering
- Third-party block plugins

## Next Hardening Work

1. Follow `docs/manual-validation.md` in current Chrome, Safari, and Firefox with mouse and trackpad input.
2. Verify installation, offline reopening, and controlled update prompts on a production deployment using the same checklist.
3. Profile the Storybook 100, 250, and 500-block fixtures using `docs/performance.md`.
4. Add viewport culling only if profiling demonstrates that it is necessary.
5. Continue expanding Storybook states and accessibility checks as UI variants are added.
