import type { StateCreator } from 'zustand';

import type { Block } from '@/blocks/types';
import type { Viewport } from '@/canvas/viewport-types';
import { createBackup, parseBackup, type WorkspaceBackup } from '@/db/schema';
import { loadWorkspace, replaceWorkspace } from '@/db/workspace-repository';
import type { WorkspaceStore } from '../workspace-store';

export type HydrationStatus = 'idle' | 'loading' | 'ready' | 'error';
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export type PersistenceSlice = {
  hydrationStatus: HydrationStatus;
  saveStatus: SaveStatus;
  persistenceError: string | null;
  hydrateWorkspace: () => Promise<void>;
  schedulePersist: (immediate?: boolean) => void;
  flushPersistence: () => Promise<void>;
  exportBackup: () => WorkspaceBackup;
  restoreBackup: (value: unknown) => Promise<void>;
};

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let saveQueue = Promise.resolve();
let revision = 0;
let persistenceEnabled = false;
let hydrationPromise: Promise<void> | undefined;

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Local storage is unavailable.';
}

export const createPersistenceSlice: StateCreator<
  WorkspaceStore,
  [],
  [],
  PersistenceSlice
> = (set, get) => {
  function persistSnapshot(
    blocks: Record<string, Block>,
    viewport: Viewport,
    currentRevision: number,
  ) {
    const snapshot = structuredClone(Object.values(blocks));
    const viewportSnapshot = structuredClone(viewport);
    saveQueue = saveQueue
      .catch(() => undefined)
      .then(() => replaceWorkspace(snapshot, viewportSnapshot))
      .then(() => {
        if (currentRevision === revision) {
          set({ saveStatus: 'saved', persistenceError: null });
        }
      })
      .catch((error: unknown) => {
        if (currentRevision === revision) {
          set({ saveStatus: 'error', persistenceError: errorMessage(error) });
        }
      });
  }

  return {
    hydrationStatus: 'idle',
    saveStatus: 'idle',
    persistenceError: null,

    hydrateWorkspace: () => {
      if (hydrationPromise) return hydrationPromise;

      set({ hydrationStatus: 'loading', persistenceError: null });
      hydrationPromise = (async () => {
        try {
          const stored = await loadWorkspace();
          if (stored.initialized) {
            set({
              blocks: Object.fromEntries(
                stored.blocks.map((block) => [block.id, block]),
              ),
              viewport: stored.viewport,
              selectedIds: new Set(),
              editingBlockId: null,
              titleEditingBlockId: null,
            });
          } else {
            await replaceWorkspace(Object.values(get().blocks), get().viewport);
          }

          get().resetHistory();
          persistenceEnabled = true;
          set({ hydrationStatus: 'ready', saveStatus: 'saved' });
        } catch (error) {
          persistenceEnabled = false;
          set({
            hydrationStatus: 'error',
            saveStatus: 'error',
            persistenceError: errorMessage(error),
          });
        }
      })();

      return hydrationPromise;
    },

    schedulePersist: (immediate = false) => {
      if (!persistenceEnabled) return;

      revision += 1;
      const currentRevision = revision;
      set({ saveStatus: 'saving', persistenceError: null });
      if (saveTimer) clearTimeout(saveTimer);

      if (immediate) {
        saveTimer = undefined;
        persistSnapshot(get().blocks, get().viewport, currentRevision);
      } else {
        saveTimer = setTimeout(() => {
          saveTimer = undefined;
          persistSnapshot(get().blocks, get().viewport, currentRevision);
        }, 300);
      }
    },

    flushPersistence: async () => {
      if (!persistenceEnabled) return;
      revision += 1;
      const currentRevision = revision;
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = undefined;
      }
      set({ saveStatus: 'saving', persistenceError: null });
      persistSnapshot(get().blocks, get().viewport, currentRevision);
      await saveQueue;
    },

    exportBackup: () => createBackup(get().blocks, get().viewport),

    restoreBackup: async (value) => {
      let backup: WorkspaceBackup;
      try {
        backup = parseBackup(value);
        if (saveTimer) {
          clearTimeout(saveTimer);
          saveTimer = undefined;
        }
        revision += 1;
        await saveQueue.catch(() => undefined);
        await replaceWorkspace(backup.blocks, backup.viewport);
      } catch (error) {
        set({ saveStatus: 'error', persistenceError: errorMessage(error) });
        throw error;
      }

      persistenceEnabled = true;
      set({
        blocks: Object.fromEntries(
          backup.blocks.map((block) => [block.id, block]),
        ),
        viewport: backup.viewport,
        selectedIds: new Set(),
        draggingBlockId: null,
        editingBlockId: null,
        titleEditingBlockId: null,
        hydrationStatus: 'ready',
        saveStatus: 'saved',
        persistenceError: null,
      });
      get().resetHistory();
    },
  };
};
