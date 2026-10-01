import { HugeiconsIcon } from '@hugeicons/react';
import { PlusIcon } from '@hugeicons/core-free-icons';

import { blockRegistry } from '@/blocks/block-registry';
import type { BlockType } from '@/blocks/types';
import { ToolButton } from '@/canvas/tool-button';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const toolbarItems = (Object.keys(blockRegistry) as BlockType[]).map((type) => {
  const definition = blockRegistry[type];
  return {
    type,
    label: definition.label,
    description: definition.description,
    icon: definition.icon,
  };
});

type CanvasToolbarProps = {
  onCreateBlock: (type: BlockType) => void;
};

export function CanvasToolbar({ onCreateBlock }: CanvasToolbarProps) {
  return (
    <aside
      aria-label="Canvas tools"
      className="bg-popover/95 ring-foreground/10 pointer-events-auto absolute bottom-3 left-3 z-20 flex flex-row items-center gap-0.5 rounded-[20px] p-1.5 shadow-[0_12px_34px_rgb(31_35_31/0.11)] ring-1 backdrop-blur-sm lg:top-1/2 lg:bottom-auto lg:left-4 lg:-translate-y-1/2 lg:flex-col"
    >
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button aria-label="Add a block" size="icon" />}
        >
          <HugeiconsIcon icon={PlusIcon} strokeWidth={2.5} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" side="right" sideOffset={10}>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Add a block</DropdownMenuLabel>
            {toolbarItems.map(
              ({ type, description, icon, label }) => (
                <DropdownMenuItem
                  key={type}
                  onClick={() => onCreateBlock(type)}
                >
                  <span className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
                    <HugeiconsIcon icon={icon} size={16} strokeWidth={2.5} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium">
                      {label}
                    </span>
                    <span className="text-muted-foreground block text-[11px]">
                      {description}
                    </span>
                  </span>
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <span
        aria-hidden="true"
        className="bg-border mx-1 h-5 w-px lg:my-1 lg:h-px lg:w-5"
      />
      <div className="flex items-center gap-0.5 lg:flex-col">
        {toolbarItems.map(({ type, icon, label }) => (
          <ToolButton
            key={type}
            label={`New ${label.toLowerCase()}`}
            onClick={() => onCreateBlock(type)}
            tooltipSide="right"
          >
            <HugeiconsIcon icon={icon} />
          </ToolButton>
        ))}
      </div>
    </aside>
  );
}
