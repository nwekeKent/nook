# Manual Validation and Release Checklist

Nook targets current desktop Chrome, Safari, and Firefox. Unit/component tests, a Chromium Playwright suite (`pnpm test:e2e`), and static builds provide the automated baseline. Safari and Firefox interaction and PWA acceptance remain manual.

## Test Setup

1. Run `pnpm build` and `pnpm preview` for release validation.
2. Use a fresh browser profile or clear Nook's IndexedDB and service-worker data before testing first-run behavior.
3. Repeat the browser checklist in current Chrome, Safari, and Firefox with a mouse. Use a trackpad in at least one browser.
4. Test these viewport sizes: 768x600, 1024x768, 1280x800, and 1440x900.

## Workspace Checklist

- A fresh profile opens an empty workspace with the creation invitation, toolbar, header, and zoom controls visible.
- Create Note, Code, Link, and Task blocks from both the direct tools and the Add menu.
- Name each block, edit its content, click away, reload, and confirm content and titles return.
- Paste a URL, likely code, and plain text on the canvas; confirm Link, Code, and Note blocks are created respectively.
- Confirm paste remains native inside every input and textarea.
- Drag cards from their headers and resize from each edge and corner at 25%, 100%, and 200% zoom.
- Confirm cards do not resize below their minimum dimensions and card content remains scrollable.
- Pan with a mouse wheel and trackpad. Zoom with `Ctrl/Cmd + wheel` or pinch and confirm the point under the cursor remains stable.
- Use zoom in, zoom out, and reset controls; confirm the grid remains aligned with the cards.
- Delete from the keyboard and card menu, then undo and redo. Confirm focus returns to a useful card or the canvas.
- Confirm the horizontal toolbar does not overlap zoom controls below the `lg` breakpoint.
- Open workspace options, shortcut help, dropdowns, the update prompt, and a deletion toast; confirm controls remain reachable at each target viewport.

## Keyboard and Accessibility

- Tab through the header, creation tools, card controls, editors, resize handles, and zoom controls. Focus must always be visible.
- With a card selected, use `Alt + Arrow` to move one world unit and `Alt + Shift + Arrow` to move ten.
- Focus the canvas and use Arrow keys to pan; use Shift for the larger step.
- Focus a resize handle and use Arrow keys to resize; use Shift for the larger step.
- Confirm arrow keys, Delete, Backspace, undo, and paste retain native behavior inside editors.
- Press Escape while editing and confirm focus returns to the canvas.
- With a screen reader or accessibility inspector, confirm movement, deletion, undo, redo, and canvas panning produce polite announcements.
- Enable reduced motion and confirm zoom/reset settle immediately and drag/pan do not add momentum.

## Persistence and Recovery

- Create and edit blocks, move the viewport, reload, and confirm exact restoration.
- Begin typing, switch tabs or hide the window before the debounce completes, return, and reload; confirm the final draft was flushed.
- Export a JSON backup, delete or change data, restore the backup, and confirm the workspace is replaced only after confirmation.
- Try a malformed JSON file and an incompatible or duplicate-ID backup; confirm the active workspace remains unchanged and an error is shown.
- Clear browser storage and confirm the UI explains the now-empty local workspace rather than implying cloud recovery.

## PWA Checklist

Perform these checks on a Vercel preview URL (each pull request gets one) or a localhost production preview.

1. Load the app online and confirm the manifest name, icon, and install action are available.
2. Install and launch the standalone app; confirm workspace data matches the browser profile.
3. After one successful online load, close the app, disable the network, and reopen it.
4. Confirm the app shell and IndexedDB workspace load offline. Remote favicons may fall back to the globe icon.
5. Deploy a changed build while the previous build is open. Confirm Nook shows an update prompt and does not refresh automatically.
6. Choose Later and confirm work continues. Reopen the prompt with another update, choose Update, and confirm the new version loads.

## Release Gate

Run from a clean checkout:

```bash
pnpm install --frozen-lockfile
pnpm format:check
pnpm type-check
pnpm lint
pnpm test
pnpm build
pnpm build-storybook
pnpm test:e2e
```

Record the commit, operating systems, browser versions, viewport sizes, PWA deployment URL, and any deviations. Do not mark the release ready until every automated command passes and all blocking manual findings are resolved.
