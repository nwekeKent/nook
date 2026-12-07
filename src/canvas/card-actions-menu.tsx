import { HugeiconsIcon } from '@hugeicons/react';
import {
  Copy01Icon,
  LayerBringToFrontIcon,
  LayerSendToBackIcon,
  MoreHorizontalIcon,
} from '@hugeicons/core-free-icons';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export type CardArrangeActions = {
  onDuplicate: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
};

type CardActionsMenuProps = CardArrangeActions & {
  className?: string;
};

function Shortcut({ keys }: { keys: string }) {
  return (
    <kbd className="text-muted-foreground ml-auto pl-4 font-mono text-[11px]">
      {keys}
    </kbd>
  );
}

// The "more" menu on a card: actions that don't earn a button of their own.
export function CardActionsMenu({
  className,
  onDuplicate,
  onBringToFront,
  onSendToBack,
}: CardActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label="More actions"
            className={cn(
              'size-7 rounded-md transition-transform duration-150 ease-out hover:scale-110 hover:bg-transparent active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100',
              className,
            )}
            size="icon"
            variant="ghost"
          />
        }
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} size={16} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="bottom" sideOffset={6}>
        <DropdownMenuItem onClick={onDuplicate}>
          <HugeiconsIcon icon={Copy01Icon} />
          Duplicate
          <Shortcut keys="⌘D" />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onBringToFront}>
          <HugeiconsIcon icon={LayerBringToFrontIcon} />
          Bring to front
          <Shortcut keys="⌘]" />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onSendToBack}>
          <HugeiconsIcon icon={LayerSendToBackIcon} />
          Send to back
          <Shortcut keys="⌘[" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
