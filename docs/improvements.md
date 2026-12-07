# Improvements, Enhancements, and Future Features

This list comes from a review of the current codebase. It's grouped into **fixes and hardening** (problems or risks in what already exists), **enhancements** (making existing features better), and **future features** (new capabilities). Each group is roughly ordered by impact.

## Done

These were implemented after the initial review:

- **Folder, snapping, tag and search follow-ups:** drop a dragged card onto a folder card, **Move to folder** in each card's menu, and reorder cards in an open folder by dragging or `Alt + arrow`. Snapping can be turned off in **Workspace options**, and resizing now snaps too. The tag bar filters by several tags (any or all) and renames a tag on every card. Search forgives typos.
- **Folders:** **Move to folder** in the selection bar puts cards in a new or existing folder card. Opening it shows the cards in a grid; drag one out, take it out, or ungroup. Deleting a folder asks whether to keep its cards. Backups moved to version 3.
- **Multi-select and bulk actions:** `Shift`-click, `Shift`-drag box selection and `Mod+A`. Group drag, and a bar with duplicate, colour, tidy and delete, each one undo step.
- **Card colours and tags:** five pastel colours, up to 8 tags per card, and a tag filter that dims the rest. Backups moved to version 2 and still restore version 1.
- **Duplicate and restack:** `Mod+D`, `Mod+]` and `Mod+[`, also in a card **More actions** menu.
- **Search** (`Mod+K`): finds cards by title and content, filters by type, and flies to the chosen card.
- **Snap to grid and alignment guides:** dragging snaps to other cards' edges and centres, then to the 24px grid. `Alt` drags freely.
- **Pan with Space+drag:** a Hand tool (`H`) and holding `Space` pan over cards.
- **Sticky block:** a headerless, coloured card with five colours.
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
- **End-to-end tests:** `pnpm test:e2e` runs 9 Playwright tests in Chromium.
- **Interaction bugs found in testing:** cards drifting, moving without a held click, and the canvas coasting. See the next section.

The original write-ups are kept below for context.

---

## Bugs Found in Testing

These came from hands-on use rather than the code review. Each one was reproduced in headless Chromium by sending pointer events with realistic timing, then fixed and covered by a regression test.

### ✅ Quick clicks on a header dragged the card

- **Symptom:** moving the cursor quickly over a card could move it without a deliberate press-and-hold. Clicking back and forth between a note's text and its header made the note drift a few pixels each time.
- **Cause:** a header drag started on the very first `pointermove` after pointerdown, with no hold or dead zone. Whatever distance the cursor covered during a click became a drag. In the repro, a 60ms click during a 40px sweep moved the card 40px.
- **Fix:** card drags and resizes now need a click-and-hold: 150ms with no more than 5px of movement (`HOLD_TO_DRAG_MS` and `HOLD_SLOP_PX` in `src/canvas/hooks/pointer.ts`). Moving away before the hold registers abandons the press, so it stays a click that selects and raises the card. The card lifts when the hold registers. Canvas panning is still immediate.
- **Tests:** `workspace.test.tsx` checks that a quick moving press on a header or resize handle never moves the card. An e2e test reproduces the 40px sweep.

### ✅ Gestures could keep going with no button held

- **Symptom:** after a press whose release was lost, hovering kept moving the card (or panning the canvas) with no button down.
- **Cause:** the drag, resize, and pan move handlers never checked `event.buttons`, and nothing handled `lostpointercapture`. If the pointerup was swallowed (a macOS Ctrl-click context menu, switching windows mid-drag), the gesture never ended. In the repro, moves with `buttons: 0` after a press kept translating the card.
- **Fix:** all three handlers end the gesture on a move with no primary button held (`isPrimaryButtonHeld`), and on `lostpointercapture` (`onHeaderLostPointerCapture`, the resize handles' `onLostPointerCapture`, and the canvas's `onLostPointerCapture`).
- **Tests:** `workspace.test.tsx` covers a stuck card drag and a stuck canvas pan.

### ✅ The canvas coasted after clicks and pauses

- **Symptom:** clicking empty canvas to leave a note could make every card glide to a new spot. Dragging the canvas, stopping, then letting go still flew it off.
- **Cause:** release velocity came from only the last two pointer samples, with no minimum travel and no check of how old those samples were. A click with 3px of wobble over 8ms coasted the scene ~63px. A 60px drag with a 300ms pause before release coasted to ~498px.
- **Fix:** `releaseVelocity` in `src/canvas/geometry.ts` returns zero when total travel is within the 5px slop or the newest sample is more than 80ms old. Otherwise it averages over the last 100ms of samples (kept by time, not count) and clamps as before. Real flicks still glide.
- **Tests:** `geometry.test.ts` covers click wobble, a pause before release, and a clamped flick. An e2e test reproduces the jittery click.

### ✅ The grab cursor showed on empty canvas

- **Symptom:** the open-hand cursor appeared everywhere, suggesting the whole canvas was something to grab.
- **Fix:** the canvas uses the default cursor. Only card headers, the drag area, show `cursor-grab`, which switches to `cursor-grabbing` while dragging.

### ✅ Sentences and single words pasted as links

- **Symptom:** pasting "Remember to call back" on the canvas created a Link card in Chrome.
- **Cause:** Chromium percent-encodes spaces in URL hosts instead of rejecting them, so the sentence parsed as a URL. Unit tests run in Node, which rejects it, so they passed. Separately, in every browser a bare word like `hello` normalizes to the valid URL `https://hello/`.
- **Fix:** `normalizeHttpUrl` rejects hostnames containing whitespace or `%`. Smart paste only makes a link from text with no whitespace and either an explicit `http(s)://` or a dotted host such as `example.com`.
- **Tests:** caught by the e2e paste test; unit tests in `url.test.ts` and `smart-paste.test.ts`.

### Open: focusing an off-screen card shifts the canvas

- **Symptom:** after Tab, undo, or delete moves focus to a card that is completely off-screen, every card stays visually offset until reload.
- **Cause:** the canvas `section` uses `overflow-hidden`, which can still be scrolled from code. Focusing an off-screen element makes the browser scroll it into view: the repro scrolled the section by 1440px. That offset isn't part of the viewport state, so nothing corrects it. Partly visible cards don't trigger it.
- **Proposed fix:** use `overflow-clip` instead of `overflow-hidden` on the canvas section, the workspace wrapper, and the root layout (a clipped box is not a scroll container). Pass `{ preventScroll: true }` to the explicit `focus()` calls in `use-block-actions.ts` and `note-block-body.tsx`.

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

### Content-Security-Policy

`vercel.json` sends basic security headers but no CSP. A strict policy needs:

- A `sha256` hash for the inline theme script in `index.html`, kept in sync whenever that script changes.
- `img-src https:` for favicons on Link cards, which load from arbitrary hosts.
- `script-src 'self'` for everything else.

**Suggestion:** add the CSP with a small build step that computes the inline script hash, or move the theme script into a file served from `/`.

### Run e2e and Storybook tests in CI

CI runs only the fast checks. The Playwright suite (`pnpm test:e2e`) and Storybook accessibility tests (`pnpm test:all`) run locally.

**Suggestion:** add a second CI job that installs Playwright's Chromium with caching and runs both, either on every PR or only for changes under `src/canvas`, `src/stores`, and `src/db`.

---

## 2. Enhancements to Existing Features

### Canvas and navigation

- **Viewport culling** with a margin, once profiling of the 250- and 500-block fixtures justifies it.
- **Minimap** in a corner that shows card positions and the current viewport, with click-to-jump.
- **Double-click empty canvas** to create a note at that point. Pass `screenPoint` to `createBlock`, which already supports it.
- **Paste at the cursor:** place pasted blocks at the last pointer position instead of the viewport center.
- **Middle-mouse drag to pan.** Space+drag and the Hand tool are done.
- **Touch support:** two-finger pinch and pan through Pointer Events. The foundation already uses pointer events, so this is mostly gesture recognition.

### Cards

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

- ✅ More languages, loaded lazily per language (done: ten more load on first use).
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
- **Align and distribute** a selection (multi-select, group move/delete and tidy are built).
- **Groups / frames**: named regions that move their contents together.

### Discovery

- **Command palette** for every action: create, export, theme, zoom.

### Connections (planned v1.1)

- Arrows between cards drawn in an SVG layer in world coordinates, kept attached during drag and resize, with optional labels. A separate Dexie table, as `docs/plan.md` describes.

### New block types

- **Image** (paste or drop, stored as Blob in IndexedDB).
- **File / PDF** attachments.
- **Embed** (YouTube, Figma, CodePen via iframe allow-list).
- **Table / data** block.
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
