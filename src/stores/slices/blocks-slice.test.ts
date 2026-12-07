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

  it('duplicates a card one grid step away, on top, with fresh ids', () => {
    const copyId = useWorkspaceStore.getState().duplicateBlock('demo-task');
    const state = useWorkspaceStore.getState();
    const original = state.blocks['demo-task'];
    const copy = copyId ? state.blocks[copyId] : undefined;

    expect(copy).toMatchObject({
      type: 'task',
      title: original.title,
      x: original.x + 24,
      y: original.y + 24,
      width: original.width,
      height: original.height,
      zIndex: 5,
    });
    if (copy?.type !== 'task' || original.type !== 'task') throw new Error();
    expect(copy.content.items.map((item) => item.text)).toEqual(
      original.content.items.map((item) => item.text),
    );
    // Task items get their own ids, and editing the copy leaves the original.
    expect(copy.content.items[0].id).not.toBe(original.content.items[0].id);
    expect(copy.content).not.toBe(original.content);
  });

  it('fans repeated duplicates out instead of stacking them', () => {
    const store = useWorkspaceStore.getState();
    const first = store.duplicateBlock(noteId)!;
    const second = useWorkspaceStore.getState().duplicateBlock(noteId)!;
    const { blocks } = useWorkspaceStore.getState();

    expect(blocks[first]).toMatchObject({ x: 204, y: 194 });
    expect(blocks[second]).toMatchObject({ x: 228, y: 218 });
  });

  it('undoes a duplicate in one step', () => {
    const copyId = useWorkspaceStore.getState().duplicateBlock(noteId)!;
    useWorkspaceStore.getState().undo();

    expect(useWorkspaceStore.getState().blocks[copyId]).toBeUndefined();
    expect(Object.keys(useWorkspaceStore.getState().blocks)).toHaveLength(4);
  });

  it('sends a block to the back', () => {
    useWorkspaceStore.getState().sendToBack('demo-task');
    expect(useWorkspaceStore.getState().blocks['demo-task'].zIndex).toBe(0);

    // Already at the back: nothing changes and no history is added.
    const before = useWorkspaceStore.getState().past.length;
    useWorkspaceStore.getState().sendToBack('demo-task');
    expect(useWorkspaceStore.getState().blocks['demo-task'].zIndex).toBe(0);
    expect(useWorkspaceStore.getState().past).toHaveLength(before);
  });

  it('sets and clears a card colour, as one undo step', () => {
    const store = useWorkspaceStore.getState();
    store.setBlockColor(noteId, 'blue');
    expect(useWorkspaceStore.getState().blocks[noteId].color).toBe('blue');

    useWorkspaceStore.getState().setBlockColor(noteId, undefined);
    expect(useWorkspaceStore.getState().blocks[noteId]).not.toHaveProperty(
      'color',
    );

    // Quick colour changes count as one step, like typing.
    useWorkspaceStore.getState().undo();
    expect(useWorkspaceStore.getState().blocks[noteId]).not.toHaveProperty(
      'color',
    );
    expect(useWorkspaceStore.getState().past).toHaveLength(0);
  });

  it('sets tags, skipping no-op changes', () => {
    useWorkspaceStore.getState().setBlockTags(noteId, ['launch', 'copy']);
    const before = useWorkspaceStore.getState().past.length;
    useWorkspaceStore.getState().setBlockTags(noteId, ['launch', 'copy']);

    expect(useWorkspaceStore.getState().blocks[noteId].tags).toEqual([
      'launch',
      'copy',
    ]);
    expect(useWorkspaceStore.getState().past).toHaveLength(before);

    useWorkspaceStore.getState().setBlockTags(noteId, []);
    expect(useWorkspaceStore.getState().blocks[noteId]).not.toHaveProperty(
      'tags',
    );
  });

  it('copies colour and tags when duplicating', () => {
    const store = useWorkspaceStore.getState();
    store.setBlockColor(noteId, 'green');
    useWorkspaceStore.getState().setBlockTags(noteId, ['launch']);
    const copyId = useWorkspaceStore.getState().duplicateBlock(noteId)!;
    const copy = useWorkspaceStore.getState().blocks[copyId];

    expect(copy).toMatchObject({ color: 'green', tags: ['launch'] });
    expect(copy.tags).not.toBe(
      useWorkspaceStore.getState().blocks[noteId].tags,
    );
  });
});
