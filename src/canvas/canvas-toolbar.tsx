import { CheckSquareIcon } from '@phosphor-icons/react/dist/csr/CheckSquare';
import { CodeIcon } from '@phosphor-icons/react/dist/csr/Code';
import { LinkSimpleIcon } from '@phosphor-icons/react/dist/csr/LinkSimple';
import { NotePencilIcon } from '@phosphor-icons/react/dist/csr/NotePencil';
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus';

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

const blockTypes = [
  {
    description: 'Capture a thought or explanation',
    icon: NotePencilIcon,
    label: 'Note',
  },
  {
    description: 'Save a highlighted snippet',
    icon: CodeIcon,
    label: 'Code',
  },
  {
    description: 'Keep a useful reference nearby',
    icon: LinkSimpleIcon,
    label: 'Link',
  },
  {
    description: 'Track a short checklist',
    icon: CheckSquareIcon,
    label: 'Task',
  },
];

export function CanvasToolbar() {
  return (
    <aside
      aria-label="Canvas tools"
      className="bg-popover/95 ring-foreground/10 pointer-events-auto absolute top-1/2 left-4 z-20 flex -translate-y-1/2 flex-col items-center gap-0.5 rounded-[20px] p-1.5 shadow-[0_12px_34px_rgb(31_35_31/0.11)] ring-1 backdrop-blur-sm"
    >
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button aria-label="Add a block" size="icon" />}
        >
          <PlusIcon weight="bold" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" side="right" sideOffset={10}>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Add a block</DropdownMenuLabel>
            {blockTypes.map(({ description, icon: IconComponent, label }) => (
              <DropdownMenuItem key={label}>
                <span className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
                  <IconComponent size={16} weight="bold" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium">{label}</span>
                  <span className="text-muted-foreground block text-[11px]">
                    {description}
                  </span>
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <span aria-hidden="true" className="bg-border my-1 h-px w-5" />
      {blockTypes.map(({ icon: IconComponent, label }) => (
        <ToolButton
          key={label}
          label={`New ${label.toLowerCase()}`}
          tooltipSide="right"
        >
          <IconComponent />
        </ToolButton>
      ))}
    </aside>
  );
}
