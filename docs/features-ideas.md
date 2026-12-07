# Feature Ideas

Ideas for new Nook functionality. None of these exist yet. Items already described in `improvements.md` link back to it instead of repeating it.

## Toolbar candidates

The toolbar has the Select and Hand tools and one button per block type. The Hand tool, the Sticky block, snapping with alignment guides, search (`Mod+K`), duplicate / bring to front / send to back, and card colours and tags are built.

### Multi-select and folders

Select several cards at once and group them into a folder.

- **Multi-select:** shift-click to add cards to the selection, and drag a marquee over empty canvas to select everything inside it. Selection state is already a set (`selectedIds` in the workspace store), but the UI only selects one card at a time.
- **Bulk actions:** move, delete, duplicate, recolor and tidy into a grid the whole selection in one step, as a single undo entry.
- **Folders:** a "Move to folder" action on the selection creates a folder, or adds the cards to an existing one. Open questions to settle first:
  - Is a folder a card on the canvas that collapses its contents, or a separate list outside the canvas?
  - Can a card belong to more than one folder, or is it one folder per card?
  - What happens to a folder's cards when the folder is deleted?
- **Data model:** this needs a folder record or a `folderId` on blocks, plus a backup schema version bump so older backups still restore.

## Canvas

- **Snapping toggle:** a setting to turn snapping off for good, beyond holding `Alt`.
- **Snap while resizing:** resize handles don't snap yet.

## Notes on scope

- **Tag follow-ups:** filtering by more than one tag, renaming a tag across every card, and showing the tag bar on narrow screens.
- **Search follow-ups:** fuzzy matching, and searching inside link previews once page titles are fetched.
- Anything that changes stored block data (colors, tags) must update the versioned backup format in `src/db/schema.ts` and keep restoring older backups working.
