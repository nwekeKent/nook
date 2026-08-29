import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { BlockRenderer } from '@/canvas/block-renderer';
import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';
import { demoBlocks } from '@/blocks/seed';

const noopDragProps: Omit<BlockDragProps, 'selected'> & {
  onEdit: () => void;
  onDelete: () => void;
} = {
  dragging: false,
  onDelete: () => {},
  onEdit: () => {},
  onHeaderPointerCancel: () => {},
  onHeaderPointerDown: () => {},
  onHeaderPointerMove: () => {},
  onHeaderPointerUp: () => {},
};

function WorkspaceCards() {
  return (
    <div className="canvas-grid bg-canvas relative min-h-screen p-16">
      {demoBlocks.map((block, index) => (
        <BlockRenderer
          key={block.id}
          block={{ ...block, x: 0, y: index * 250 }}
          selected={index === 0}
          {...noopDragProps}
        />
      ))}
    </div>
  );
}

const meta = {
  title: 'Workspace/Block Cards',
  component: WorkspaceCards,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof WorkspaceCards>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Gallery: Story = {};
