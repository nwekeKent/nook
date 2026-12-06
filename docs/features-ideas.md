# Feature Ideas

Ideas for new Nook functionality. None of these exist yet. Items already described in `improvements.md` link back to it instead of repeating it.

## Toolbar candidates

The toolbar has the Select and Hand tools and one button per block type. The Hand tool, the Sticky block, and snapping with alignment guides are built.

### Search and jump to card (`Mod+K`)

Find a card by title or content and pan to it. It gets more useful as the canvas grows. See "Search" in `improvements.md`.

### Duplicate and arrange tools

Actions on the selected card, shown in the toolbar or the card menu:

- Duplicate (`Mod+D`)
- Bring to front / send to back
- Tidy selected cards into a grid

The card menu currently has only Edit and Delete.

### Card colors and tags

Let users color-code or tag cards on top of the type accent, with a filter that dims everything else. This adds a field to the data model and needs a backup schema version bump.

### Multi-select and folders

Select several cards at once and group them into a folder.

- **Multi-select:** shift-click to add cards to the selection, and drag a marquee over empty canvas to select everything inside it. Selection state is already a set (`selectedIds` in the workspace store), but the UI only selects one card at a time.
- **Bulk actions:** move, delete, duplicate and recolor the whole selection in one step, as a single undo entry.
- **Folders:** a "Move to folder" action on the selection creates a folder, or adds the cards to an existing one. Open questions to settle first:
  - Is a folder a card on the canvas that collapses its contents, or a separate list outside the canvas?
  - Can a card belong to more than one folder, or is it one folder per card?
  - What happens to a folder's cards when the folder is deleted?
- **Data model:** this needs a folder record or a `folderId` on blocks, plus a backup schema version bump so older backups still restore.

## Canvas

- **Snapping toggle:** a setting to turn snapping off for good, beyond holding `Alt`.
- **Snap while resizing:** resize handles don't snap yet.

## Notes on scope

- Duplicate and search are the smallest to build and the most useful, so they are good first picks.
- Anything that changes stored block data (colors, tags) must update the versioned backup format in `src/db/schema.ts` and keep restoring older backups working.
