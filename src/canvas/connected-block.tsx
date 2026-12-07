import { memo, useMemo, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { blockRegistry } from '@/blocks/block-registry';
import { matchesTags } from '@/blocks/card-meta';
import { stickyPalette } from '@/blocks/sticky/sticky-colors';

import type { Block, BlockBodyRuntime, FolderItem } from '@/blocks/types';
import { BlockRenderer } from '@/canvas/block-renderer';
import { cardSurfaces } from '@/canvas/card-surfaces';
import { blockDisplayTitle } from '@/canvas/search';
import type { useBlockActions } from '@/canvas/hooks/use-block-actions';
import type { useBlockDrag } from '@/canvas/hooks/use-block-drag';
import type { useBlockResize } from '@/canvas/hooks/use-block-resize';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

const NO_MEMBERS: Block[] = [];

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
  const tagFilters = useCanvasToolStore((state) => state.tagFilters);
  const tagMatch = useCanvasToolStore((state) => state.tagMatch);
  const dropTarget = useCanvasToolStore(
    (state) => state.dropFolderId === blockId,
  );
  // A folder lists its cards, in the order they went in.
  const members = useWorkspaceStore(
    useShallow((state) =>
      state.blocks[blockId]?.type === 'folder'
        ? Object.values(state.blocks)
            .filter((candidate) => candidate.folderId === blockId)
            .sort((a, b) => a.zIndex - b.zIndex)
        : NO_MEMBERS,
    ),
  );
  const folderItems = useMemo<FolderItem[]>(
    () =>
      members.map((member) => ({
        id: member.id,
        title: blockDisplayTitle(member),
        icon: blockRegistry[member.type].icon,
        accent: blockRegistry[member.type].accent,
        surface:
          member.type === 'sticky'
            ? {
                '--card': stickyPalette[member.content.color].paper,
                '--card-foreground': stickyPalette[member.content.color].ink,
                '--card-border': 'rgb(0 0 0 / 0.1)',
              }
            : cardSurfaces(member).surface,
      })),
    [members],
  );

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
    folder:
      renderBlock.type === 'folder'
        ? { items: folderItems, open: () => blockActions.openFolder(id) }
        : undefined,
  };

  return (
    <BlockRenderer
      arrange={{
        onDuplicate: () => blockActions.duplicateBlock(id),
        onBringToFront: () => blockActions.bringToFront(id),
        onSendToBack: () => blockActions.sendToBack(id),
        onEditTags: () => blockActions.editTags(id),
        onMoveToFolder:
          renderBlock.type === 'folder'
            ? undefined
            : (target) =>
                // A new folder starts with its name ready to type.
                blockActions.moveCardsToFolder([id], target, {
                  editName: 'name' in target,
                }),
        color:
          renderBlock.type === 'sticky'
            ? undefined
            : {
                value: renderBlock.color,
                onChange: (color) =>
                  useWorkspaceStore.getState().setBlockColor(id, color),
              },
      }}
      dimmed={!matchesTags(renderBlock.tags, tagFilters, tagMatch)}
      tags={{
        editing: tagsEditing,
        onChange: (tags) => useWorkspaceStore.getState().setBlockTags(id, tags),
        onStopEditing: () => {
          const tools = useCanvasToolStore.getState();
          if (tools.tagEditingBlockId === id) tools.setTagEditingBlockId(null);
        },
        onPickTag: (tag) => useCanvasToolStore.getState().toggleTagFilter(tag),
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
      onEdit={() =>
        renderBlock.type === 'folder'
          ? blockActions.openFolder(id)
          : blockActions.editBlock(id)
      }
      onTitleCancel={() => blockActions.cancelTitleEdit()}
      onTitleCommit={(title) => blockActions.commitTitle(id, title)}
      onTitleEdit={() => blockActions.editTitle(id)}
      onTitleSubmit={(title) => blockActions.submitTitle(id, title)}
      dropTarget={dropTarget}
      inGroup={selected && groupSelected}
      selected={selected && !groupSelected}
      {...blockDrag.getBlockDragProps(id)}
      {...blockResize.getBlockResizeProps(id)}
      titleEditing={titleEditing}
    />
  );
});
