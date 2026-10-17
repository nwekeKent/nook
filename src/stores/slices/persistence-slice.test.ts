import type { Block } from '@/blocks/types';
import { INITIAL_VIEWPORT } from '@/canvas/viewport-constants';
import { representativeBlocks as demoBlocks } from '@/test/fixtures/workspace-fixtures';
import { SAVE_DEBOUNCE_MS } from './persistence-slice';

// The persistence slice keeps module-level state (hydration, persisted
// baseline), so every test loads a fresh copy of the store and database.
async function loadFreshWorkspace() {
  vi.resetModules();
  const { db } = await import('@/db/database');
  const { replaceWorkspace } = await import('@/db/workspace-repository');
  const { useWorkspaceStore } = await import('@/stores/workspace-store');

  await replaceWorkspace(structuredClone(demoBlocks), INITIAL_VIEWPORT, db);
  await useWorkspaceStore.getState().hydrateWorkspace();
  return { db, useWorkspaceStore };
}

describe('workspace persistence', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('debounces rapid changes into one write after the delay', async () => {
    const { db, useWorkspaceStore } = await loadFreshWorkspace();
    const bulkPut = vi.spyOn(db.blocks, 'bulkPut');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    useWorkspaceStore.getState().moveBlock('demo-note', 10, 10);
    vi.advanceTimersByTime(SAVE_DEBOUNCE_MS - 1);
    useWorkspaceStore.getState().moveBlock('demo-note', 20, 20);
    vi.advanceTimersByTime(SAVE_DEBOUNCE_MS - 1);
    expect(bulkPut).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    await vi.waitFor(() => expect(bulkPut).toHaveBeenCalledTimes(1));
    expect(bulkPut.mock.calls[0][0]).toEqual([
      expect.objectContaining({ id: 'demo-note', x: 20, y: 20 }),
    ]);
  });

  it('writes only the blocks that changed', async () => {
    const { db, useWorkspaceStore } = await loadFreshWorkspace();
    const bulkPut = vi.spyOn(db.blocks, 'bulkPut');
    const bulkDelete = vi.spyOn(db.blocks, 'bulkDelete');

    useWorkspaceStore.getState().moveBlock('demo-note', 640, 480);
    await useWorkspaceStore.getState().flushPersistence();

    expect(bulkPut).toHaveBeenCalledTimes(1);
    expect(bulkPut.mock.calls[0][0]).toEqual([
      expect.objectContaining({ id: 'demo-note', x: 640, y: 480 }),
    ]);

    useWorkspaceStore.getState().deleteBlock('demo-task');
    await useWorkspaceStore.getState().flushPersistence();

    expect(bulkPut).toHaveBeenCalledTimes(1);
    expect(bulkDelete).toHaveBeenCalledWith(['demo-task']);
    expect(await db.blocks.get('demo-task')).toBeUndefined();
  });

  it('saves viewport changes without rewriting blocks', async () => {
    const { db, useWorkspaceStore } = await loadFreshWorkspace();
    const bulkPut = vi.spyOn(db.blocks, 'bulkPut');

    useWorkspaceStore.getState().setViewport({ x: 30, y: 40, zoom: 1.5 });
    await useWorkspaceStore.getState().flushPersistence();

    expect(bulkPut).not.toHaveBeenCalled();
    expect((await db.settings.get('viewport'))?.value).toEqual({
      x: 30,
      y: 40,
      zoom: 1.5,
    });
  });

  it('keeps blocks written by another tab when saving', async () => {
    const { db, useWorkspaceStore } = await loadFreshWorkspace();
    const otherTabBlock: Block = {
      ...structuredClone(demoBlocks[0]),
      id: 'other-tab-note',
    };
    await db.blocks.put(otherTabBlock);

    useWorkspaceStore.getState().moveBlock('demo-note', 10, 10);
    await useWorkspaceStore.getState().flushPersistence();

    expect(await db.blocks.get('other-tab-note')).toEqual(otherTabBlock);
  });

  it('applies remote changes without writing them back', async () => {
    const { db, useWorkspaceStore } = await loadFreshWorkspace();
    const remoteNote: Block = {
      ...structuredClone(demoBlocks[0]),
      title: 'Edited in another tab',
    };
    await db.blocks.put(remoteNote);
    await db.blocks.delete('demo-task');
    useWorkspaceStore.getState().selectBlock('demo-task');
    useWorkspaceStore.getState().moveBlock('demo-link', 1, 1);

    await useWorkspaceStore
      .getState()
      .applyRemoteChange({ kind: 'blocks', ids: ['demo-note', 'demo-task'] });

    const state = useWorkspaceStore.getState();
    expect(state.blocks['demo-note'].title).toBe('Edited in another tab');
    expect(state.blocks['demo-task']).toBeUndefined();
    expect(state.selectedIds.size).toBe(0);
    expect(state.past).toHaveLength(0);

    const bulkPut = vi.spyOn(db.blocks, 'bulkPut');
    await useWorkspaceStore.getState().flushPersistence();

    // Only this tab's own unsaved move is written.
    expect(bulkPut.mock.calls.flatMap(([blocks]) => blocks)).toEqual([
      expect.objectContaining({ id: 'demo-link', x: 1, y: 1 }),
    ]);
  });

  it('reloads the whole workspace after a remote restore', async () => {
    const { db, useWorkspaceStore } = await loadFreshWorkspace();
    const { replaceWorkspace } = await import('@/db/workspace-repository');
    await replaceWorkspace(
      [structuredClone(demoBlocks[1])],
      { x: 5, y: 5, zoom: 0.5 },
      db,
    );

    await useWorkspaceStore.getState().applyRemoteChange({ kind: 'reset' });

    const state = useWorkspaceStore.getState();
    expect(Object.keys(state.blocks)).toEqual([demoBlocks[1].id]);
    expect(state.viewport).toEqual({ x: 5, y: 5, zoom: 0.5 });
  });
});
