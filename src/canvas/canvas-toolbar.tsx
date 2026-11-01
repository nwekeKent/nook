import { HugeiconsIcon } from '@hugeicons/react';

import { blockRegistry } from '@/blocks/block-registry';
import type { BlockType } from '@/blocks/types';
import { creationShortcuts } from '@/canvas/hooks/use-block-actions';
import { ToolButton } from '@/canvas/tool-button';

const shortcutByType = Object.fromEntries(
  Object.entries(creationShortcuts).map(([key, type]) => [
    type,
    key.toUpperCase(),
  ]),
) as Partial<Record<BlockType, string>>;

const toolbarItems = (Object.keys(blockRegistry) as BlockType[]).map((type) => {
  const definition = blockRegistry[type];
  return {
    type,
    label: definition.label,
    icon: definition.icon,
    shortcut: shortcutByType[type],
  };
});

type CanvasToolbarProps = {
  onCreateBlock: (type: BlockType) => void;
};

export function CanvasToolbar({ onCreateBlock }: CanvasToolbarProps) {
  return (
    <aside
      aria-label="Canvas tools"
      className="surface-floating pointer-events-auto absolute bottom-3 left-3 z-20 flex flex-row items-center gap-0.5 p-1.5 lg:top-1/2 lg:bottom-auto lg:left-4 lg:-translate-y-1/2 lg:flex-col"
    >
      {toolbarItems.map(({ type, icon, label, shortcut }) => (
        <ToolButton
          key={type}
          label={`New ${label.toLowerCase()}`}
          onClick={() => onCreateBlock(type)}
          shortcut={shortcut}
          tooltipSide="right"
        >
          <HugeiconsIcon icon={icon} />
        </ToolButton>
      ))}
    </aside>
  );
}
