import { memo } from 'react';

import type { BlockBodyRuntime } from '@/blocks/types';
import { BlockRenderer } from '@/canvas/block-renderer';
import type { useBlockActions } from '@/canvas/hooks/use-block-actions';
import type { useBlockDrag } from '@/canvas/hooks/use-block-drag';
import type { useBlockResize } from '@/canvas/hooks/use-block-resize';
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
  const dragging = useWorkspaceStore(
    (state) => state.draggingBlockId === blockId,
  );
  const editing = useWorkspaceStore(
    (state) => state.editingBlockId === blockId,
  );
  const titleEditing = useWorkspaceStore(
    (state) => state.titleEditingBlockId === blockId,
  );

  if (!block) return null;

  const bodyRuntime: BlockBodyRuntime = {
    editing,
    startEditing: () => {
      const store = useWorkspaceStore.getState();
      store.selectBlock(block.id);
      store.setEditingBlockId(block.id);
    },
    stopEditing: () => {
      const store = useWorkspaceStore.getState();
      if (store.editingBlockId === block.id) store.setEditingBlockId(null);
    },
    getBlock: () => useWorkspaceStore.getState().blocks[block.id],
    commitContent: (type, content) =>
      useWorkspaceStore.getState().updateBlockContent(block.id, type, content),
    resizeHeight: (height) =>
      useWorkspaceStore
        .getState()
        .resizeBlock(block.id, { height }, { history: false }),
  };

  return (
    <BlockRenderer
      autoFocus={editing}
      block={block}
      bodyRuntime={bodyRuntime}
      dragging={dragging}
      onDelete={() => blockActions.deleteBlock(block.id)}
      onEdit={() => blockActions.editBlock(block.id)}
      onTitleCancel={() => blockActions.cancelTitleEdit()}
      onTitleCommit={(title) => blockActions.commitTitle(block.id, title)}
      onTitleEdit={() => blockActions.editTitle(block.id)}
      onTitleSubmit={(title) => blockActions.submitTitle(block.id, title)}
      selected={selected}
      {...blockDrag.getBlockDragProps(block.id)}
      {...blockResize.getBlockResizeProps(block.id)}
      titleEditing={titleEditing}
    />
  );
});
