import { representativeBlocks as demoBlocks } from '@/test/fixtures/workspace-fixtures';
import { INITIAL_VIEWPORT } from '@/canvas/viewport-constants';
import { NookDatabase } from './database';
import { getWorkspaceDataSize } from './storage';
import { replaceWorkspace } from './workspace-repository';

describe('workspace data size', () => {
  let database: NookDatabase;

  beforeEach(() => {
    database = new NookDatabase(`nook-test-${crypto.randomUUID()}`);
  });

  afterEach(async () => {
    await database.delete();
  });

  it('measures stored blocks and grows as more are added', async () => {
    await replaceWorkspace([demoBlocks[0]], INITIAL_VIEWPORT, database);
    const one = await getWorkspaceDataSize(database);

    await replaceWorkspace(demoBlocks, INITIAL_VIEWPORT, database);
    const all = await getWorkspaceDataSize(database);

    expect(one).toBeGreaterThan(0);
    expect(all).toBeGreaterThan(one!);
  });
});
