import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { BlockRenderer } from '@/canvas/block-renderer';
import type { CardArrangeActions } from '@/canvas/card-actions-menu';
import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';
import type { BlockBodyRuntime } from '@/blocks/types';
import { representativeBlocks as demoBlocks } from '@/test/fixtures/workspace-fixtures';

const noopDragProps: BlockDragProps & {
  onEdit: () => void;
  onDelete: () => void;
  arrange: CardArrangeActions;
} = {
  arrange: {
    onDuplicate: () => {},
    onBringToFront: () => {},
    onSendToBack: () => {},
    onEditTags: () => {},
  },
  onDelete: () => {},
  onEdit: () => {},
  onHeaderLostPointerCapture: () => {},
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
          bodyRuntime={
            {
              editing: false,
              startEditing: () => {},
              stopEditing: () => {},
              getBlock: () => block,
              commitContent: () => {},
              resizeHeight: () => {},
            } satisfies BlockBodyRuntime
          }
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

// Cards fade in on mount; wait so the a11y check doesn't sample mid-animation.
const settleCards: Story['play'] = async () => {
  await new Promise((resolve) => setTimeout(resolve, 600));
};

export const Gallery: Story = { play: settleCards };

export const Dark: Story = {
  play: settleCards,
  globals: { theme: 'dark' },
};
