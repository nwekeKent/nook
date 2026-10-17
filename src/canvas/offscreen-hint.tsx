import { HugeiconsIcon } from '@hugeicons/react';
import { FitToScreenIcon } from '@hugeicons/core-free-icons';

import { Button } from '@/components/ui/button';

type OffscreenHintProps = {
  count: number;
  onShowAll: () => void;
};

export function OffscreenHint({ count, onShowAll }: OffscreenHintProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-18 z-20 flex justify-center px-3 sm:top-20">
      <div
        className="surface-floating animate-in fade-in slide-in-from-top-1 pointer-events-auto flex items-center gap-3 py-1.5 pr-1.5 pl-3.5 duration-200"
        role="status"
      >
        <p className="text-muted-foreground text-[12px] font-medium">
          {count === 1 ? '1 card is' : `${count} cards are`} out of view
        </p>
        <Button onClick={onShowAll} size="sm" variant="ghost">
          <HugeiconsIcon icon={FitToScreenIcon} />
          Show all
        </Button>
      </div>
    </div>
  );
}
