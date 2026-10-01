import type { Meta, StoryObj } from '@storybook/tanstack-react';

import type { ScaleFixtureSize } from '@/test/fixtures/workspace-fixtures';
import { createWorkspaceFixture } from '@/test/fixtures/workspace-fixtures';
import Workspace from '@/components/workspace';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useWorkspaceStore } from '@/stores/workspace-store';

function installFixture(count: ScaleFixtureSize) {
  const fixture = createWorkspaceFixture(count);
  useWorkspaceStore.setState({
    blocks: Object.fromEntries(fixture.map((block) => [block.id, block])),
    viewport: { x: 48, y: 72, zoom: count === 100 ? 0.25 : 0.4 },
    selectedIds: new Set(),
    draggingBlockId: null,
    editingBlockId: null,
    titleEditingBlockId: null,
    past: [],
    future: [],
    historyKey: null,
    historyTimestamp: 0,
  });
}

function ScaleWorkspace() {
  return (
    <TooltipProvider>
      <Workspace />
    </TooltipProvider>
  );
}

const fixtureLoader = (count: ScaleFixtureSize) => () => {
  installFixture(count);
  return {};
};

const meta = {
  title: 'Workspace/Scale Profiling',
  component: ScaleWorkspace,
  parameters: { layout: 'fullscreen' },
  tags: ['!test'],
} satisfies Meta<typeof ScaleWorkspace>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OneHundredBlocks: Story = {
  loaders: [fixtureLoader(100)],
};

export const TwoHundredFiftyBlocks: Story = {
  loaders: [fixtureLoader(250)],
};

export const FiveHundredBlocks: Story = {
  loaders: [fixtureLoader(500)],
};
