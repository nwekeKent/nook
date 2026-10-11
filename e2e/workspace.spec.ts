import { expect, test } from '@playwright/test';

import { canvas, createNote, openWorkspace, storedBlocks } from './helpers';

test.beforeEach(async ({ page }) => {
  await openWorkspace(page);
});

test('creates, edits, and restores a note after reload', async ({ page }) => {
  const note = await createNote(page, 'Groceries');
  await page.getByRole('textbox', { name: 'Note content' }).fill('- Milk');
  await page.keyboard.press('Escape');

  await expect
    .poll(async () => (await storedBlocks(page))[0]?.content)
    .toEqual({ text: '- Milk' });

  await page.reload();
  await expect(note).toBeVisible();
  await expect(note.getByRole('listitem')).toHaveText('Milk');
});

test('drags a card by world units at 200% zoom', async ({ page }) => {
  const note = await createNote(page, 'Moving');
  await page.keyboard.press('Escape');

  // Ten 10% steps from 100%, waiting for each so no click races the limit.
  const zoomIn = page.getByRole('button', { name: 'Zoom in' });
  for (let percent = 110; percent <= 200; percent += 10) {
    await zoomIn.click();
    await expect(page.getByText(`${percent}%`, { exact: true })).toBeVisible();
  }
  await expect(zoomIn).toBeDisabled();

  const startLeft = await note.evaluate((element) =>
    parseFloat((element as HTMLElement).style.left),
  );
  const header = note.locator('[data-card-header]');
  const box = await header.boundingBox();
  if (!box) throw new Error('Card header is not visible');

  // Grab the header's empty strip left of the title, not the title button.
  const grab = { x: box.x + 12, y: box.y + box.height / 2 };
  await page.mouse.move(grab.x, grab.y);
  await page.mouse.down();
  await page.mouse.move(grab.x + 200, grab.y + 100, { steps: 8 });
  await page.mouse.up();

  // 200 screen pixels at 200% zoom is 100 world units.
  await expect
    .poll(() =>
      note.evaluate((element) =>
        parseFloat((element as HTMLElement).style.left),
      ),
    )
    .toBeCloseTo(startLeft + 100, 0);
});

test('classifies text pasted on the canvas', async ({ page }) => {
  const paste = (text: string) =>
    canvas(page).evaluate((element, value) => {
      const data = new DataTransfer();
      data.setData('text/plain', value);
      element.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: data, bubbles: true }),
      );
    }, text);

  await paste('example.com/docs');
  await expect(
    page.getByRole('article', { name: /^Link block/ }),
  ).toBeVisible();

  await canvas(page).focus();
  await paste('def greet(name):\n    return name');
  await expect(
    page.getByRole('article', { name: /^Code block/ }),
  ).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Language' })).toHaveValue(
    'python',
  );

  await canvas(page).focus();
  await paste('Remember to call back');
  await expect(
    page.getByRole('article', { name: /^Note block/ }),
  ).toBeVisible();
});

test('exports a backup and restores it after confirmation', async ({
  page,
}) => {
  const note = await createNote(page, 'Keep me');
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await storedBlocks(page)).length).toBe(1);

  await page.getByRole('button', { name: 'Workspace options' }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Export backup' }).click();
  const backupPath = await (await downloadPromise).path();

  await note.click({ position: { x: 12, y: 20 } });
  await page.keyboard.press('Delete');
  await expect(note).toHaveCount(0);

  await page.getByRole('button', { name: 'Workspace options' }).click();
  const chooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Restore backup' }).click();
  await (await chooserPromise).setFiles(backupPath);

  const dialog = page.getByRole('alertdialog', {
    name: 'Replace this workspace?',
  });
  await expect(dialog).toContainText('contains 1 card');
  await dialog.getByRole('button', { name: 'Replace workspace' }).click();

  await expect(note).toBeVisible();
  await expect(page.getByText('Backup restored')).toBeVisible();
});

test('shows changes from another tab without overwriting them', async ({
  context,
  page,
}) => {
  const otherTab = await context.newPage();
  await openWorkspace(otherTab);

  await createNote(page, 'From tab A');
  await page.keyboard.press('Escape');
  await expect(
    otherTab.getByRole('article', { name: 'Note block: From tab A' }),
  ).toBeVisible();

  await createNote(otherTab, 'From tab B');
  await otherTab.keyboard.press('Escape');
  await expect(
    page.getByRole('article', { name: 'Note block: From tab B' }),
  ).toBeVisible();

  await expect
    .poll(async () =>
      (await storedBlocks(page)).map((block) => block.title).sort(),
    )
    .toEqual(['From tab A', 'From tab B']);
});

test('brings off-screen cards back into view', async ({ page }) => {
  await createNote(page, 'Far away');
  await page.keyboard.press('Escape');

  await canvas(page).focus();
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press('Shift+ArrowRight');
  }
  const hint = page.getByRole('status').filter({ hasText: 'out of view' });
  await expect(hint).toBeVisible();

  await hint.getByRole('button', { name: 'Show all' }).click();
  await expect(hint).toHaveCount(0);
  await expect(
    page.getByRole('article', { name: 'Note block: Far away' }),
  ).toBeInViewport();
});

test('opens keyboard shortcuts as a dialog that closes with Escape', async ({
  page,
}) => {
  const options = page.getByRole('button', { name: 'Workspace options' });
  await options.click();
  await page.getByRole('menuitem', { name: 'Keyboard shortcuts' }).click();

  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(options).toBeFocused();
});
