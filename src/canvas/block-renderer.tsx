import { memo } from 'react';

import { blockRegistry } from '@/blocks/block-registry';
import type { Block, BlockBodyRuntime } from '@/blocks/types';
import type { CardArrangeActions } from '@/canvas/card-actions-menu';
import { CardShell } from '@/canvas/card-shell';
import { StickyShell } from '@/canvas/sticky-shell';
import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';
import type { BlockResizeProps } from '@/canvas/hooks/use-block-resize';

type BlockRendererProps = {
  block: Block;
  bodyRuntime: BlockBodyRuntime;
  autoFocus?: boolean;
  onActivate?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  arrange: CardArrangeActions;
  titleEditing?: boolean;
  onTitleEdit?: () => void;
  onTitleCommit?: (title: string) => void;
  onTitleSubmit?: (title: string) => void;
  onTitleCancel?: () => void;
  selected?: boolean;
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
  titleEditing,
  onTitleEdit = () => {},
  onTitleCommit = () => {},
  onTitleSubmit = () => {},
  onTitleCancel = () => {},
  selected,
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
      surface={definition.surface}
      icon={definition.icon}
      label={definition.label}
      dragging={dragging}
      onActivate={onActivate}
      onDelete={onDelete}
      onEdit={onEdit}
      onTitleCancel={onTitleCancel}
      onTitleCommit={onTitleCommit}
      onTitleEdit={onTitleEdit}
      onTitleSubmit={onTitleSubmit}
      onHeaderLostPointerCapture={onHeaderLostPointerCapture}
      onHeaderPointerCancel={onHeaderPointerCancel}
      onHeaderPointerDown={onHeaderPointerDown}
      onHeaderPointerMove={onHeaderPointerMove}
      onHeaderPointerUp={onHeaderPointerUp}
      selected={selected}
      getResizeHandleProps={getResizeHandleProps}
      resizing={resizing}
      titleEditing={titleEditing}
    >
      <Body autoFocus={autoFocus} block={block} runtime={bodyRuntime} />
    </CardShell>
  );
});
