import { representativeBlocks } from '@/test/fixtures/workspace-fixtures';

import { rectsIntersect } from '@/canvas/arrange';

import { folderMembers } from './blocks-slice';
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

  it('renames a tag on every card in one undo step, merging duplicates', () => {
    const store = useWorkspaceStore.getState();
    store.setBlockTags(noteId, ['launch', 'copy']);
    store.setBlockTags('demo-link', ['launch', 'launch-day']);
    store.setBlockTags('demo-code', ['other']);
    const before = useWorkspaceStore.getState().past.length;

    expect(
      useWorkspaceStore.getState().renameTag('launch', '#Launch Day'),
    ).toBe(2);

    const { blocks, past } = useWorkspaceStore.getState();
    expect(blocks[noteId].tags).toEqual(['launch-day', 'copy']);
    expect(blocks['demo-link'].tags).toEqual(['launch-day']);
    expect(blocks['demo-code'].tags).toEqual(['other']);
    expect(past.length).toBe(before + 1);

    // Nothing to do: an empty name, the same name, or an unused tag.
    expect(useWorkspaceStore.getState().renameTag('launch-day', '  ')).toBe(0);
    expect(
      useWorkspaceStore.getState().renameTag('launch-day', 'launch-day'),
    ).toBe(0);
    expect(useWorkspaceStore.getState().renameTag('missing', 'x')).toBe(0);

    useWorkspaceStore.getState().undo();
    expect(useWorkspaceStore.getState().blocks['demo-link'].tags).toEqual([
      'launch',
      'launch-day',
    ]);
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
  describe('group actions', () => {
    const group = ['demo-note', 'demo-code'];

    it('selects many cards and toggles one in or out', () => {
      const store = useWorkspaceStore.getState();
      store.selectBlocks([...group, 'missing']);
      expect(useWorkspaceStore.getState().selectedIds).toEqual(new Set(group));

      useWorkspaceStore.getState().toggleSelection('demo-note');
      expect(useWorkspaceStore.getState().selectedIds).toEqual(
        new Set(['demo-code']),
      );
      useWorkspaceStore.getState().toggleSelection('demo-link');
      expect(useWorkspaceStore.getState().selectedIds).toEqual(
        new Set(['demo-code', 'demo-link']),
      );
    });

    it('moves a group as one undo step', () => {
      useWorkspaceStore.getState().moveBlocks({
        'demo-note': { x: 10, y: 20 },
        'demo-code': { x: 30, y: 40 },
      });
      const state = useWorkspaceStore.getState();
      expect(state.blocks['demo-note']).toMatchObject({ x: 10, y: 20 });
      expect(state.blocks['demo-code']).toMatchObject({ x: 30, y: 40 });
      expect(state.past).toHaveLength(1);

      state.undo();
      expect(useWorkspaceStore.getState().blocks['demo-note']).toMatchObject({
        x: 180,
        y: 170,
      });
      expect(useWorkspaceStore.getState().blocks['demo-code']).toMatchObject({
        x: 560,
        y: 390,
      });
    });

    it('deletes a group in one step and undo restores all of it', () => {
      useWorkspaceStore.getState().selectBlocks(group);
      useWorkspaceStore.getState().deleteBlocks(group);
      let state = useWorkspaceStore.getState();
      expect(Object.keys(state.blocks)).toEqual(['demo-link', 'demo-task']);
      expect(state.selectedIds.size).toBe(0);
      expect(state.past).toHaveLength(1);

      state.undo();
      state = useWorkspaceStore.getState();
      expect(state.blocks['demo-note']).toBeDefined();
      expect(state.blocks['demo-code']).toBeDefined();
    });

    it('duplicates a group, keeping its layout and stacking order', () => {
      const copies = useWorkspaceStore.getState().duplicateBlocks(group);
      const state = useWorkspaceStore.getState();
      expect(copies).toHaveLength(2);
      expect(state.past).toHaveLength(1);
      const [noteCopy, codeCopy] = copies.map((id) => state.blocks[id]);
      expect(noteCopy).toMatchObject({ type: 'note', x: 204, y: 194 });
      expect(codeCopy).toMatchObject({ type: 'code', x: 584, y: 414 });
      // On top of everything, note still below code.
      expect(noteCopy.zIndex).toBe(5);
      expect(codeCopy.zIndex).toBe(6);
    });

    it('steps duplicates past copies already in place', () => {
      useWorkspaceStore.getState().duplicateBlocks(group);
      const second = useWorkspaceStore.getState().duplicateBlocks(group);
      expect(useWorkspaceStore.getState().blocks[second[0]]).toMatchObject({
        x: 228,
        y: 218,
      });
    });

    it('colours a group, skipping stickies', () => {
      const stickyId = 'sticky-1';
      useWorkspaceStore.getState().addBlock({
        id: stickyId,
        type: 'sticky',
        x: 0,
        y: 0,
        width: 200,
        height: 200,
        zIndex: 5,
        createdAt: 0,
        updatedAt: 0,
        content: { text: 'Hi', color: 'yellow' },
      });
      useWorkspaceStore
        .getState()
        .setBlocksColor([...group, stickyId], 'purple');
      const state = useWorkspaceStore.getState();
      expect(state.blocks['demo-note'].color).toBe('purple');
      expect(state.blocks['demo-code'].color).toBe('purple');
      expect(state.blocks[stickyId]).not.toHaveProperty('color');

      useWorkspaceStore.getState().setBlocksColor(group, undefined);
      expect(
        useWorkspaceStore.getState().blocks['demo-note'],
      ).not.toHaveProperty('color');
    });

    it('restacks a group to the front or back, keeping its own order', () => {
      useWorkspaceStore
        .getState()
        .restackBlocks(['demo-note', 'demo-link'], 'front');
      let z = (id: string) => useWorkspaceStore.getState().blocks[id].zIndex;
      expect([
        z('demo-code'),
        z('demo-task'),
        z('demo-note'),
        z('demo-link'),
      ]).toEqual([1, 2, 3, 4]);

      useWorkspaceStore
        .getState()
        .restackBlocks(['demo-link', 'demo-task'], 'back');
      z = (id: string) => useWorkspaceStore.getState().blocks[id].zIndex;
      expect([
        z('demo-task'),
        z('demo-link'),
        z('demo-code'),
        z('demo-note'),
      ]).toEqual([1, 2, 3, 4]);
    });

    it('tidies a group into a grid as one undo step', () => {
      useWorkspaceStore
        .getState()
        .tidyBlocks(['demo-note', 'demo-link', 'demo-code', 'demo-task']);
      const state = useWorkspaceStore.getState();
      expect(state.past).toHaveLength(1);
      // Reading order: link (y 160) and note (y 170) form the first row.
      expect(state.blocks['demo-link']).toMatchObject({ x: 192, y: 168 });
      expect(state.blocks['demo-note']).toMatchObject({ x: 192 + 336, y: 168 });
    });
  });

  describe('folders', () => {
    const cards = ['demo-note', 'demo-code'];

    function newFolder() {
      return useWorkspaceStore
        .getState()
        .moveToFolder(cards, { name: ' Launch week ' })!;
    }

    it('moves cards into a new folder where they were, as one undo step', () => {
      useWorkspaceStore.getState().selectBlocks(cards);
      const folderId = newFolder();
      const state = useWorkspaceStore.getState();
      // Note is at (180, 170), code at (560, 390).
      expect(state.blocks[folderId]).toMatchObject({
        type: 'folder',
        title: 'Launch week',
        x: 180,
        y: 170,
        zIndex: 5,
      });
      expect(state.blocks['demo-note'].folderId).toBe(folderId);
      expect(state.blocks['demo-code'].folderId).toBe(folderId);
      expect(state.selectedIds.size).toBe(0);
      expect(state.past).toHaveLength(1);

      state.undo();
      const undone = useWorkspaceStore.getState();
      expect(undone.blocks[folderId]).toBeUndefined();
      expect(undone.blocks['demo-note']).not.toHaveProperty('folderId');
    });

    it('adds to an existing folder and never nests folders', () => {
      const folderId = newFolder();
      const again = useWorkspaceStore
        .getState()
        .moveToFolder(['demo-link', folderId], { folderId });
      const state = useWorkspaceStore.getState();
      expect(again).toBe(folderId);
      expect(state.blocks['demo-link'].folderId).toBe(folderId);
      expect(state.blocks[folderId]).not.toHaveProperty('folderId');
      expect(
        useWorkspaceStore.getState().moveToFolder([folderId], { name: 'x' }),
      ).toBeNull();
    });

    it('keeps cards in a folder out of the selection', () => {
      newFolder();
      useWorkspaceStore.getState().selectBlocks([...cards, 'demo-link']);
      expect(useWorkspaceStore.getState().selectedIds).toEqual(
        new Set(['demo-link']),
      );
    });

    it('takes a card out at a point, or beside its folder clear of others', () => {
      const folderId = newFolder();
      useWorkspaceStore.getState().takeOutOfFolder('demo-note', {
        x: 48,
        y: 72,
      });
      let state = useWorkspaceStore.getState();
      expect(state.blocks['demo-note']).toMatchObject({ x: 48, y: 72 });
      expect(state.blocks['demo-note']).not.toHaveProperty('folderId');

      // The folder is 280 wide at x 180, so the spot beside it starts at 480.
      // The link card isn't there, so the code card lands at the folder's top.
      useWorkspaceStore.getState().takeOutOfFolder('demo-code');
      state = useWorkspaceStore.getState();
      expect(state.blocks['demo-code']).toMatchObject({ x: 480, y: 168 });
      expect(state.blocks['demo-code'].zIndex).toBeGreaterThan(
        state.blocks[folderId].zIndex,
      );
    });

    it('deleting a folder keeps its cards by default, laid out where it was', () => {
      const folderId = newFolder();
      useWorkspaceStore.getState().deleteBlocks([folderId]);
      const state = useWorkspaceStore.getState();
      expect(state.blocks[folderId]).toBeUndefined();
      expect(state.blocks['demo-note']).not.toHaveProperty('folderId');
      expect(state.blocks['demo-code']).not.toHaveProperty('folderId');
      // Laid out from the folder's left edge, moved down clear of the link
      // card that the two-column grid would otherwise cover.
      const note = state.blocks['demo-note'];
      const code = state.blocks['demo-code'];
      expect(note.x).toBe(192);
      expect(note.y).toBe(code.y);
      for (const card of [note, code]) {
        for (const other of [
          state.blocks['demo-link'],
          state.blocks['demo-task'],
        ]) {
          expect(rectsIntersect(card, other)).toBe(false);
        }
      }
      expect(state.past).toHaveLength(2);
    });

    it('can delete a folder with everything in it, and undo brings it back', () => {
      const folderId = newFolder();
      useWorkspaceStore
        .getState()
        .deleteBlocks([folderId], { folderContents: 'delete' });
      let state = useWorkspaceStore.getState();
      expect(Object.keys(state.blocks)).toEqual(['demo-link', 'demo-task']);

      state.undo();
      state = useWorkspaceStore.getState();
      expect(state.blocks[folderId]).toBeDefined();
      expect(state.blocks['demo-note'].folderId).toBe(folderId);
    });

    it('reorders a folder by swapping stacking order, as one undo step', () => {
      const folderId = useWorkspaceStore
        .getState()
        .moveToFolder(['demo-note', 'demo-code', 'demo-link'], {
          name: 'Launch',
        })!;
      const order = () =>
        folderMembers(useWorkspaceStore.getState().blocks, folderId)
          .sort((a, b) => a.zIndex - b.zIndex)
          .map((block) => block.id);
      const before = order();
      const zIndexes = before.map(
        (id) => useWorkspaceStore.getState().blocks[id].zIndex,
      );
      const past = useWorkspaceStore.getState().past.length;

      const reversed = [...before].reverse();
      useWorkspaceStore.getState().reorderFolder(folderId, reversed);

      expect(order()).toEqual(reversed);
      // The same stacking values, handed out in the new order.
      expect(
        reversed.map((id) => useWorkspaceStore.getState().blocks[id].zIndex),
      ).toEqual(zIndexes);
      expect(useWorkspaceStore.getState().past.length).toBe(past + 1);

      // The same order again changes nothing.
      useWorkspaceStore.getState().reorderFolder(folderId, reversed);
      expect(useWorkspaceStore.getState().past.length).toBe(past + 1);

      useWorkspaceStore.getState().undo();
      expect(order()).toEqual(before);
    });

    it('duplicating a folder copies the cards inside it', () => {
      const folderId = newFolder();
      const copyId = useWorkspaceStore.getState().duplicateBlock(folderId)!;
      const state = useWorkspaceStore.getState();
      const copied = Object.values(state.blocks).filter(
        (block) => block.folderId === copyId,
      );
      expect(state.blocks[copyId]).toMatchObject({
        type: 'folder',
        title: 'Launch week',
      });
      expect(copied.map((block) => block.type).sort()).toEqual([
        'code',
        'note',
      ]);
      expect(copied.every((block) => !cards.includes(block.id))).toBe(true);
    });
  });
});
