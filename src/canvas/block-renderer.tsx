import { memo } from 'react';

import { blockRegistry } from '@/blocks/block-registry';
import type { Block, BlockBodyRuntime } from '@/blocks/types';
import type { CardArrangeActions, CardPress } from '@/canvas/card-actions-menu';
import { CardShell } from '@/canvas/card-shell';
import { cardSurfaces } from '@/canvas/card-surfaces';
import type { CardTagsRuntime } from '@/canvas/card-tags';
import { StickyShell } from '@/canvas/sticky-shell';
import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';
import type { BlockResizeProps } from '@/canvas/hooks/use-block-resize';

const noTags: CardTagsRuntime = {
  editing: false,
  onChange: () => {},
  onStopEditing: () => {},
  onPickTag: () => {},
};

type BlockRendererProps = {
  block: Block;
  bodyRuntime: BlockBodyRuntime;
  autoFocus?: boolean;
  onActivate?: (press: CardPress) => void;
  onEdit: () => void;
  onDelete: () => void;
  arrange: CardArrangeActions;
  tags?: CardTagsRuntime;
  dimmed?: boolean;
  titleEditing?: boolean;
  onTitleEdit?: () => void;
  onTitleCommit?: (title: string) => void;
  onTitleSubmit?: (title: string) => void;
  onTitleCancel?: () => void;
  selected?: boolean;
  // Selected along with other cards: ringed, but without handles or menus.
  inGroup?: boolean;
  dropTarget?: boolean;
  dragging?: boolean;
} & BlockDragProps &
  Partial<BlockResizeProps>;

export const BlockRenderer = memo(function BlockRenderer({
  block,
  bodyRuntime,
  autoFocus = false,
  onActivate,
  onEdit,
  onDelete,
  arrange,
  tags = noTags,
  dimmed = false,
  titleEditing,
  onTitleEdit = () => {},
  onTitleCommit = () => {},
  onTitleSubmit = () => {},
  onTitleCancel = () => {},
  selected,
  inGroup,
  dropTarget,
  dragging,
  onHeaderLostPointerCapture,
  onHeaderPointerCancel,
  onHeaderPointerDown,
  onHeaderPointerMove,
  onHeaderPointerUp,
  getResizeHandleProps,
  resizing,
}: BlockRendererProps) {
  const definition = blockRegistry[block.type];
  const Body = definition.body;

  if (block.type === 'sticky') {
    return (
      <StickyShell
        arrange={arrange}
        dimmed={dimmed}
        tags={tags}
        block={block}
        dragging={dragging}
        editing={bodyRuntime.editing}
        getResizeHandleProps={getResizeHandleProps}
        onActivate={onActivate}
        onDelete={onDelete}
        onEdit={onEdit}
        onHeaderLostPointerCapture={onHeaderLostPointerCapture}
        onHeaderPointerCancel={onHeaderPointerCancel}
        onHeaderPointerDown={onHeaderPointerDown}
        onHeaderPointerMove={onHeaderPointerMove}
        onHeaderPointerUp={onHeaderPointerUp}
        onRecolor={(color) =>
          bodyRuntime.commitContent('sticky', { ...block.content, color })
        }
        resizing={resizing}
        inGroup={inGroup}
        selected={selected}
      >
        <Body autoFocus={autoFocus} block={block} runtime={bodyRuntime} />
      </StickyShell>
    );
  }

  return (
    <CardShell
      arrange={arrange}
      block={block}
      accent={definition.accent}
      {...cardSurfaces(block)}
      dimmed={dimmed}
      tags={tags}
      icon={definition.icon}
      label={definition.label}
      dragging={dragging}
      onActivate={onActivate}
      onDelete={onDelete}
      onEdit={onEdit}
      opens={block.type === 'folder'}
      stacked={block.type === 'folder'}
      count={bodyRuntime.folder?.items.length}
      onTitleCancel={onTitleCancel}
      onTitleCommit={onTitleCommit}
      onTitleEdit={onTitleEdit}
      onTitleSubmit={onTitleSubmit}
      onHeaderLostPointerCapture={onHeaderLostPointerCapture}
      onHeaderPointerCancel={onHeaderPointerCancel}
      onHeaderPointerDown={onHeaderPointerDown}
      onHeaderPointerMove={onHeaderPointerMove}
      onHeaderPointerUp={onHeaderPointerUp}
      inGroup={inGroup}
      dropTarget={dropTarget}
      selected={selected}
      getResizeHandleProps={getResizeHandleProps}
      resizing={resizing}
      titleEditing={titleEditing}
    >
      <Body autoFocus={autoFocus} block={block} runtime={bodyRuntime} />
    </CardShell>
  );
});
