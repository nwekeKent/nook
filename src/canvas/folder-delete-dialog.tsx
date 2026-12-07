import { useShallow } from 'zustand/react/shallow';

import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { folderMembers } from '@/stores/slices/blocks-slice';
import { useWorkspaceStore } from '@/stores/workspace-store';

type FolderDeleteDialogProps = {
  onConfirm: (folderContents: 'keep' | 'delete') => void;
  onCancel: () => void;
};

function cardCount(count: number) {
  return `${count} ${count === 1 ? 'card' : 'cards'}`;
}

// Deleting a folder that holds cards asks what should happen to them.
export function FolderDeleteDialog({
  onConfirm,
  onCancel,
}: FolderDeleteDialogProps) {
  const pending = useCanvasToolStore((state) => state.pendingDelete);
  const { folders, inside, others, name } = useWorkspaceStore(
    useShallow((state) => {
      const ids = pending ?? [];
      const folderIds = ids.filter((id) => state.blocks[id]?.type === 'folder');
      return {
        folders: folderIds.length,
        inside: folderIds.reduce(
          (total, id) => total + folderMembers(state.blocks, id).length,
          0,
        ),
        others: ids.length - folderIds.length,
        name:
          folderIds.length === 1 ? state.blocks[folderIds[0]].title : undefined,
      };
    }),
  );
  const them = inside === 1 ? 'it' : 'them';
  const title =
    folders === 1
      ? `Delete ${name ? `“${name}”` : 'this folder'}?`
      : `Delete ${folders} folders?`;

  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      open={pending !== null}
    >
      <DialogContent className="w-[min(28rem,calc(100vw-2rem))]">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          {folders === 1 ? 'It holds' : 'They hold'} {cardCount(inside)}. Put{' '}
          {them} back on the canvas where the folder was, or delete {them} too.
          {others > 0
            ? ` The other ${cardCount(others)} selected will be deleted.`
            : ''}
        </DialogDescription>
        <DialogFooter className="flex-wrap">
          <DialogClose render={<Button size="sm" variant="ghost" />}>
            Cancel
          </DialogClose>
          <Button onClick={() => onConfirm('delete')} size="sm" variant="ghost">
            <span className="text-destructive">Delete everything</span>
          </Button>
          <Button onClick={() => onConfirm('keep')} size="sm">
            Keep the cards
          </Button>
        </DialogFooter>
      </DialogContent>
    </AlertDialog>
  );
}
