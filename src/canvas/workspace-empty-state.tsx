import { HugeiconsIcon } from '@hugeicons/react';
import { NoteEditIcon } from '@hugeicons/core-free-icons';

import { Button } from '@/components/ui/button';

type WorkspaceEmptyStateProps = {
  onCreateNote: () => void;
};

export function WorkspaceEmptyState({
  onCreateNote,
}: WorkspaceEmptyStateProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center px-6 pb-20 lg:pb-0">
      <section
        aria-labelledby="empty-workspace-title"
        className="animate-in fade-in zoom-in-95 slide-in-from-bottom-2 pointer-events-auto w-full max-w-[22rem] text-center duration-300"
      >
        <div className="border-foreground/15 bg-popover/75 mx-auto mb-5 flex size-12 rotate-2 items-center justify-center rounded-[14px] border border-dashed shadow-[5px_6px_0_var(--canvas-edge)] backdrop-blur-sm">
          <HugeiconsIcon
            icon={NoteEditIcon}
            className="text-muted-foreground -rotate-2"
            size={21}
            strokeWidth={2.5}
          />
        </div>
        <p className="text-muted-foreground mb-2 font-mono text-[10px] font-medium tracking-[0.14em] uppercase">
          0 blocks
        </p>
        <h2
          className="text-foreground text-xl font-semibold tracking-[-0.035em]"
          id="empty-workspace-title"
        >
          Your nook is clear
        </h2>
        <p className="text-muted-foreground mx-auto mt-2 max-w-72 text-[13px] leading-5">
          Start with a note, choose another block from the tools, or paste text
          anywhere on the canvas.
        </p>
        <Button className="mt-5" onClick={onCreateNote}>
          <HugeiconsIcon icon={NoteEditIcon} />
          Create a note
        </Button>
        <p className="text-muted-foreground mt-3 text-[11px]">
          Shortcut: <kbd className="font-mono">Mod Shift N</kbd>
        </p>
      </section>
    </div>
  );
}
