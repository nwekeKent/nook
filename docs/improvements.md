# Improvements, Enhancements, and Future Features

This list comes from a review of the current codebase. It's grouped into **fixes and hardening** (problems or risks in what already exists), **enhancements** (making existing features better), and **future features** (new capabilities). Each group is roughly ordered by impact.

## Done

These were implemented after the initial review:

- **Browser-reserved shortcuts:** creation is now `N` / `C` / `L` / `T` with no field or menu focused.
- **Tabs overwriting each other:** saves are per block, and tabs share change notices over `BroadcastChannel` (see `interesting-decisions.md` #20a).
- **Saves rewriting every block:** saves now diff by reference and write only changed and removed blocks. Viewport saves touch only the `viewport` setting.
- **Undo snapshots copying the workspace:** snapshots now share unchanged block records.
- **Stale docs and starter files:** the Storybook starter stories and assets are removed, and `plan.md` / `tech-stack.md` are updated for Hugeicons, theming, and persistence.
- **Persistent storage:** Nook requests `navigator.storage.persist()` after loading, and the options menu shows usage and whether the browser may clear it. (A periodic backup reminder is not implemented.)
- **Shortcuts dialog:** now a Base UI dialog with focus trap, `Escape`, focus return, and the full shortcut list, including resizing and zoom to fit.
- **Restore confirmation:** a styled alert dialog shows the backup's date and card count before replacing anything.
- **Restore errors:** shown as dismissible toasts that clear on their own.
- **Zoom to fit:** a zoom-controls button and `Shift + 1`, plus an "out of view" hint with **Show all**.
- **Language list:** defined once in `src/lib/languages.ts`. `shiki-setup.ts` is typed against it, so they can't drift apart.
- **Selection markers:** use the `bg-card` token instead of white.
- **Delete focus:** moves to the nearest on-screen card.
- **Smart paste:** language rules are ordered by specificity with tests for each language. Single words and sentences no longer become links (the new e2e suite caught Chromium accepting spaces in hostnames).
- **End-to-end tests:** `pnpm test:e2e` runs 7 Playwright tests in Chromium.

The original write-ups are kept below for context.

---

## 1. Fixes and Hardening

### ✅ Shortcuts that collide with the browser

`Mod + Shift + N / T / C` are reserved by browsers. In Chrome, `Cmd/Ctrl+Shift+N` opens an incognito window and `Cmd/Ctrl+Shift+T` reopens a closed tab, and `preventDefault` usually can't stop either. `Cmd/Ctrl+Shift+C` opens the DevTools element picker. Users will often trigger the browser instead of Nook.
**Suggestion:** move creation to single-key shortcuts that only fire when no field is focused (`N`, `C`, `L`, `T`, as in Figma or tldraw), or to `Alt+N`. Then update the shortcut panel, the README, and the empty-state hint.

### ✅ Two open tabs can overwrite each other

Every save replaces the *whole* workspace. With Nook open in two tabs (or a tab and the installed PWA), the last tab to save silently erases the other tab's changes.
**Suggestion:** use a `BroadcastChannel` or Dexie `liveQuery` to sync changes between tabs. At minimum, use the Web Locks API or a "Nook is open in another tab" banner so only one tab can write.

### ✅ Saving rewrites every block

`replaceWorkspace` clears and re-adds every block on each save, including viewport-only saves after a wheel pan. At 500 blocks, that's a lot of IndexedDB traffic for one moved card.
**Suggestion:** track dirty block IDs and deleted IDs in the store, then `bulkPut`/`bulkDelete` only those. Save viewport changes to `settings` alone.

### ✅ Undo snapshots copy the whole workspace

Each history entry `structuredClone`s the full `blocks` map (50 entries × N blocks), so memory and time grow with workspace size.
**Suggestion:** store per-command patches (before/after for the affected IDs only), or use structural sharing (Immer patches). `docs/performance.md` already flags this cost.

### ✅ Ask the browser to keep the data

IndexedDB can be evicted under storage pressure.
**Suggestion:** call `navigator.storage.persist()` after the first save, and show storage usage (`navigator.storage.estimate()`) in Workspace options. Consider a gentle "you haven't exported a backup in 30 days" reminder.

### ✅ Keyboard shortcuts panel isn't a real dialog

It's a plain `<aside>`: no focus trap, `Escape` doesn't close it, focus doesn't return to the trigger, and it doesn't list the resize-handle shortcuts.
**Suggestion:** use the Base UI `Dialog` or `Popover` and complete the shortcut list.

### ✅ `window.confirm` for restore

The native dialog breaks the visual style and is suppressed in some installed-PWA contexts.
**Suggestion:** build a styled confirmation dialog that shows the backup's date and block count before replacing the workspace.

### ✅ Restore error never clears

`restoreError` stays on screen until the next restore attempt.
**Suggestion:** add a dismiss button or auto-hide, or show the error as a toast.

### ✅ "Reset view" can lose your cards

Reset always returns to the origin. If all your cards are elsewhere, you see an empty canvas, and the empty state *only* appears when there are zero blocks.
**Suggestion:** add **Zoom to fit** to frame all cards (or the selected card), and show an "N cards off-screen, bring into view" hint when none are visible.

### ✅ Language list defined twice

`LANGUAGES` lives in both `code-block-body.tsx` and `shiki-setup.ts`.
**Suggestion:** export one list (with display labels) from `shiki-setup`, or from a small `languages.ts` that both can import without pulling in Shiki eagerly.

### ✅ Leftover starter files

`src/stories/Button|Header|Page.*`, their CSS, `Configure.mdx`, and the AVIF test asset are Storybook starter content. `docs/plan.md` and `docs/tech-stack.md` still mention Phosphor Icons and "light-only", but the app now uses Hugeicons and has dark mode.
**Suggestion:** delete the starter content and update those docs.

### ✅ Hard-coded selection marker color

The selection corner markers use `bg-white`, which looks harsh in dark mode.
**Suggestion:** use a semantic token such as `bg-card`.

### ✅ Delete focus order follows insertion order

After a delete, focus goes to the next card in `Object.keys` order, which might be anywhere on the canvas.
**Suggestion:** focus the *nearest* card by distance, and only if it's visible in the viewport.

### ✅ Smart paste mislabels code languages

`inferLanguage` falls back to `typescript` and uses fairly loose regexes, so a JS snippet containing `import x from` is labeled Python.
**Suggestion:** order the checks from most to least specific, consider a scoring approach, and add more test cases.

### ✅ Automated end-to-end coverage

Every gesture, offline, and PWA check is manual today.
**Suggestion:** add a small Playwright suite for the highest-value paths: create → edit → reload → restore; drag and resize at 25% and 200%; paste classification; backup round-trip. Storybook's Vitest browser project and Playwright are already installed.

---

## 2. Enhancements to Existing Features

### Canvas and navigation

- **Viewport culling** with a margin, once profiling of the 250- and 500-block fixtures justifies it.
- **Minimap** in a corner that shows card positions and the current viewport, with click-to-jump.
- **Double-click empty canvas** to create a note at that point. Pass `screenPoint` to `createBlock`, which already supports it.
- **Paste at the cursor:** place pasted blocks at the last pointer position instead of the viewport center.
- **Snap to grid** with an optional toggle, plus alignment guides while dragging.
- **Pan with space+drag or middle-mouse drag**, which designers expect from tools like Figma.
- **Zoom presets** on click of the percentage (50 / 100 / 200 / Fit). Zoom to fit itself is done.
- **Touch support:** two-finger pinch and pan through Pointer Events. The foundation already uses pointer events, so this is mostly gesture recognition.

### Cards

- **Duplicate** (`Mod+D`) in the card menu.
- **Bring forward / send backward** in the card menu.
- **Card colors or labels** on top of the type accent, for visual grouping.
- **Lock** a card so it can't be dragged or resized.
- **Collapse** a card to just its header.
- **Shrink to fit** content, since auto-grow currently only grows.
- **"Edited 2h ago"** display. `createdAt`/`updatedAt` are already stored.

### Note

- Richer Markdown toolbar: links, inline code, numbered list, checklist, quote, and keyboard shortcuts (`Mod+B` / `Mod+I`).
- Toggle list prefixes off when the line already has one. `applyFormat` currently always adds.
- Optionally render GFM task-list checkboxes as clickable.

### Code

- More languages, loaded lazily per language instead of all 9 up front.
- A light Shiki theme that follows the app theme, or a user choice.
- Tab/Shift-Tab indentation and auto-indent in the textarea.
- Line numbers and a filename field.
- Word-wrap toggle.

### Link

- **Metadata fetch** through an optional, user-configured proxy or a self-hostable serverless function, to fill in title, description, and an Open Graph image.
- A setting to turn off favicon requests, for privacy-conscious users.
- Better favicons (`<link rel="icon">` discovery through the proxy, or a fallback service the user opts into).
- Copy-link button and an "open" button available while editing.

### Task

- Drag to reorder items.
- A progress indicator in the header (e.g. "3/5").
- "Clear completed" and "hide completed" options.
- `Backspace` on an empty item to delete it, and `Enter` inside an item to insert one below.
- Due dates or priority, kept lightweight.

### Undo and history

- Show what will be undone in the tooltip (for example "Undo move Note").
- Optionally persist history across reloads, with a size limit.
- Include viewport jumps in history, so undo after "zoom to fit" goes back to where you were.

### Backup

- **Merge restore** as an alternative to replace, with ID-conflict handling.
- **Export to Markdown** (a folder or zip of notes, code blocks fenced, links as a list).
- **Export the canvas as PNG/SVG.**
- Scheduled auto-backup to a user-chosen folder through the File System Access API, in Chromium browsers.

---

## 3. Future Features

### Organization

- **Multiple workspaces / boards** with a switcher. The schema would need a `workspaceId` on blocks and on the viewport setting.
- **Multi-select and marquee selection**: move, delete, align, or distribute several cards at once. The `selectedIds` Set is already in place.
- **Groups / frames**: named regions that move their contents together.
- **Tags** and filtering.

### Discovery

- **Search** (`Mod+K`) across titles and content, with fly-to-result.
- **Command palette** for every action: create, export, theme, zoom.

### Connections (planned v1.1)

- Arrows between cards drawn in an SVG layer in world coordinates, kept attached during drag and resize, with optional labels. A separate Dexie table, as `docs/plan.md` describes.

### New block types

- **Image** (paste or drop, stored as Blob in IndexedDB).
- **File / PDF** attachments.
- **Embed** (YouTube, Figma, CodePen via iframe allow-list).
- **Table / data** block.
- **Sticky** (minimal colored square with no header).
- **Drawing / sketch** block.
- **Drag and drop from the OS**: files, images, and URLs dragged onto the canvas create the right block. This reuses the smart-paste classifier.

### Sync and sharing

- **Optional cloud sync** behind the existing store and repository boundary: CRDT-based (Yjs or Automerge) or a simple per-block last-write-wins with `updatedAt`.
- **Read-only share links** (export to a static snapshot).
- **Real-time collaboration** with cursors and presence, if sync is built on a CRDT.
- **End-to-end encryption** for synced data, in keeping with the local-first approach.

### Intelligence

- Summarize a note or a group of cards.
- Auto-title new cards from their content.
- "Explain this code" on code blocks.
- Semantic search across the workspace.

These would be opt-in, with a clear disclosure, so the default stays fully offline.

### Platform

- **Mobile-friendly layout** with touch gestures, a bottom-sheet editor, and a larger tap area for the drag handle.
- **Share target** (Web Share Target API) so links and text shared from other apps land in Nook.
- **Desktop wrapper** (Tauri) for file-system backups and a global quick-capture hotkey.
- **Browser extension** to clip the current page as a Link card.
