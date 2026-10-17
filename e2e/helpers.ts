import { expect, type Page } from '@playwright/test';

type StoredBlock = {
  id: string;
  type: string;
  title?: string;
  x: number;
  y: number;
  content: Record<string, unknown>;
};

/** Reads blocks straight from IndexedDB, the source of truth after reload. */
export function storedBlocks(page: Page): Promise<StoredBlock[]> {
  return page.evaluate(
    () =>
      new Promise<StoredBlock[]>((resolve, reject) => {
        const request = indexedDB.open('nook');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const all = database
            .transaction('blocks')
            .objectStore('blocks')
            .getAll();
          all.onsuccess = () => {
            database.close();
            resolve(all.result as StoredBlock[]);
          };
          all.onerror = () => reject(all.error);
        };
      }),
  );
}

export async function openWorkspace(page: Page) {
  await page.goto('/');
  await expect(
    page.getByRole('region', { name: 'Workspace canvas' }),
  ).toBeVisible();
}

export function canvas(page: Page) {
  return page.getByRole('region', { name: 'Workspace canvas' });
}

/** Creates a note with the `N` shortcut and names it. */
export async function createNote(page: Page, title: string) {
  await canvas(page).focus();
  await page.keyboard.press('n');
  const titleInput = page.getByRole('textbox', { name: 'Block title' });
  await expect(titleInput).toBeFocused();
  await titleInput.fill(title);
  await page.keyboard.press('Enter');
  return page.getByRole('article', { name: `Note block: ${title}` });
}
