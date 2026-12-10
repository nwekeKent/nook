# Feature Ideas

Ideas for new Nook functionality. None of these exist yet. Items already described in `improvements.md` link back to it instead of repeating it.

## Toolbar candidates

The toolbar has the Select and Hand tools and one button per block type. The Hand tool, the Sticky block, snapping with alignment guides, search (`Mod+K`), duplicate / bring to front / send to back, card colours and tags (with a multi-tag filter and rename), multi-select with bulk actions, folders (with drop-in, a card-menu submenu and reordering), a snapping toggle, snapping while resizing, and fuzzy search are built.

## Multiple boards

Several named boards, each with its own cards and pan/zoom. A switcher sits in the header and cards can move between boards. This removes the "Only one workspace" limitation.

- **Approach:** the store keeps only the active board's cards in `blocks`, so canvas, folders, search, history and snapping stay as they are. Switching boards flushes pending saves, loads that board's cards from IndexedDB, swaps in its viewport, and resets history and selection.
- **Data:** every block gets a `boardId`. Dexie version 4 adds a `boards` table (`id`, `name`, `createdAt`, `updatedAt`, `viewport`) and indexes blocks by `boardId`. The upgrade puts existing cards and the stored viewport into a board called "My board". `activeBoardId` is kept in settings, and each board stores its own viewport.
- **Switcher:** a header dropdown next to the wordmark. It lists boards with their card counts, has Rename and Delete on each row, and a New board row that uses the same inline name field as `move-to-folder.tsx`. Deleting a board asks first and says how many cards go with it. The last board can't be deleted.
- **Move to board:** in the selection bar and the card menu (hidden when there's only one board). A folder moves with its cards. The cards keep their layout and land around the centre of the target board's view.
- **Shortcut:** `Mod + Alt + ↑ / ↓` goes to the previous or next board. The browser tab title shows the board name.
- **Backups:** version 4 exports every board. Versions 1 to 3 restore as a single board.
- **Multiple tabs:** a `boards` broadcast message updates the board list in other tabs. Changes to cards on other boards are ignored. If another tab deletes the board you're on, you move to the newest remaining one.
- **Open decisions:** moving cards to another board resets undo history, since an undo step can't span boards, and shows a toast with a **Go to board** button. Search covers only the current board to start with.

## Notes on scope

- **Tag follow-ups:** showing the tag bar on narrow screens.
- **Search follow-ups:** searching inside link previews once page titles are fetched.
- Anything that changes stored block data (colors, tags) must update the versioned backup format in `src/db/schema.ts` and keep restoring older backups working.
