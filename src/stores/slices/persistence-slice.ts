import type { StateCreator } from 'zustand';

import type { Block } from '@/blocks/types';
import type { Viewport } from '@/canvas/viewport-types';
import { createBackup, parseBackup, type WorkspaceBackup } from '@/db/schema';
import {
  loadBlocks,
  loadWorkspace,
  replaceWorkspace,
  saveWorkspaceChanges,
  type WorkspaceChanges,
} from '@/db/workspace-repository';
import {
  broadcastWorkspaceChange,
  type WorkspaceChange,
} from '@/db/workspace-sync';
import { requestPersistentStorage } from '@/db/storage';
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
  applyRemoteChange: (change: WorkspaceChange) => Promise<void>;
};

// How long edits and view changes settle before they are written. Hiding or
// closing the tab flushes immediately, so this only bounds crash exposure.
export const SAVE_DEBOUNCE_MS = 500;

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let saveQueue = Promise.resolve();
let revision = 0;
let persistenceEnabled = false;
let hydrationPromise: Promise<void> | undefined;

// What IndexedDB is known to hold. Store records are immutable, so a block
// needs writing exactly when its reference differs from the persisted one.
let persistedBlocks: Record<string, Block> = {};
let persistedViewport: Viewport | null = null;

function markPersisted(blocks: Record<string, Block>, viewport: Viewport) {
  persistedBlocks = blocks;
  persistedViewport = viewport;
}

function diffWorkspace(
  blocks: Record<string, Block>,
  viewport: Viewport,
): WorkspaceChanges {
  const put = Object.entries(blocks)
    .filter(([id, block]) => persistedBlocks[id] !== block)
    .map(([, block]) => block);
  const deleteIds = Object.keys(persistedBlocks).filter(
    (id) => !Object.hasOwn(blocks, id),
  );
  return {
    put,
    deleteIds,
    viewport: viewport === persistedViewport ? undefined : viewport,
  };
}

function toBlockMap(blocks: Block[]): Record<string, Block> {
  return Object.fromEntries(blocks.map((block) => [block.id, block]));
}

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
    // Diffing against an older baseline while a previous write is still
    // queued only repeats idempotent puts and deletes, so it stays correct.
    const changes = diffWorkspace(blocks, viewport);
    saveQueue = saveQueue
      .catch(() => undefined)
      .then(async () => {
        const changedIds = [
          ...changes.put.map((block) => block.id),
          ...changes.deleteIds,
        ];
        if (changedIds.length > 0 || changes.viewport) {
          await saveWorkspaceChanges(changes);
        }
        markPersisted(blocks, viewport);
        if (changedIds.length > 0) {
          broadcastWorkspaceChange({ kind: 'blocks', ids: changedIds });
        }
      })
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

  function clearedTransientState(deletedIds?: Set<string>) {
    const state = get();
    if (!deletedIds) {
      return {
        selectedIds: new Set<string>(),
        draggingBlockId: null,
        editingBlockId: null,
        titleEditingBlockId: null,
      };
    }
    const keep = (id: string | null) =>
      id !== null && deletedIds.has(id) ? null : id;
    return {
      selectedIds: new Set(
        [...state.selectedIds].filter((id) => !deletedIds.has(id)),
      ),
      draggingBlockId: keep(state.draggingBlockId),
      editingBlockId: keep(state.editingBlockId),
      titleEditingBlockId: keep(state.titleEditingBlockId),
    };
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
            const blocks = toBlockMap(stored.blocks);
            set({
              blocks,
              viewport: stored.viewport,
              selectedIds: new Set(),
              editingBlockId: null,
              titleEditingBlockId: null,
            });
            markPersisted(blocks, stored.viewport);
          } else {
            const { blocks, viewport } = get();
            await replaceWorkspace(Object.values(blocks), viewport);
            markPersisted(blocks, viewport);
          }

          get().resetHistory();
          persistenceEnabled = true;
          set({ hydrationStatus: 'ready', saveStatus: 'saved' });
          void requestPersistentStorage();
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
        }, SAVE_DEBOUNCE_MS);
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
      const blocks = toBlockMap(backup.blocks);
      markPersisted(blocks, backup.viewport);
      set({
        blocks,
        viewport: backup.viewport,
        ...clearedTransientState(),
        hydrationStatus: 'ready',
        saveStatus: 'saved',
        persistenceError: null,
      });
      get().resetHistory();
      broadcastWorkspaceChange({ kind: 'reset' });
    },

    applyRemoteChange: async (change) => {
      if (!persistenceEnabled) return;

      if (change.kind === 'reset') {
        const stored = await loadWorkspace();
        const blocks = toBlockMap(stored.blocks);
        markPersisted(blocks, stored.viewport);
        set({ blocks, viewport: stored.viewport, ...clearedTransientState() });
        get().resetHistory();
        return;
      }

      const records = await loadBlocks(change.ids);
      const blocks = { ...get().blocks };
      const persisted = { ...persistedBlocks };
      const deletedIds = new Set<string>();
      change.ids.forEach((id, index) => {
        const record = records[index];
        if (record) {
          blocks[id] = record;
          persisted[id] = record;
        } else {
          delete blocks[id];
          delete persisted[id];
          deletedIds.add(id);
        }
      });
      // The records now match IndexedDB, so they must not be written back.
      persistedBlocks = persisted;
      set({ blocks, ...clearedTransientState(deletedIds) });
      // Snapshot history would roll back the other tab's work on undo.
      get().resetHistory();
    },
  };
};
