# Feature Ideas

Ideas for new Nook functionality. None of these exist yet. Items already described in `improvements.md` link back to it instead of repeating it.

## Toolbar candidates

The toolbar has the Select and Hand tools and one button per block type. The Hand tool, the Sticky block, snapping with alignment guides, search (`Mod+K`), duplicate / bring to front / send to back, card colours and tags, multi-select with bulk actions, and folders are built.

### Folder follow-ups

Folders are cards on the canvas, one folder per card, and deleting one asks whether to keep its cards. Still open:

- **Move a single card to a folder** from its own menu, and drag a card onto a folder card to drop it in.
- **Reorder cards** inside an open folder.

## Canvas

- **Snapping toggle:** a setting to turn snapping off for good, beyond holding `Alt`.
- **Snap while resizing:** resize handles don't snap yet.

## Notes on scope

- **Tag follow-ups:** filtering by more than one tag, renaming a tag across every card, and showing the tag bar on narrow screens.
- **Search follow-ups:** fuzzy matching, and searching inside link previews once page titles are fetched.
- Anything that changes stored block data (colors, tags) must update the versioned backup format in `src/db/schema.ts` and keep restoring older backups working.
