import { CanvasView } from '@/canvas/canvas-view';
import { useShallow } from 'zustand/react/shallow';
import { useBlockActions } from '@/canvas/hooks/use-block-actions';
import { useBlockDrag } from '@/canvas/hooks/use-block-drag';
import { useBlockResize } from '@/canvas/hooks/use-block-resize';
import { useCanvasToolShortcuts } from '@/canvas/hooks/use-canvas-tool-shortcuts';
import { useCanvasViewport } from '@/canvas/hooks/use-canvas-viewport';
import { rectIntersectsViewport } from '@/canvas/geometry';
import { OffscreenHint } from '@/canvas/offscreen-hint';
import { SearchDialog } from '@/canvas/search-dialog';
import { SelectionBar } from '@/canvas/selection-bar';
import { TagFilterBar } from '@/canvas/tag-filter-bar';
import { classifyPastedText } from '@/canvas/smart-paste';
import { ZoomControls } from '@/canvas/zoom-controls';
import { WorkspaceEmptyState } from '@/canvas/workspace-empty-state';
import {
  selectActiveTool,
  useCanvasToolStore,
} from '@/stores/canvas-tool-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

type CanvasControllerProps = {
  createBlock: (
    type: BlockType,
    options?: { content?: BlockContent; edit?: 'title' | 'body' | 'none' },
  ) => string;
};

export function CanvasController({ createBlock }: CanvasControllerProps) {
  const blockIds = useWorkspaceStore(
    useShallow((state) => Object.keys(state.blocks)),
  );
  const draggingBlockId = useWorkspaceStore((state) => state.draggingBlockId);
  // Counts cards only when none of them is visible; otherwise 0.
  const offscreenCount = useWorkspaceStore((state) => {
    const blocks = Object.values(state.blocks);
    const { canvasSize, viewport } = state;
    if (blocks.length === 0 || canvasSize.width === 0) return 0;
    return blocks.some((block) =>
      rectIntersectsViewport(block, viewport, canvasSize),
    )
      ? 0
      : blocks.length;
  });
  const {
    beginCanvasInteraction,
    canvasViewProps,
    fitToContent,
    focusBlock,
    zoomControlsProps,
  } = useCanvasViewport();
  const blockDrag = useBlockDrag(beginCanvasInteraction);
  const blockResize = useBlockResize(beginCanvasInteraction);
  const blockActions = useBlockActions(createBlock);
  const handActive = useCanvasToolStore(
    (state) => selectActiveTool(state) === 'hand',
  );
  useCanvasToolShortcuts();

  // Search picked a card: select it, lift it, centre it and ring it.
  function jumpToBlock(id: string) {
    const store = useWorkspaceStore.getState();
    if (!store.blocks[id]) return;
    store.setEditingBlockId(null);
    store.setTitleEditingBlockId(null);
    store.selectBlock(id);
    store.bringToFront(id, { history: false });
    focusBlock(id);
    useCanvasToolStore.getState().flashBlock(id);
  }

  function handlePaste(event: ClipboardEvent<HTMLElement>) {
    if (
      event.target instanceof Element &&
      event.target.closest('input,textarea,select,[contenteditable="true"]')
    )
      return;
    const result = classifyPastedText(
      event.clipboardData.getData('text/plain'),
    );
    if (!result) return;
    event.preventDefault();
    createBlock(result.type, { content: result.content, edit: 'body' });
  }

  return (
    <>
      <CanvasView
        {...canvasViewProps}
        blockActions={blockActions}
        blockDrag={blockDrag}
        blockIds={blockIds}
        blockResize={blockResize}
        draggingBlockId={draggingBlockId}
        handActive={handActive}
        onPaste={handlePaste}
      />
      {blockIds.length === 0 ? (
        <WorkspaceEmptyState onCreateNote={() => createBlock('note')} />
      ) : null}
      {offscreenCount > 0 ? (
        <OffscreenHint count={offscreenCount} onShowAll={fitToContent} />
      ) : null}
      <ZoomControls {...zoomControlsProps} />
      <SearchDialog onJump={jumpToBlock} />
      <TagFilterBar />
      <SelectionBar
        onColor={blockActions.colorSelection}
        onDelete={blockActions.deleteSelection}
        onDuplicate={blockActions.duplicateSelection}
        onTidy={blockActions.tidySelection}
      />
    </>
  );
}
import type { ClipboardEvent } from 'react';

import type { BlockContent, BlockType } from '@/blocks/types';
