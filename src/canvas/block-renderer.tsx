import { memo } from 'react';

import { blockRegistry, pastelInk } from '@/blocks/block-registry';
import { cardPalette } from '@/blocks/card-meta';
import type { Block, BlockBodyRuntime } from '@/blocks/types';
import type { CardArrangeActions, CardPress } from '@/canvas/card-actions-menu';
import { CardShell } from '@/canvas/card-shell';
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

// A chosen colour repaints the card in that pastel. Code cards keep their
// dark body, so only the header and border take the colour.
function cardSurfaces(block: Block) {
  const surface = blockRegistry[block.type].surface;
  if (!block.color) return { surface };
  const palette = cardPalette[block.color];
  if (block.type === 'code') {
    return {
      surface: { ...surface, '--card-border': palette.border },
      headerSurface: {
        ...pastelInk,
        '--card-header': palette.header,
        '--card-accent': '#3b5bb5',
        '--card-accent-soft': '#e8edfa',
      },
    };
  }
  return {
    surface: {
      ...surface,
      ...pastelInk,
      '--card': palette.card,
      '--card-header': palette.header,
      '--card-border': palette.border,
    },
  };
}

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
      selected={selected}
      getResizeHandleProps={getResizeHandleProps}
      resizing={resizing}
      titleEditing={titleEditing}
    >
      <Body autoFocus={autoFocus} block={block} runtime={bodyRuntime} />
    </CardShell>
  );
});
