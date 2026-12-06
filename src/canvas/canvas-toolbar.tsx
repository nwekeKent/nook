import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Cursor01Icon, HandIcon } from '@hugeicons/core-free-icons';

import { blockRegistry } from '@/blocks/block-registry';
import type { BlockType } from '@/blocks/types';
import { creationShortcuts } from '@/canvas/hooks/use-block-actions';
import { ToolButton } from '@/canvas/tool-button';
import {
  selectActiveTool,
  useCanvasToolStore,
  type CanvasTool,
} from '@/stores/canvas-tool-store';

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

const tools: Array<{
  tool: CanvasTool;
  label: string;
  icon: IconSvgElement;
  shortcut: string;
}> = [
  { tool: 'select', label: 'Select', icon: Cursor01Icon, shortcut: 'V' },
  { tool: 'hand', label: 'Hand', icon: HandIcon, shortcut: 'H · hold Space' },
];

type CanvasToolbarProps = {
  onCreateBlock: (type: BlockType) => void;
};

export function CanvasToolbar({ onCreateBlock }: CanvasToolbarProps) {
  const activeTool = useCanvasToolStore(selectActiveTool);
  const setTool = useCanvasToolStore((state) => state.setTool);

  return (
    <aside
      aria-label="Canvas tools"
      className="surface-floating pointer-events-auto absolute bottom-3 left-3 z-20 flex flex-row items-center gap-0.5 p-1.5 lg:top-1/2 lg:bottom-auto lg:left-4 lg:-translate-y-1/2 lg:flex-col"
    >
      {tools.map(({ tool, label, icon, shortcut }) => (
        <ToolButton
          key={tool}
          aria-pressed={activeTool === tool}
          className="aria-pressed:bg-accent-brand-soft aria-pressed:text-accent-brand"
          label={label}
          onClick={() => setTool(tool)}
          shortcut={shortcut}
          tooltipSide="right"
        >
          <HugeiconsIcon icon={icon} />
        </ToolButton>
      ))}
      <span
        aria-hidden="true"
        className="bg-border mx-1 h-5 w-px lg:mx-0 lg:my-1 lg:h-px lg:w-5"
      />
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
