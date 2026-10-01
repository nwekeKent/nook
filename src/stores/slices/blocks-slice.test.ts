import { representativeBlocks } from '@/test/fixtures/workspace-fixtures';

import { useWorkspaceStore } from '../workspace-store';

describe('blocks slice', () => {
  const noteId = 'demo-note';

  beforeEach(() => {
    useWorkspaceStore.setState({
      blocks: Object.fromEntries(
        structuredClone(representativeBlocks).map((block) => [block.id, block]),
      ),
      selectedIds: new Set(),
      draggingBlockId: null,
      editingBlockId: null,
      titleEditingBlockId: null,
      past: [],
      future: [],
      historyKey: null,
      historyTimestamp: 0,
    });
  });

  it('moves a block', () => {
    useWorkspaceStore.getState().moveBlock(noteId, 500, 300);

    expect(useWorkspaceStore.getState().blocks[noteId]).toMatchObject({
      x: 500,
      y: 300,
    });
  });

  it('resizes a block', () => {
    useWorkspaceStore.getState().resizeBlock(noteId, {
      width: 400,
      height: 260,
    });

    expect(useWorkspaceStore.getState().blocks[noteId]).toMatchObject({
      width: 400,
      height: 260,
    });
  });

  it('can resize internal layout without adding history', () => {
    const before = useWorkspaceStore.getState().past.length;
    useWorkspaceStore
      .getState()
      .resizeBlock(noteId, { height: 300 }, { history: false });

    expect(useWorkspaceStore.getState().blocks[noteId].height).toBe(300);
    expect(useWorkspaceStore.getState().past).toHaveLength(before);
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
      createdAt: Date.now(),
      updatedAt: Date.now(),
      content: { text: 'hello' },
    });

    expect(useWorkspaceStore.getState().blocks[id]).toBeDefined();
  });

  it('updates block content', () => {
    useWorkspaceStore
      .getState()
      .updateBlockContent(noteId, 'note', { text: 'edited note' });

    expect(useWorkspaceStore.getState().blocks[noteId].content).toEqual({
      text: 'edited note',
    });
  });

  it('rejects content that does not match the block type at runtime', () => {
    const update = useWorkspaceStore.getState()
      .updateBlockContent as unknown as (
      id: string,
      type: string,
      content: unknown,
    ) => void;
    const before = useWorkspaceStore.getState().blocks[noteId].content;

    update(noteId, 'task', { items: [] });

    expect(useWorkspaceStore.getState().blocks[noteId].content).toEqual(before);
  });

  it('deletes a block and clears related state', () => {
    useWorkspaceStore.getState().selectBlock(noteId);
    useWorkspaceStore.getState().setEditingBlockId(noteId);

    useWorkspaceStore.getState().deleteBlock(noteId);

    const state = useWorkspaceStore.getState();
    expect(state.blocks[noteId]).toBeUndefined();
    expect(state.selectedIds.has(noteId)).toBe(false);
    expect(state.editingBlockId).toBeNull();
  });
});
