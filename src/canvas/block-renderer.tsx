import { blockRegistry } from '@/blocks/block-registry';
import type { Block } from '@/blocks/types';
import { CardShell } from '@/canvas/card-shell';
import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';
import type { BlockResizeProps } from '@/canvas/hooks/use-block-resize';

type BlockRendererProps = {
  block: Block;
  autoFocus?: boolean;
  onEdit: () => void;
  onDelete: () => void;
} & BlockDragProps &
  Partial<BlockResizeProps>;

export function BlockRenderer({
  block,
  autoFocus = false,
  onEdit,
  onDelete,
  selected,
  dragging,
  onHeaderPointerCancel,
  onHeaderPointerDown,
  onHeaderPointerMove,
  onHeaderPointerUp,
  getResizeHandleProps,
  resizing,
}: BlockRendererProps) {
  const definition = blockRegistry[block.type];
  const Body = definition.body;

  return (
    <CardShell
      block={block}
      icon={definition.icon}
      label={definition.label}
      dragging={dragging}
      onDelete={onDelete}
      onEdit={onEdit}
      onHeaderPointerCancel={onHeaderPointerCancel}
      onHeaderPointerDown={onHeaderPointerDown}
      onHeaderPointerMove={onHeaderPointerMove}
      onHeaderPointerUp={onHeaderPointerUp}
      selected={selected}
      getResizeHandleProps={getResizeHandleProps}
      resizing={resizing}
    >
      <Body autoFocus={autoFocus} block={block} />
    </CardShell>
  );
}
