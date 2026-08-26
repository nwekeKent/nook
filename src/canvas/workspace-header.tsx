import { ArrowClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowClockwise';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise';
import { DownloadSimpleIcon } from '@phosphor-icons/react/dist/csr/DownloadSimple';
import { GearSixIcon } from '@phosphor-icons/react/dist/csr/GearSix';
import { KeyboardIcon } from '@phosphor-icons/react/dist/csr/Keyboard';
import { UploadSimpleIcon } from '@phosphor-icons/react/dist/csr/UploadSimple';

import { ToolButton } from '@/canvas/tool-button';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function WorkspaceHeader() {
  return (
    <header className="pointer-events-none absolute inset-x-4 top-4 z-20 flex items-center justify-between gap-4">
      <div className="bg-popover/95 ring-foreground/10 pointer-events-auto flex h-11 items-center gap-3 rounded-xl px-3.5 shadow-[0_8px_24px_rgb(31_35_31/0.08)] ring-1 backdrop-blur-sm">
        <span className="text-foreground text-[15px] font-semibold tracking-[-0.03em]">
          nook
        </span>
        <span aria-hidden="true" className="bg-border h-4 w-px" />
        <span className="text-muted-foreground flex items-center gap-2 text-[11px] font-medium">
          <span className="bg-foreground/35 size-1.5 rounded-full" />
          Local preview
        </span>
      </div>

      <div className="bg-popover/95 ring-foreground/10 pointer-events-auto flex h-11 items-center gap-0.5 rounded-xl p-1 shadow-[0_8px_24px_rgb(31_35_31/0.08)] ring-1 backdrop-blur-sm">
        <ToolButton disabled label="Undo">
          <ArrowCounterClockwiseIcon />
        </ToolButton>
        <ToolButton disabled label="Redo">
          <ArrowClockwiseIcon />
        </ToolButton>
        <span aria-hidden="true" className="bg-border mx-1 h-4 w-px" />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                aria-label="Workspace options"
                size="icon"
                variant="ghost"
              />
            }
          >
            <GearSixIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="bottom" sideOffset={8}>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Workspace</DropdownMenuLabel>
              <DropdownMenuItem disabled>
                <DownloadSimpleIcon />
                Export backup
              </DropdownMenuItem>
              <DropdownMenuItem disabled>
                <UploadSimpleIcon />
                Restore backup
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem disabled>
                <KeyboardIcon />
                Keyboard shortcuts
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
