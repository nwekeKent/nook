import { blockRegistry } from '@/blocks/block-registry';
import type { Block } from '@/blocks/types';
import { CardShell } from '@/canvas/card-shell';
import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';

type BlockRendererProps = {
  block: Block;
} & BlockDragProps;

export function BlockRenderer({
  block,
  selected,
  dragging,
  onHeaderPointerCancel,
  onHeaderPointerDown,
  onHeaderPointerMove,
  onHeaderPointerUp,
}: BlockRendererProps) {
  const definition = blockRegistry[block.type];
  const Body = definition.body;

  return (
    <CardShell
      block={block}
      icon={definition.icon}
      label={definition.label}
      dragging={dragging}
      onHeaderPointerCancel={onHeaderPointerCancel}
      onHeaderPointerDown={onHeaderPointerDown}
      onHeaderPointerMove={onHeaderPointerMove}
      onHeaderPointerUp={onHeaderPointerUp}
      selected={selected}
    >
      <Body block={block} />
    </CardShell>
  );
}
