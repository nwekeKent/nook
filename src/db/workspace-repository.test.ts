import { representativeBlocks as demoBlocks } from '@/test/fixtures/workspace-fixtures';
import { INITIAL_VIEWPORT } from '@/canvas/viewport-constants';
import { NookDatabase } from './database';
import {
  loadWorkspace,
  replaceWorkspace,
  saveWorkspaceChanges,
} from './workspace-repository';

describe('workspace repository', () => {
  let database: NookDatabase;

  beforeEach(() => {
    database = new NookDatabase(`nook-test-${crypto.randomUUID()}`);
  });

  afterEach(async () => {
    await database.delete();
  });

  it('distinguishes first launch from an intentionally empty workspace', async () => {
    await expect(loadWorkspace(database)).resolves.toEqual({
      initialized: false,
      blocks: [],
      viewport: INITIAL_VIEWPORT,
    });

    await replaceWorkspace([], INITIAL_VIEWPORT, database);

    await expect(loadWorkspace(database)).resolves.toEqual({
      initialized: true,
      blocks: [],
      viewport: INITIAL_VIEWPORT,
    });
  });

  it('replaces all blocks atomically', async () => {
    await replaceWorkspace(demoBlocks, INITIAL_VIEWPORT, database);
    await replaceWorkspace(
      [demoBlocks[0]],
      { x: 20, y: 30, zoom: 1.2 },
      database,
    );

    const stored = await loadWorkspace(database);
    expect(stored.blocks).toEqual([demoBlocks[0]]);
    expect(stored.viewport).toEqual({ x: 20, y: 30, zoom: 1.2 });
  });

  it('applies incremental changes without touching other blocks', async () => {
    await replaceWorkspace(demoBlocks, INITIAL_VIEWPORT, database);
    const moved = { ...demoBlocks[0], x: 999 };

    await saveWorkspaceChanges(
      {
        put: [moved],
        deleteIds: [demoBlocks[1].id],
        viewport: { x: 1, y: 2, zoom: 1.1 },
      },
      database,
    );

    const stored = await loadWorkspace(database);
    expect(stored.blocks).toHaveLength(demoBlocks.length - 1);
    expect(stored.blocks).toContainEqual(moved);
    expect(stored.blocks).toContainEqual(demoBlocks[2]);
    expect(stored.viewport).toEqual({ x: 1, y: 2, zoom: 1.1 });
  });

  it('keeps existing data when replacement fails', async () => {
    await replaceWorkspace([demoBlocks[0]], INITIAL_VIEWPORT, database);

    await expect(
      replaceWorkspace(
        [demoBlocks[1], demoBlocks[1]],
        { x: 100, y: 100, zoom: 0.5 },
        database,
      ),
    ).rejects.toThrow();

    const stored = await loadWorkspace(database);
    expect(stored.blocks).toEqual([demoBlocks[0]]);
  });
});
