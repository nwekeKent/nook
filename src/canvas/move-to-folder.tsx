import { useState, type FormEvent } from 'react';
import { Popover } from '@base-ui/react/popover';
import { HugeiconsIcon } from '@hugeicons/react';
import { Folder01Icon, FolderAddIcon } from '@hugeicons/core-free-icons';
import { useShallow } from 'zustand/react/shallow';

import { Button } from '@/components/ui/button';
import { useWorkspaceStore } from '@/stores/workspace-store';

type MoveToFolderProps = {
  // How many selected cards can go in a folder (folders themselves can't).
  count: number;
  triggerClassName: string;
  onMove: (target: { folderId: string } | { name: string }) => void;
};

// "Move to folder" in the selection bar: name a new folder, or pick one.
export function MoveToFolder({
  count,
  triggerClassName,
  onMove,
}: MoveToFolderProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  // Flat [id, name, count, ...] so the shallow compare sees plain values.
  const flat = useWorkspaceStore(
    useShallow((state) =>
      Object.values(state.blocks)
        .filter((block) => block.type === 'folder')
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .flatMap((folder) => [
          folder.id,
          folder.title ?? 'Untitled folder',
          Object.values(state.blocks).filter(
            (block) => block.folderId === folder.id,
          ).length,
        ]),
    ),
  );
  const folders: { id: string; title: string; inside: number }[] = [];
  for (let index = 0; index < flat.length; index += 3) {
    folders.push({
      id: flat[index] as string,
      title: flat[index + 1] as string,
      inside: flat[index + 2] as number,
    });
  }

  function move(target: { folderId: string } | { name: string }) {
    setOpen(false);
    setName('');
    onMove(target);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    move({ name: name.trim() || 'New folder' });
  }

  return (
    <Popover.Root onOpenChange={setOpen} open={open}>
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
            className="surface-popup text-popover-foreground w-72 origin-(--transform-origin) p-3 text-[13px] transition-[scale,opacity] duration-100 ease-out outline-none data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:scale-[0.97] data-starting-style:opacity-0"
            data-move-to-folder
          >
            <Popover.Title className="mb-2 text-[13px] font-semibold">
              Move {count} {count === 1 ? 'card' : 'cards'} to
            </Popover.Title>
            <form onSubmit={handleSubmit}>
              <label
                className="text-muted-foreground mb-1 block text-[11px] font-medium"
                htmlFor="new-folder-name"
              >
                New folder
              </label>
              <div className="flex gap-2">
                <input
                  autoFocus
                  className="border-input focus-visible:ring-accent-brand h-8 min-w-0 flex-1 rounded-md border bg-transparent px-2.5 text-[13px] outline-none focus-visible:ring-2"
                  id="new-folder-name"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Launch week"
                  value={name}
                />
                <Button size="sm" type="submit">
                  Create
                </Button>
              </div>
            </form>
            {folders.length > 0 ? (
              <>
                <p className="text-muted-foreground mt-3 mb-1 text-[11px] font-medium">
                  Existing
                </p>
                <ul aria-label="Folders" className="flex flex-col">
                  {folders.map(({ id, title, inside }) => {
                    return (
                      <li key={id}>
                        <button
                          className="hover:bg-muted focus-visible:ring-accent-brand flex h-8 w-full items-center gap-2 rounded-md px-2 text-left outline-none focus-visible:ring-2"
                          onClick={() => move({ folderId: id })}
                          type="button"
                        >
                          <HugeiconsIcon
                            className="text-(--type-folder)"
                            icon={Folder01Icon}
                            size={15}
                          />
                          <span className="truncate">{title}</span>
                          <span className="text-muted-foreground ml-auto text-[11px]">
                            {inside}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : null}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
