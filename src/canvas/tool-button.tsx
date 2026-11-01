import type { ComponentProps, ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

type ToolButtonProps = ComponentProps<typeof Button> & {
  label: string;
  shortcut?: string;
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left';
  children: ReactNode;
};

export function ToolButton({
  label,
  shortcut,
  tooltipSide = 'bottom',
  children,
  ...props
}: ToolButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button aria-label={label} size="icon" variant="ghost" {...props} />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>
        {label}
        {shortcut ? (
          <kbd className="text-muted-foreground ml-2 font-mono text-[11px]">
            {shortcut}
          </kbd>
        ) : null}
      </TooltipContent>
    </Tooltip>
  );
}
