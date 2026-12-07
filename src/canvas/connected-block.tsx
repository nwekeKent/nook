import { memo, useRef } from 'react';

import type { BlockBodyRuntime } from '@/blocks/types';
import { BlockRenderer } from '@/canvas/block-renderer';
import type { useBlockActions } from '@/canvas/hooks/use-block-actions';
import type { useBlockDrag } from '@/canvas/hooks/use-block-drag';
import type { useBlockResize } from '@/canvas/hooks/use-block-resize';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

type ConnectedBlockProps = {
  blockActions: ReturnType<typeof useBlockActions>;
  blockDrag: ReturnType<typeof useBlockDrag>;
  blockId: string;
  blockResize: ReturnType<typeof useBlockResize>;
};

export const ConnectedBlock = memo(function ConnectedBlock({
  blockActions,
  blockDrag,
  blockId,
  blockResize,
}: ConnectedBlockProps) {
  const block = useWorkspaceStore((state) => state.blocks[blockId]);
  const selected = useWorkspaceStore((state) => state.selectedIds.has(blockId));
  const groupSelected = useWorkspaceStore(
    (state) => state.selectedIds.size > 1,
  );
  const dragging = useWorkspaceStore(
    (state) => state.draggingBlockId === blockId,
  );
  const editing = useWorkspaceStore(
    (state) => state.editingBlockId === blockId,
  );
  const titleEditing = useWorkspaceStore(
    (state) => state.titleEditingBlockId === blockId,
  );
  const tagsEditing = useCanvasToolStore(
    (state) => state.tagEditingBlockId === blockId,
  );
  const tagFilter = useCanvasToolStore((state) => state.tagFilter);

  // Keep the last known record so the exit animation can still render after
  // the block has been removed from the store.
  const lastBlockRef = useRef(block);
  if (block) lastBlockRef.current = block;
  const renderBlock = block ?? lastBlockRef.current;

  if (!renderBlock) return null;

  const id = renderBlock.id;
  const bodyRuntime: BlockBodyRuntime = {
    editing,
    startEditing: () => {
      const store = useWorkspaceStore.getState();
      store.selectBlock(id);
      store.setEditingBlockId(id);
    },
    stopEditing: () => {
      const store = useWorkspaceStore.getState();
      if (store.editingBlockId === id) store.setEditingBlockId(null);
    },
    getBlock: () => useWorkspaceStore.getState().blocks[id],
    commitContent: (type, content) =>
      useWorkspaceStore.getState().updateBlockContent(id, type, content),
    resizeHeight: (height) =>
      useWorkspaceStore
        .getState()
        .resizeBlock(id, { height }, { history: false }),
  };

  return (
    <BlockRenderer
      arrange={{
        onDuplicate: () => blockActions.duplicateBlock(id),
        onBringToFront: () => blockActions.bringToFront(id),
        onSendToBack: () => blockActions.sendToBack(id),
        onEditTags: () => blockActions.editTags(id),
        color:
          renderBlock.type === 'sticky'
            ? undefined
            : {
                value: renderBlock.color,
                onChange: (color) =>
                  useWorkspaceStore.getState().setBlockColor(id, color),
              },
      }}
      dimmed={
        tagFilter !== null && !(renderBlock.tags ?? []).includes(tagFilter)
      }
      tags={{
        editing: tagsEditing,
        onChange: (tags) => useWorkspaceStore.getState().setBlockTags(id, tags),
        onStopEditing: () => {
          const tools = useCanvasToolStore.getState();
          if (tools.tagEditingBlockId === id) tools.setTagEditingBlockId(null);
        },
        onPickTag: (tag) => useCanvasToolStore.getState().setTagFilter(tag),
      }}
      autoFocus={editing}
      block={renderBlock}
      bodyRuntime={bodyRuntime}
      dragging={dragging}
      onActivate={({ shiftKey, onHandle }) => {
        // Any press inside a card selects it and lifts it above the cards that
        // overlap it, so its controls stay reachable.
        const store = useWorkspaceStore.getState();
        if (shiftKey) {
          store.toggleSelection(id);
          return;
        }
        const inGroup = store.selectedIds.size > 1 && store.selectedIds.has(id);
        if (
          !(inGroup && onHandle) &&
          !(store.selectedIds.size === 1 && store.selectedIds.has(id))
        ) {
          store.selectBlock(id);
        }
        store.bringToFront(id, { history: false });
      }}
      onDelete={() => blockActions.deleteBlock(id)}
      onEdit={() => blockActions.editBlock(id)}
      onTitleCancel={() => blockActions.cancelTitleEdit()}
      onTitleCommit={(title) => blockActions.commitTitle(id, title)}
      onTitleEdit={() => blockActions.editTitle(id)}
      onTitleSubmit={(title) => blockActions.submitTitle(id, title)}
      inGroup={selected && groupSelected}
      selected={selected && !groupSelected}
      {...blockDrag.getBlockDragProps(id)}
      {...blockResize.getBlockResizeProps(id)}
      titleEditing={titleEditing}
    />
  );
});
