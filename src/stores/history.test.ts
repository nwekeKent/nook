import { representativeBlocks as demoBlocks } from '@/test/fixtures/workspace-fixtures';
import { useWorkspaceStore } from './workspace-store';

describe('workspace history', () => {
  beforeEach(() => {
    useWorkspaceStore.setState({
      blocks: Object.fromEntries(
        demoBlocks.map((block) => [block.id, structuredClone(block)]),
      ),
      selectedIds: new Set(),
    });
    useWorkspaceStore.getState().resetHistory();
  });

  it('undoes and redoes a content change', () => {
    const store = useWorkspaceStore.getState();
    store.updateBlockContent('demo-note', 'note', { text: 'Changed' });

    expect(useWorkspaceStore.getState().past).toHaveLength(1);
    useWorkspaceStore.getState().undo();
    expect(useWorkspaceStore.getState().blocks['demo-note'].content).toEqual(
      demoBlocks[0].content,
    );

    useWorkspaceStore.getState().redo();
    expect(useWorkspaceStore.getState().blocks['demo-note'].content).toEqual({
      text: 'Changed',
    });
  });

  it('shares unchanged block records between snapshots', () => {
    const untouched = useWorkspaceStore.getState().blocks['demo-code'];
    useWorkspaceStore.getState().moveBlock('demo-note', 500, 500);
    useWorkspaceStore.getState().undo();

    expect(useWorkspaceStore.getState().blocks['demo-code']).toBe(untouched);
  });

  it('coalesces repeated movement into one undo step', () => {
    const store = useWorkspaceStore.getState();
    store.moveBlock('demo-note', 200, 200);
    store.moveBlock('demo-note', 300, 300);

    expect(useWorkspaceStore.getState().past).toHaveLength(1);
    useWorkspaceStore.getState().undo();
    expect(useWorkspaceStore.getState().blocks['demo-note']).toMatchObject({
      x: demoBlocks[0].x,
      y: demoBlocks[0].y,
    });
  });
});
