# Nook Product Overview

Nook is a local-first, infinite 2D workspace. Users place notes, code snippets, links, and checklists as cards on an unbounded canvas and arrange them spatially. Everything runs in the browser. There is no account, backend, sync, or analytics, and the app works offline once installed.

This document describes what a user can do with the app in its current state (branch `feat/visual-polish`, commit `56f7636`).

---

## 1. Opening the App

- **First run:** a fresh browser profile opens to an empty workspace with a "Your nook is clear" invitation. It shows every block type, a **Create a note** button, and the `N` shortcut hint. No demo content is added.
- **Returning:** a short "Opening your workspace..." state appears while data loads from IndexedDB. The app then restores every card, card position, size, stacking order, and the exact pan/zoom viewport from the last session.
- **Install as an app (PWA):** Nook can be installed from the browser as a standalone app with its own icon. After one successful online load, it reopens fully offline.
- **Updates:** when a new version is deployed, a "A new version of Nook is ready" prompt appears with **Update** and **Later**. The app never reloads on its own in the middle of work.

## 2. Navigating the Canvas

| Action | How |
| --- | --- |
| Pan | Drag empty canvas space, use the scroll wheel, or scroll with two fingers on a trackpad |
| Hand tool | Pick **Hand** in the toolbar (`H`), or hold `Space`, then drag anywhere to pan, over cards too. Cards can't be moved or edited with the hand, and the selection is kept. **Select** (`V`) switches back |
| Pan with momentum | Flick-drag the canvas and it glides to a stop. Clicks and drags that pause before release don't glide (disabled with reduced motion) |
| Zoom toward cursor | `Ctrl/Cmd + scroll` or trackpad pinch. The point under the cursor stays fixed |
| Zoom in / out | `+` / `−` buttons in the bottom-right zoom controls (10% steps, animated) |
| See zoom level | Live percentage between the zoom buttons |
| Zoom to fit | **Zoom to fit** button or `Shift + 1` frames every card (never zooming past 100%) |
| Pan with keyboard | Focus the canvas, then use arrow keys (40px). `Shift` + arrows pans 120px |
| Search and jump | `Mod + K` or the search button in the header. Type to match card titles and content (near misses like "lanch" still find "launch", listed after exact matches), `↑` / `↓` to move, `Tab` to filter by type, `Enter` to jump. The canvas centres the card (zooming to 100% if you were zoomed far out), selects it, and rings it for a moment. Each result says where the card is, e.g. "2 screens right" |

- Zoom range is **25% to 200%**.
- A dot grid scales and moves with the canvas, so cards and grid stay aligned at every zoom level.
- Scrolling over a card whose content can scroll moves the card's content first. Once that content hits its top or bottom, the canvas pans instead.
- If you have cards but none are in view, a "N cards are out of view" hint appears with a **Show all** button that zooms to fit.
- A hint pill on large screens reads "Scroll to pan · Ctrl/Cmd + scroll to zoom".

## 3. Creating Blocks

There are five block types: **Note**, **Code**, **Link**, **Task**, and **Sticky**.

Ways to create one:

1. **Toolbar quick buttons:** one button per block type in the floating toolbar, below the **Select** and **Hand** tools. The toolbar is vertical on the left on large screens and horizontal at the bottom on smaller ones.
2. **Add menu:** the `+` button opens a menu that lists each block type with an icon and a short description.
3. **Keyboard shortcuts:** press `N`, `C`, `L`, `T`, or `S` for Note, Code, Link, Task, or Sticky. These only work when no text field or menu has focus, so typing is never interrupted.
4. **Empty state button:** **Create a note**.
5. **Smart paste:** paste anywhere on the canvas, outside a text field:
   - A URL creates a **Link** block. It must start with `http(s)://` or have a dotted domain like `example.com`, so a single pasted word stays a note.
   - Multi-line text that looks like code creates a **Code** block, with a guessed language (for example HTML, Bash, Go, SQL, Python, Rust, TypeScript, CSS, JavaScript, or JSON).
   - Anything else creates a **Note** block that contains the pasted text.
   - Pasting inside an input or editor works normally and is never intercepted.

New blocks appear at the center of the current view. If that spot is taken, they shift diagonally until they find free space. A new block is selected and placed on top. Toolbar and shortcut creation puts the cursor in the title field so you can name the block right away. Smart paste and new stickies open the body for editing instead.

## 4. Working With Any Block (Shared Card Features)

Every block type shares the same card shell:

- **Title:** click the title in the card header to rename it. `Enter` saves the title and moves into editing the body. `Escape` cancels. Clicking away saves. An empty title falls back to the type label, for example "Note".
- **Select:** click a card to select it. A brand-colored ring and corner markers appear. Clicking empty canvas clears the selection.
- **Select several:** `Shift`-click cards to add or remove them, `Shift`-drag on empty canvas to draw a box that adds every card it touches, or press `Mod + A` to select every card. A plain drag on empty canvas still pans. Selected cards get a ring, and a dashed outline frames the group.
- **Group actions:** with two or more cards selected, a bar at the bottom of the canvas shows the count and **Duplicate**, **Colour**, **Tidy** and **Delete**. Dragging any selected card by its header moves the whole group, and `Alt + arrow`, `Mod + D`, `Mod + ]` / `Mod + [` and `Delete` act on the whole group. **Tidy** lays the cards out in a grid in reading order, starting from the group's top-left corner. Each group action is one undo step, and undoing a group delete brings the cards back selected. Group colour skips stickies.
- **Folders:** **Move to folder** in the selection bar lists the existing folders with their card counts, and **New folder** opens a name field with **Create folder**. A new folder card appears where the cards were and the cards leave the canvas. The folder card looks like a small stack, shows a count badge in its header, and shows its cards as chips in their own colours. A single card can also go in from **More actions → Move to folder**, which lists the folders and offers **New folder** (its name is ready to type), or by dragging it onto a folder card: the folder rings while the card is over it, and letting go drops the card (or the whole selection) in. Double-click the folder or press its open button to see its cards in a grid. Drag a card within the grid to reorder it, or focus it and press `Alt + arrow`. Drag a card out of the panel to drop it on the canvas where you let go, or use its take-out button to put it beside the folder. **Ungroup** puts every card back where the folder is. Deleting a folder that holds cards asks whether to keep them (they go back on the canvas) or delete them too. Each of these is one undo step. Folders can be moved, resized, coloured, tagged and duplicated (with their cards) like any card, and search finds cards inside folders and opens the folder.
- **Move:** press and hold a card's header (the hand cursor shows there), then drag. The card lifts with a larger shadow once the hold registers, comes to the front, and lands where you release it. A quick click on the header just selects the card, even if the cursor is moving.
- **Snapping:** while dragging, a card lines its edges and centre up with other cards within 6 screen pixels, and pink guides show what it lines up with. Otherwise its top-left corner snaps to the 24px dot grid. Resizing snaps the moving edges the same way. Hold `Alt` to drag or resize freely, or turn **Snap to cards and grid** off in **Workspace options** (the choice is remembered on this device).
- **Move with keyboard:** with a card selected, `Alt + arrow` moves it 1 unit and `Alt + Shift + arrow` moves it 10 units. A screen reader announces the new position.
- **Resize:** a selected card has invisible resize handles on all 4 edges and 4 corners. Press and hold a handle briefly, then drag. Each type has a minimum size, so content stays usable.
- **Resize with keyboard:** tab to a resize handle and use the arrow keys (1 unit), or `Shift` + arrows (10 units).
- **Auto-grow:** cards grow taller while you type, up to 560px. After that their content scrolls.
- **Card actions:** **Edit** and **Delete** buttons in the header, and a **More actions** (`⋯`) menu with **Duplicate**, **Bring to front**, **Send to back**, **Move to folder** (not on folders), **Colour** and **Edit tags**. Stickies show the same buttons and menu in the bar above them while selected.
- **Duplicate:** `Mod + D` or the menu copies the selected card one grid step down and right, on top of everything, and selects the copy. Duplicating again fans copies out instead of stacking them. One undo removes the copy.
- **Delete:** use the card menu, or press `Delete` / `Backspace` with a card selected while no text field is focused. Deletion happens immediately and shows a toast with an **Undo** button. Focus then moves to the nearest card that is on screen, or back to the canvas.
- **Stacking:** dragging or editing a card brings it to the front. `Mod + ]` / `Mod + [` or the menu bring the selected card to the front or send it to the back.
- **Colour:** pick rose, orange, green, blue or purple in the card menu to repaint a card in that pastel, or the crossed-out swatch for the type's own tint. The menu stays open so colours can be compared. Code cards keep their dark body; only the header and border take the colour. Stickies use their own five paper colours instead.
- **Tags:** **Edit tags** in the card menu opens an input along the bottom of the card. `Enter` or `,` adds a tag, `Backspace` in the empty input removes the last one, and `Escape` or clicking away finishes. Tags are lowercased, lose any leading `#`, and turn spaces into dashes (`#Launch Day` becomes `launch-day`). A card holds up to 8. Search also matches tags.
- **Tag filter:** once any card has a tag, a bar at the top of the canvas lists every tag, most used first. Picking tags, or clicking a tag on a card, adds them to the filter and dims every card without them. With two or more picked, **Any** / **All** chooses whether a card needs one of them or every one. Nothing is hidden or moved. Picking a tag again takes it off, and **Clear** turns the filter off. Right-click a tag (or focus it and press `F2`) to rename it on every card: the new name is normalised like any tag, merges with that name on cards that already have it, and is one undo step. The bar is hidden on narrow screens.
- **Type identity:** each type has its own accent color and icon in the header (Note amber, Code blue, Link teal, Task brand green).
- **Animations:** cards fade and scale in when created and out when deleted. Motion respects the OS reduced-motion setting.

## 5. Block Types

### Note

- Free-form text written in **Markdown**: GitHub-flavored, with line breaks preserved.
- Shows rendered Markdown when you're not editing it. Click the note or the pencil button to edit.
- An editing toolbar has **Bold**, **Italic**, **Heading**, and **Bullet list** buttons that insert Markdown syntax.
- Links inside rendered notes can be clicked without entering edit mode.
- Rendered HTML is sanitized, so pasted scripts can't run.

### Code

- A language selector that starts on **Auto**, which detects the language from the code and shows it (for example `Auto · python`), or lock it to one of: TypeScript, JavaScript, TSX, JSX, Python, Go, Rust, Java, C, C++, Ruby, PHP, SQL, CSS, HTML, Bash, JSON, YAML, and Markdown.
- **Syntax highlighting as you type** (GitHub Dark theme), in the editor and when you're not editing.
- A **Copy** button copies the code to the clipboard, with a checkmark and screen-reader confirmation.
- The code surface is always dark, in both light and dark app themes.

### Link

- **URL** and optional **page title** fields. `Enter` saves.
- URLs without a scheme get `https://` added automatically. Only `http` and `https` URLs are accepted, and invalid or unsafe URLs show an inline error.
- The read view shows the site's favicon (with a globe icon as fallback), the title or hostname, and the hostname. Clicking the card opens the link in a new tab.
- The page title is stored separately from the card title.

### Task

- A checklist. Type in "Add a task…" and press `Enter` to add an item.
- Click the checkbox to toggle done. Completed items are shown with a strikethrough.
- Item text can be edited inline.
- Hovering an item reveals a remove (×) button.

### Sticky

- A square of coloured paper with no header or title, for quick scraps.
- The whole sticky is the drag handle. Double-click it, or use the pencil button, to write. New stickies open ready to type.
- While selected, a small bar above it offers five colours (yellow, pink, green, blue, purple), **Edit**, and **Delete**.
- Stickies keep the same paper colours in light and dark themes.

## 6. Undo, Redo, and Recovery

- **Undo / Redo:** header buttons or `Mod + Z` / `Mod + Shift + Z`. Inside a text field, these keys keep their native text-undo behavior.
- Covers creating, deleting, moving, resizing, renaming, content edits, and stacking changes.
- Rapid edits to the same thing, such as a burst of typing or several keyboard moves in a row, are grouped into one undo step.
- Up to 50 steps per session. History resets when the page reloads.
- After an undo or redo, Nook selects and focuses the affected card.

## 7. Saving and Data

- **Automatic local saving** to IndexedDB. There is no save button.
- The header shows a **save status** indicator: "Saving...", "Saved locally", or "Save error". Hovering it shows the error details.
- Pending edits are flushed when the tab is hidden or closed, so typing right before switching away isn't lost.
- **Multiple tabs:** with Nook open in several tabs, or in a tab and the installed app, changes made in one show up in the others. Tabs no longer erase each other's work. If two tabs edit the *same* card, the last save wins. Each tab keeps its own pan and zoom.
- **Export backup:** **Workspace options → Export backup** downloads `nook-backup-YYYY-MM-DD.json` with all blocks and the viewport.
- **Restore backup:** **Workspace options → Restore backup** picks a `.json` file and validates it (format, version, every field, duplicate IDs, 10 MB limit). Backups are version 3 since folders were added; versions 1 and 2 still restore. A card pointing at a folder the backup doesn't have goes back on the canvas. A confirmation dialog then shows the backup's date and card count. Confirming *replaces* the current workspace. An invalid file shows a dismissible error toast and leaves the workspace untouched.
- **Storage:** Nook asks the browser to keep its data persistent so it isn't evicted under storage pressure. The options menu shows how much is stored on this device, and warns when the browser may still clear it.

## 8. Appearance

- **Theme:** **Workspace options → Theme** offers System (default), Light, or Dark. The choice is remembered, and the page never flashes the wrong theme on load.
- In System mode, Nook follows OS theme changes live.
- The browser/OS title bar color (`theme-color`) changes to match the theme.
- The Nook wordmark appears in the header.

## 9. Help and Accessibility

- **Keyboard shortcuts:** **Workspace options → Keyboard shortcuts** opens a dialog that traps focus, closes with `Escape`, and returns focus to the options button.
- `Escape` exits editing, clears the selection, and returns focus to the canvas.
- Visible focus rings appear on all interactive elements, and every control has a label.
- A screen reader live region announces moves, deletes, undo/redo, and canvas panning.
- Supports reduced motion (no momentum, instant zoom) and reduced transparency (solid floating surfaces).

## 10. Keyboard Shortcut Reference

| Shortcut | Action |
| --- | --- |
| `Mod + K` | Search cards and jump to one |
| `Mod + Z` / `Mod + Shift + Z` | Undo / Redo |
| `N` / `C` / `L` / `T` / `S` (no field focused) | New Note / Code / Link / Task / Sticky |
| `V` / `H` | Select tool / Hand tool |
| Hold `Space` | Pan with the hand while held |
| `Alt` while dragging or resizing a card | Drag or resize without snapping |
| `Shift + click` / `Shift + drag` | Add or remove a card / box-select on empty canvas |
| `Mod + A` | Select every card |
| `Mod + D` | Duplicate selected cards |
| `Mod + ]` / `Mod + [` | Bring selected cards to front / send them to back |
| `Delete` / `Backspace` | Delete selected cards (outside editors) |
| `Escape` | Exit editing, clear selection |
| `Shift + 1` | Zoom to fit all cards |
| `Alt + Arrow` (`+ Shift`) | Move selected cards by 1 (10) units |
| `Alt + Arrow` on a card in an open folder | Move it one place in the folder |
| `F2` on a tag in the tag bar | Rename the tag on every card |
| Arrow (`+ Shift`) on focused canvas | Pan by 40 (120) px |
| Arrow (`+ Shift`) on a resize handle | Resize by 1 (10) units |
| `Enter` in a card title | Save the title and start editing the body |
| `Enter` in a link field / task input | Save the link / add the task |

## 11. Current Limitations (What You *Can't* Do Yet)

- Only one workspace. There are no multiple boards.
- Folders don't nest, and a card can be in only one folder. There's no align or distribute for a selection beyond **Tidy**.
- No minimap. Fuzzy search forgives one typo in words of four to seven letters and two in longer ones, but doesn't match synonyms or meaning.
- No connections or arrows between cards.
- No images, files, or other block types beyond the five above.
- No sync across devices or browsers, no sharing, and no collaboration.
- Link previews are limited to favicon and hostname. Page titles must be entered by hand.
- Desktop-first. Touch and phone editing aren't optimized.
- Undo history doesn't survive a reload, and is cleared in a tab when another tab changes the workspace.
