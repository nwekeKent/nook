import { useWorkspaceStore } from '../workspace-store';

describe('blocks slice', () => {
  const noteId = 'demo-note';

  it('moves a block', () => {
    useWorkspaceStore.getState().moveBlock(noteId, 500, 300);

    expect(useWorkspaceStore.getState().blocks[noteId]).toMatchObject({
      x: 500,
      y: 300,
    });
  });

  it('selects and clears selection', () => {
    useWorkspaceStore.getState().selectBlock(noteId);
    expect(useWorkspaceStore.getState().selectedIds.has(noteId)).toBe(true);

    useWorkspaceStore.getState().clearSelection();
    expect(useWorkspaceStore.getState().selectedIds.size).toBe(0);
  });

  it('brings a block to the front', () => {
    const before = useWorkspaceStore.getState().blocks[noteId].zIndex;

    useWorkspaceStore.getState().bringToFront(noteId);

    const after = useWorkspaceStore.getState().blocks[noteId].zIndex;
    const maxZIndex = Object.values(useWorkspaceStore.getState().blocks).reduce(
      (max, block) => Math.max(max, block.zIndex),
      0,
    );

    expect(after).toBeGreaterThan(before);
    expect(after).toBe(maxZIndex);
  });

  it('adds a block', () => {
    const id = 'test-block';

    useWorkspaceStore.getState().addBlock({
      id,
      type: 'note',
      x: 10,
      y: 10,
      width: 100,
      height: 100,
      zIndex: 1,
      content: { text: 'hello' },
    });

    expect(useWorkspaceStore.getState().blocks[id]).toBeDefined();
  });
});
