# Interesting Technical Decisions

These are the notable engineering choices in Nook: what was done, where it lives, and why it matters. File references point to the current source.

---

## Rendering and the Canvas

### 1. DOM cards instead of `<canvas>` or WebGL

Every card is an ordinary React/HTML element placed absolutely inside a single "world" `div` that gets one `translate3d(...) scale(...)` transform. The trade-off is deliberate. Drawing on a canvas would scale to many more items, but you'd have to rebuild text editing, selection, focus, links, form controls, screen-reader semantics, and copy/paste yourself. With the DOM, all of that comes from the browser. Spatial logic lives in `src/canvas/`, and cards stay plain components.

### 2. The viewport is rendered outside React

`useCanvasViewport` (`src/canvas/hooks/use-canvas-viewport.ts`) subscribes directly to the Zustand store and writes the world transform in a `requestAnimationFrame` callback. Multiple viewport changes in one frame are batched into a single DOM write. Panning, zooming, and momentum never re-render the card tree. Even the grid is just `background-position` / `background-size` on the canvas element, updated in the same frame, so it stays perfectly aligned with the cards without rendering any grid elements.

### 3. Preview vs. commit for viewport changes

The hook separates `previewViewport` (updates only the ref and the DOM) from `commitViewport` (writes to the store, which schedules persistence). Drag-panning and spring animations call preview on every frame and commit once at the end. Spring-driven zoom and momentum work the same way, so a 300ms animation doesn't cause 18 store writes.

### 4. Gestures run in DOM styles and commit once

- **Drag** (`use-block-drag.ts`): while the pointer moves, only `element.style.transform = translate3d(dx, dy, 0)` is written. On pointer-up, `moveBlock` runs once and the transform is cleared.
- **Resize** (`use-block-resize.ts`): writes `left/top/width/height` straight onto the element during the gesture, then calls `resizeBlock` once at the end.

There's no React render and no IndexedDB write per `pointermove`. Pointer capture keeps the gesture alive when the cursor leaves the card. Both hooks restore DOM styles on unmount, so an interrupted gesture doesn't leave a card stuck mid-transform.

**Hold to drag.** A press on a header or resize handle only becomes a gesture after it has been held for 150ms without wandering more than 5px (`src/canvas/hooks/pointer.ts`). Moving away first abandons the press, so a quick click while the cursor is sweeping stays a click. Before this, the card moved by however far the cursor travelled during the click. The card lifts when the hold registers, which gives feedback before it moves. Canvas panning stays immediate, since wheel and trackpad are the main way to pan.

**Stuck-gesture guards.** Drag, resize, and pan all end on a `pointermove` that reports no primary button held, and on `lostpointercapture`. If a release is swallowed (a context menu, switching windows mid-drag), plain hovering can no longer keep moving things.

### 5. Exponential zoom that treats wheels and trackpads the same

Zoom uses `zoom * Math.exp(-deltaY * 0.0025)` instead of fixed steps. Trackpad pinch arrives as `wheel` events with `ctrlKey: true`, so one code path handles mouse wheels, pinch gestures, and `Cmd+scroll`. You don't need fragile "is this a trackpad?" heuristics. Wheel deltas are also normalized across `deltaMode` (pixel, line, page) in `geometry.ts#normalizeWheelDelta`, because Firefox reports line units.

### 6. Cursor-anchored zoom, even while animating

`zoomAtPoint` keeps the world coordinate under the cursor fixed. The animated zoom-button path computes the anchored world point once, then interpolates only the zoom value, deriving `x/y` from it on every frame. Interpolating `x`, `y`, and `zoom` independently would make the anchor drift.

### 7. Momentum panning with clamped, sampled velocity

Pan gestures keep the last 100ms of pointer samples. On release, `releaseVelocity` (`geometry.ts`) returns zero if the total travel is within the 5px click slop, or if the newest sample is more than 80ms old (the pointer paused before release). Otherwise it averages over the sample window and clamps to ±2.5 px/ms. Only a result above 0.35 triggers a pair of Motion springs (one per axis). Before this, a click with 3px of wobble could coast the scene ~60px, and a drag that paused before release still flew off using its last two samples. A shared completion counter commits the final viewport after both axes settle. Reduced motion skips momentum entirely.

### 8. Card scroll passes through to the canvas

The wheel handler checks whether the hovered `[data-card-scroll]` element can scroll further in the wheel's direction. If it can, the card scrolls. If it's at its top or bottom, the canvas pans. That lets long cards stay readable without trapping the user's scroll.

## State Architecture

### 9. One Zustand store composed from slices

`workspace-store.ts` combines `viewport`, `blocks`, `history`, and `persistence` slices into one store. Cross-cutting actions like "delete + record history + persist" or "undo + clear selection + persist" happen atomically. Narrow selectors still keep subscriptions small.

### 10. Per-card subscriptions instead of list rendering

`CanvasController` subscribes only to the *list of IDs* (`useShallow(Object.keys(blocks))`). Each `ConnectedBlock` subscribes to `blocks[id]` plus booleans like `selectedIds.has(id)` and `editingBlockId === id`. Editing one card re-renders only that card. Moving a card doesn't re-render the canvas, because the ID list doesn't change.

### 11. Block bodies get a "runtime" object, not the store

Block components (`src/blocks/*`) never import the store. `ConnectedBlock` hands each body a small `BlockBodyRuntime` with `editing`, `startEditing`, `stopEditing`, `getBlock`, `commitContent`, and `resizeHeight`. Block editors stay presentational and can be tested in isolation, and they'd keep working if the persistence or sync layer changed behind the store.

### 12. Registry-driven block types

`block-registry.ts` is the only place that maps a type to its label, icon, accent colors, body component, default/min size, and factory. The toolbar, Add menu, empty state, renderer, and resize minimums all read from it, and the canvas code has no `switch (block.type)`. One caveat: schema validation (`db/schema.ts`) and `contentForBlock` still branch per type, so a new block type means touching those as well.

### 13. Selection was a `Set` before multi-select existed

`selectedIds: Set<string>` started with single-select behavior, so adding multi-select later didn't change the state shape or its consumers. Group actions (`moveBlocks`, `deleteBlocks`, `duplicateBlocks`, `setBlocksColor`, `restackBlocks`, `tidyBlocks`) each record history once, so a group change is one undo step. A group drag moves the other selected cards by the same DOM transform and commits every position on release. Box selection is `Shift`-drag so a plain drag on empty canvas keeps panning.

### 13b. Folders are cards, and membership lives on the card

A folder is a `folder` block whose name is its title. Cards inside point at it with an optional `folderId`, so there's one folder per card and no list to keep in sync. Everything that draws or measures the canvas (rendering, snapping, box select, select-all, zoom to fit, the tag bar) skips cards with a `folderId` through `isOnCanvas`. Undo needs nothing new: moving cards into a folder is one snapshot like any other change. Backups and stored data drop a `folderId` that points at a missing folder, or sits on a folder, so a bad link can only put a card back on the canvas, never hide it.

### 14. Exit animations survive store deletion

`ConnectedBlock` keeps a `lastBlockRef`. When a block is removed from the store, the component still renders its last known record, so `AnimatePresence` can play the exit animation. A later fix animates the `scale` property instead of `transform` (`1089ee3`), because transform was already used for drag previews and the two fought each other.

## Editing and History

### 15. Draft-and-debounce content editing with a global flush

`useContentEditor` (`src/blocks/use-content-editor.ts`) keeps a local draft per editor and commits to the store 400ms after the last change. Every pending commit is registered in a module-level `pendingEditors` map. `useWorkspaceHydration` flushes that map on `visibilitychange: hidden` and `pagehide`, then forces a persistence flush. Typing right before closing the tab still gets saved.

### 16. "The store wins" over a stale draft

Before committing, the editor checks whether store content changed since its last commit, for example after an undo or a restore. If it did, the stale draft is dropped instead of overwriting the newer state. A structural `contentEquals` also skips no-op commits that would add useless history entries.

### 17. Snapshot undo with key-based coalescing and structural sharing

History stores whole `blocks` snapshots, capped at 50. Snapshots are the previous map *references*, not deep copies. Every mutation replaces only the changed record, so unchanged blocks are shared across all snapshots. Each mutation records under a key such as `move:<id>` or `content:<id>`. Repeat records with the same key within 600ms are merged. A burst of `Alt+Arrow` nudges or a typing session becomes one undo step without any explicit begin/end transaction API. Sharing references keeps each step to one map of pointers. Because an undo puts back the *same* record objects, the change-only saves (#20) write just the blocks that actually changed.

### 18. Drag history is recorded lazily

A drag records history up front only if `bringToFront` will change the z-index, so the undo point captures the original stacking. Otherwise it records only on pointer-up, and only if the card actually moved. A click on a header that doesn't move the card creates no undo entry.

### 19. Auto-grow that only grows

`useAutoGrow` watches the editor with `input` events, a `ResizeObserver`, and a `MutationObserver`. It grows the card to fit its content, capped at 560px. It never shrinks the card, pauses during a manual resize (`data-resizing`), and writes with `history: false`, so growth isn't an undo step. A user who resizes a card bigger keeps that size.

## Persistence

### 20. Change-only saves by reference, in a serialized write queue

The persistence slice remembers the block map and viewport it last wrote. Each save compares the current map with that one by reference and writes only changed blocks (`bulkPut`) and removed ones (`bulkDelete`) in one transaction. A viewport-only save touches just the `viewport` setting. Full replacement is kept for first launch and restore. Writes are chained on a single promise (`saveQueue`), so they never interleave. A monotonically increasing `revision` makes sure only the *latest* save updates the UI status, so a slow earlier write can't show "Saved" after a newer one failed. Create, delete, undo, and redo save immediately. Everything else is debounced by 500ms. If a diff is computed while an earlier write is still queued, it may repeat some puts and deletes. Those are idempotent, so the result stays correct.

### 20a. Cross-tab change notices instead of locking

After a successful save, a tab posts the changed IDs on a `BroadcastChannel` (`src/db/workspace-sync.ts`). Other tabs re-read those records from IndexedDB, which is the source of truth, rather than trusting the message's ordering. They merge the records and mark them as persisted so they aren't echoed back. Each tab gets a random ID, so a tab ignores its own messages, and the channel exists only while the hydration hook is mounted. A restore sends `reset`. Receiving tabs clear their undo history, because snapshot undo would otherwise roll back the other tab's edits. This was chosen over a single-writer lock (Web Locks) because both tabs stay editable.

### 21. An `initialized` flag separates "new user" from "empty workspace"

Settings store `initialized: true` after the first write. Hydration uses it to tell a brand-new profile apart from a user who deleted every card. The two would otherwise look the same, since both have zero blocks.

### 22. Validated, versioned backups

The backup format carries `format: 'nook-workspace'` and `version: 1`. That's independent of the Dexie schema version (currently 3), so internal migrations don't break exported files. `parseBackup` checks every field type, finite numbers, zoom bounds, per-type content shape, and duplicate IDs *before* any data is touched. The UI adds a 10 MB cap and a confirmation step.

### 23. Explicit Dexie migrations from the start

`database.ts` declares versions 1 → 3. The v3 upgrade backfills `createdAt`/`updatedAt` on existing records instead of assuming fresh data.

## Content Rendering

### 24. Shiki trimmed to the minimum

- Uses `shiki/core` with the **JavaScript regex engine** instead of the Oniguruma WASM engine, which avoids shipping a WASM binary.
- Imports only 9 common languages and 1 theme by path, not the full bundle. Ten more (Rust, Java, C, C++, Ruby, PHP, YAML, Markdown, TSX, JSX) load on first use with a dynamic `import()` per grammar, so they cost nothing until a block needs them.
- Loads the highlighter with a lazy `import()`, so it isn't in the initial bundle.
- Highlights on every keystroke, **synchronously**: once the highlighter has loaded, `codeToHtml` is a plain function call, so colors update in the same render as the text. Until then (or past 20,000 characters) escaped plain text renders.
- If highlighter setup fails, the cached promise is reset so the next attempt can retry, and escaped plain text renders in the meantime.

### 25. Highlighted layer and textarea overlay share one grid cell

The Code block stacks the Shiki output and the editing `<textarea>` in the same CSS grid cell, with matching font, padding, and line-height, and syncs scroll between them. While editing, the textarea's text is transparent (only its caret and selection show), so the highlighted layer underneath is what you read. This gives a native editor with live highlighting and no CodeMirror or Monaco dependency. A `::after` zero-width space on the highlighted `<code>` keeps a trailing empty line as tall as the textarea's.

### 25a. `auto` is a stored language, not a schema change

A code block's `language` can be `'auto'`, which means "detect it from the code" (`detectLanguage` in `src/lib/detect-language.ts`, the same rules smart paste uses). `language` was already a plain string, so backups and the database need no migration, and blocks with an explicit language behave as before. New code blocks start on Auto; choosing a language in the dropdown locks it. Detection returns nothing for text it can't place, so a half-typed line renders as plain text instead of being colored as the wrong language.

### 26. Markdown sanitized at render time

Notes are stored as raw Markdown and rendered with `marked` (GFM, `breaks: true`), then passed through `DOMPurify` before `dangerouslySetInnerHTML`. Storing source instead of HTML keeps backups portable and safe.

### 27. Defensive URL handling

`normalizeHttpUrl` adds `https://` to scheme-less input, then allows *only* `http:` and `https:`. That blocks `javascript:` and `data:` links. External links use `rel="noopener noreferrer"`. The favicon is a best-effort `/favicon.ico` guess with a globe fallback underneath; the `<img>` simply removes itself on error.

### 28. Conservative smart paste

`classifyPastedText` only creates a Link for text with no whitespace that either has an explicit `http(s)://` scheme or a dotted host (`example.com`). A bare word normalizes to a valid URL like `https://hello/`, so a scheme or dot is required. It only creates Code when the text is multi-line *and* matches keyword or punctuation signals. Everything else becomes a Note, so clipboard content is never lost. Paste inside any editable element is left alone.

Language inference runs ordered rules from most to least distinctive: HTML, Bash, Go, SQL, Python, TypeScript, CSS, then JavaScript. A strict `JSON.parse` check runs first. Each rule only has to rule out the languages below it, which avoids things like `import x from 'y'` being read as Python.

`normalizeHttpUrl` also rejects hostnames containing whitespace or `%`. Chromium percent-encodes spaces in hosts instead of rejecting them as the URL spec does. As a result, "Remember to call back" parsed as a URL in Chrome but not in Node. Unit tests passed while the e2e suite failed, which is how this was caught.

## Theme, PWA, and Tooling

### 29. No flash of the wrong theme

An inline script in `index.html` reads `localStorage['nook-theme']` and sets the `dark` class before React loads. The theme preference lives in `localStorage` instead of IndexedDB because it has to be read *synchronously* before first paint. `theme-store.ts` also rewrites the `<meta name="theme-color">` tags at runtime, replacing the media-qualified pair with one explicit tag once the user picks a theme. It listens for OS changes only while in System mode.

### 30. PWA with prompt-only updates

`vite-plugin-pwa` is configured with `registerType: 'prompt'` and `injectRegister: null`, and `UpdatePrompt` registers the service worker manually. A new deploy never reloads the page while someone is editing. The PWA plugin is disabled when Vite runs under Storybook.

### 31. Hooks orchestrate, components present

Behavior lives in feature hooks (`useCanvasViewport`, `useBlockDrag`, `useBlockResize`, `useBlockActions`, `useBlockCreation`). Thin controllers wire hooks to presentational views (`CanvasView`, `CardShell`, `BlockRenderer`), which never touch Zustand or Dexie. Pure math is in `geometry.ts` and is unit-tested.

### 32. Accessibility built into spatial interactions

- Resize handles are real `<button>`s with direction labels and arrow-key support.
- An `aria-live="polite"` region announces moves (with coordinates), deletes, undo/redo, and panning. The message is cleared and set again on the next frame so repeated identical messages are still read out.
- Focus recovery: after a delete, focus moves to a neighboring card. After an undo that restores a card, focus moves to that card.
- Rendered (non-editing) Code views are focusable `role="button"` elements that enter edit mode on `Enter`.

### 33. Deterministic scale fixtures, never shipped to users

Generated workspaces with 100, 250, and 500 blocks exist only in tests and Storybook (`src/test/fixtures`, `workspace-scale.stories.tsx`) for profiling. New users get an empty workspace instead of demo data. Viewport culling is explicitly deferred until profiling shows it's needed.

### 34. A thin e2e layer over a manual checklist

A small Playwright suite (`e2e/`, Chromium only) covers the flows that unit tests can't fake: real pointer drags at 200% zoom, IndexedDB across reloads, backup download and restore, and two tabs in one browser context syncing through `BroadcastChannel`. Tests read IndexedDB directly to confirm what was saved, instead of waiting a fixed time for it. Safari and Firefox canvas behavior and PWA install and offline checks stay on the written checklist (`docs/manual-validation.md`), and gesture feel is still checked by hand.

### 35. Icon pipeline from SVG source

App icons are generated from `public/*.svg` with `sharp` (`scripts/generate-icons.mjs`). The Apple touch icon is flattened onto an opaque brand background because iOS rejects transparency.
