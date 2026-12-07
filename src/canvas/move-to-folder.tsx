import { useId, useState, type FormEvent } from 'react';
import { Popover } from '@base-ui/react/popover';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  Folder01Icon,
  FolderAddIcon,
} from '@hugeicons/core-free-icons';

import { useFolderList } from '@/canvas/hooks/use-folder-list';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type MoveToFolderProps = {
  // How many selected cards can go in a folder (folders themselves can't).
  count: number;
  triggerClassName: string;
  onMove: (target: { folderId: string } | { name: string }) => void;
};

const rowClassName =
  'flex h-[38px] w-full items-center gap-2.5 rounded-[9px] px-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent-brand';

// "Move to folder" in the selection bar: start a new folder, or pick one.
export function MoveToFolder({
  count,
  triggerClassName,
  onMove,
}: MoveToFolderProps) {
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('New folder');
  const folders = useFolderList();
  // With no folders yet, naming a new one is the only choice.
  const naming = creating || folders.length === 0;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setCreating(false);
      setName('New folder');
    }
  }

  function move(target: { folderId: string } | { name: string }) {
    setOpen(false);
    onMove(target);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    move({ name: name.trim() || 'New folder' });
  }

  return (
    <Popover.Root onOpenChange={handleOpenChange} open={open}>
      <Popover.Trigger className={triggerClassName} disabled={count === 0}>
        <HugeiconsIcon icon={FolderAddIcon} size={16} />
        Move to folder
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          className="isolate z-50 outline-none"
          side="top"
          sideOffset={8}
        >
          <Popover.Popup
            className="surface-popup text-popover-foreground w-[280px] origin-(--transform-origin) rounded-2xl p-2 text-[13px] transition-[scale,opacity] duration-100 ease-out outline-none data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:scale-[0.97] data-starting-style:opacity-0"
            data-move-to-folder
          >
            <Popover.Title className="text-muted-foreground px-2.5 pt-2 pb-1.5 text-[11px] font-semibold">
              Move {count} {count === 1 ? 'card' : 'cards'} to
            </Popover.Title>
            <button
              aria-expanded={naming}
              className={cn(
                rowClassName,
                'bg-accent-brand-soft text-accent-brand font-semibold',
              )}
              onClick={() => setCreating(true)}
              type="button"
            >
              <HugeiconsIcon icon={Add01Icon} size={16} />
              New folder
            </button>
            {naming ? (
              <form className="mx-1 my-1.5" id={formId} onSubmit={handleSubmit}>
                <input
                  aria-label="Folder name"
                  autoFocus
                  className="border-accent-brand h-9 w-full rounded-[9px] border bg-transparent px-2.5 text-[13px] outline-none"
                  onChange={(event) => setName(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && folders.length > 0) {
                      event.preventDefault();
                      event.stopPropagation();
                      setCreating(false);
                    }
                  }}
                  value={name}
                />
              </form>
            ) : null}
            {folders.length > 0 ? (
              <>
                <div className="bg-border mx-0.5 my-1.5 h-px" />
                <p className="text-muted-foreground px-2.5 py-1 text-[11px] font-semibold">
                  Existing
                </p>
                <ul aria-label="Folders" className="flex flex-col">
                  {folders.map(({ id, title, inside }) => (
                    <li key={id}>
                      <button
                        className={cn(rowClassName, 'hover:bg-muted')}
                        onClick={() => move({ folderId: id })}
                        type="button"
                      >
                        <HugeiconsIcon
                          className="text-muted-foreground shrink-0"
                          icon={Folder01Icon}
                          size={16}
                        />
                        <span className="min-w-0 flex-1 truncate">{title}</span>
                        <span
                          aria-hidden="true"
                          className="text-muted-foreground text-[11px] tabular-nums"
                        >
                          {inside}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {naming ? (
              <div className="flex justify-end gap-1.5 px-1 pt-2 pb-0.5">
                <Button
                  className="text-muted-foreground h-8 rounded-[9px] px-3 text-[12px]"
                  onClick={() =>
                    folders.length > 0 ? setCreating(false) : setOpen(false)
                  }
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  Cancel
                </Button>
                <Button
                  className="bg-accent-brand text-accent-brand-foreground hover:bg-accent-brand/90 h-8 rounded-[9px] px-3.5 text-[12px] font-semibold"
                  form={formId}
                  size="sm"
                  type="submit"
                >
                  Create folder
                </Button>
              </div>
            ) : null}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
