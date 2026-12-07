# Feature Ideas

Ideas for new Nook functionality. None of these exist yet. Items already described in `improvements.md` link back to it instead of repeating it.

## Toolbar candidates

The toolbar has the Select and Hand tools and one button per block type. The Hand tool, the Sticky block, snapping with alignment guides, search (`Mod+K`), duplicate / bring to front / send to back, card colours and tags (with a multi-tag filter and rename), multi-select with bulk actions, folders (with drop-in, a card-menu submenu and reordering), a snapping toggle, snapping while resizing, and fuzzy search are built.

## Notes on scope

- **Tag follow-ups:** showing the tag bar on narrow screens.
- **Search follow-ups:** searching inside link previews once page titles are fetched.
- Anything that changes stored block data (colors, tags) must update the versioned backup format in `src/db/schema.ts` and keep restoring older backups working.
