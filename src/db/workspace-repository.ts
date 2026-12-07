import type { Block } from '@/blocks/types';
import { INITIAL_VIEWPORT } from '@/canvas/viewport-constants';
import type { Viewport } from '@/canvas/viewport-types';
import { db, type NookDatabase } from './database';
import { BACKUP_VERSION, isViewport, withValidFolders } from './schema';

export type StoredWorkspace = {
  initialized: boolean;
  blocks: Block[];
  viewport: Viewport;
};

export async function loadWorkspace(
  database: NookDatabase = db,
): Promise<StoredWorkspace> {
  const [initialized, blocks, viewport] = await Promise.all([
    database.settings.get('initialized'),
    database.blocks.toArray(),
    database.settings.get('viewport'),
  ]);

  return {
    initialized: initialized?.value === true,
    blocks: withValidFolders(blocks),
    viewport: isViewport(viewport?.value) ? viewport.value : INITIAL_VIEWPORT,
  };
}

export type WorkspaceChanges = {
  put: Block[];
  deleteIds: string[];
  viewport?: Viewport;
};

export async function saveWorkspaceChanges(
  changes: WorkspaceChanges,
  database: NookDatabase = db,
): Promise<void> {
  const put = structuredClone(changes.put);
  const viewport = changes.viewport && structuredClone(changes.viewport);

  await database.transaction(
    'rw',
    database.blocks,
    database.settings,
    async () => {
      if (put.length > 0) await database.blocks.bulkPut(put);
      if (changes.deleteIds.length > 0) {
        await database.blocks.bulkDelete(changes.deleteIds);
      }
      if (viewport)
        await database.settings.put({ key: 'viewport', value: viewport });
    },
  );
}

export async function loadBlocks(
  ids: string[],
  database: NookDatabase = db,
): Promise<Array<Block | undefined>> {
  return database.blocks.bulkGet(ids);
}

export async function replaceWorkspace(
  blocks: Block[],
  viewport: Viewport,
  database: NookDatabase = db,
): Promise<void> {
  const safeBlocks = structuredClone(blocks);
  const safeViewport = structuredClone(viewport);

  await database.transaction(
    'rw',
    database.blocks,
    database.settings,
    async () => {
      await database.blocks.clear();
      if (safeBlocks.length > 0) await database.blocks.bulkAdd(safeBlocks);
      await database.settings.bulkPut([
        { key: 'initialized', value: true },
        { key: 'backupVersion', value: BACKUP_VERSION },
        { key: 'viewport', value: safeViewport },
      ]);
    },
  );
}
