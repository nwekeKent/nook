import { HugeiconsIcon } from '@hugeicons/react';
import {
  ComputerIcon,
  FileExportIcon,
  FileSyncIcon,
  KeyboardIcon,
  MagnetIcon,
  Moon02Icon,
  RotateCcwIcon,
  RotateClockwiseIcon,
  Search01Icon,
  Settings01Icon,
  Sun01Icon,
} from '@hugeicons/core-free-icons';
import { Fragment, useRef, useState } from 'react';
import { toast } from 'sonner';

import { NookWordmark } from '@/components/nook-wordmark';
import { ToolButton } from '@/canvas/tool-button';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatBytes, getStorageInfo, type StorageInfo } from '@/db/storage';
import { parseBackup, type WorkspaceBackup } from '@/db/schema';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { useThemeStore, type ThemePreference } from '@/stores/theme-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

const SHORTCUTS: Array<[action: string, keys: string]> = [
  ['Search cards', 'Mod K'],
  ['Undo / redo', 'Mod Z / Mod Shift Z'],
  ['Create note, code, link, task, sticky', 'N / C / L / T / S'],
  ['Select tool / hand tool', 'V / H'],
  ['Pan while held', 'Space'],
  ['Drag or resize without snapping', 'Alt + drag'],
  ['Add or remove a card from the selection', 'Shift + click'],
  ['Box-select on empty canvas', 'Shift + drag'],
  ['Select all cards', 'Mod A'],
  ['Duplicate selection', 'Mod D'],
  ['Bring to front / send to back', 'Mod ] / Mod ['],
  ['Delete selection', 'Delete'],
  ['Move selection', 'Alt + arrows'],
  ['Move by 10', 'Alt Shift + arrows'],
  ['Reorder a card in an open folder', 'Alt + arrows'],
  ['Rename a focused tag in the tag bar', 'F2'],
  ['Resize from a focused handle', 'Arrows'],
  ['Pan focused canvas', 'Arrows'],
  ['Larger pan or resize step', 'Shift + arrows'],
  ['Clear editing and selection', 'Escape'],
];

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Could not restore backup.';
}

function describeBackup(backup: WorkspaceBackup) {
  const count = backup.blocks.length;
  const date = new Date(backup.exportedAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return `This backup from ${date} contains ${count} ${count === 1 ? 'card' : 'cards'}.`;
}

export function WorkspaceHeader() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const optionsButtonRef = useRef<HTMLButtonElement>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<WorkspaceBackup | null>(
    null,
  );
  const [restoring, setRestoring] = useState(false);
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);
  const saveStatus = useWorkspaceStore((state) => state.saveStatus);
  const persistenceError = useWorkspaceStore((state) => state.persistenceError);
  const canUndo = useWorkspaceStore((state) => state.past.length > 0);
  const canRedo = useWorkspaceStore((state) => state.future.length > 0);
  const themePreference = useThemeStore((state) => state.preference);
  const snapping = useCanvasToolStore((state) => state.snapping);
  const setSnapping = useCanvasToolStore((state) => state.setSnapping);
  const setThemePreference = useThemeStore((state) => state.setPreference);
  const undo = useWorkspaceStore((state) => state.undo);
  const redo = useWorkspaceStore((state) => state.redo);
  const setSearchOpen = useCanvasToolStore((state) => state.setSearchOpen);

  function downloadBackup() {
    const backup = useWorkspaceStore.getState().exportBackup();
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `nook-backup-${backup.exportedAt.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function readBackup(file: File) {
    try {
      if (file.size > 10 * 1024 * 1024)
        throw new Error('Backup files must be under 10 MB.');
      let value: unknown;
      try {
        value = JSON.parse(await file.text());
      } catch {
        throw new Error('This file is not valid JSON.');
      }
      // Validate before asking, so the dialog can describe what will load.
      setPendingBackup(parseBackup(value));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function confirmRestore() {
    if (!pendingBackup) return;
    setRestoring(true);
    try {
      await useWorkspaceStore.getState().restoreBackup(pendingBackup);
      setPendingBackup(null);
      toast.success('Backup restored');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setRestoring(false);
    }
  }

  const statusLabel =
    saveStatus === 'saving'
      ? 'Saving...'
      : saveStatus === 'error'
        ? 'Save error'
        : 'Saved locally';

  return (
    <header className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-3 sm:inset-x-4 sm:top-4 sm:gap-4">
      <div className="surface-floating pointer-events-auto flex h-11 items-center gap-2.5 px-3 sm:gap-3 sm:px-3.5">
        <NookWordmark className="text-foreground h-[18px] w-auto" />
        <span
          aria-hidden="true"
          className="bg-border hidden h-4 w-px sm:block"
        />
        <span
          aria-label={statusLabel}
          className="text-muted-foreground flex items-center gap-2 text-[11px] font-medium"
          role="status"
          title={persistenceError ?? undefined}
        >
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${
              saveStatus === 'error'
                ? 'bg-destructive'
                : saveStatus === 'saving'
                  ? 'bg-muted-foreground animate-pulse'
                  : 'bg-foreground/35'
            }`}
          />
          <span className="hidden sm:inline">{statusLabel}</span>
        </span>
      </div>

      <div className="surface-floating pointer-events-auto flex h-11 items-center gap-0.5 p-1">
        <ToolButton
          label="Search cards"
          onClick={() => setSearchOpen(true)}
          shortcut="⌘K"
        >
          <HugeiconsIcon icon={Search01Icon} />
        </ToolButton>
        <span aria-hidden="true" className="bg-border mx-1 h-4 w-px" />
        <ToolButton
          disabled={!canUndo}
          label="Undo"
          onClick={undo}
          shortcut="⌘Z"
        >
          <HugeiconsIcon icon={RotateCcwIcon} />
        </ToolButton>
        <ToolButton
          disabled={!canRedo}
          label="Redo"
          onClick={redo}
          shortcut="⇧⌘Z"
        >
          <HugeiconsIcon icon={RotateClockwiseIcon} />
        </ToolButton>
        <span aria-hidden="true" className="bg-border mx-1 h-4 w-px" />
        <DropdownMenu
          onOpenChange={(open) => {
            if (open) void getStorageInfo().then(setStorageInfo);
          }}
        >
          <DropdownMenuTrigger
            render={
              <Button
                ref={optionsButtonRef}
                aria-label="Workspace options"
                size="icon"
                variant="ghost"
              />
            }
          >
            <HugeiconsIcon icon={Settings01Icon} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="bottom" sideOffset={8}>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Workspace</DropdownMenuLabel>
              <DropdownMenuItem onClick={downloadBackup}>
                <HugeiconsIcon icon={FileExportIcon} />
                Export backup
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                <HugeiconsIcon icon={FileSyncIcon} />
                Restore backup
              </DropdownMenuItem>
              {storageInfo?.dataBytes != null ? (
                <p className="text-muted-foreground px-2 pt-1 pb-1.5 text-[11px]">
                  {formatBytes(storageInfo.dataBytes)} of workspace data
                  {storageInfo.persisted
                    ? ''
                    : ' · may be cleared by the browser'}
                </p>
              ) : null}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Theme</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                onValueChange={(value) =>
                  setThemePreference(value as ThemePreference)
                }
                value={themePreference}
              >
                <DropdownMenuRadioItem value="system">
                  <HugeiconsIcon icon={ComputerIcon} />
                  System
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="light">
                  <HugeiconsIcon icon={Sun01Icon} />
                  Light
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">
                  <HugeiconsIcon icon={Moon02Icon} />
                  Dark
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Canvas</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={snapping}
                closeOnClick={false}
                onCheckedChange={setSnapping}
              >
                <HugeiconsIcon icon={MagnetIcon} />
                Snap to cards and grid
              </DropdownMenuCheckboxItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => setShowShortcuts(true)}>
                <HugeiconsIcon icon={KeyboardIcon} />
                Keyboard shortcuts
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <input
          ref={fileInputRef}
          accept="application/json,.json"
          aria-label="Restore backup file"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void readBackup(file);
          }}
          type="file"
        />
      </div>
      <Dialog onOpenChange={setShowShortcuts} open={showShortcuts}>
        {/* The menu item that opened it is gone, so return to the trigger. */}
        <DialogContent finalFocus={optionsButtonRef}>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <dl className="text-muted-foreground mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-[13px]">
            {SHORTCUTS.map(([action, keys]) => (
              <Fragment key={action}>
                <dt>{action}</dt>
                <dd className="text-foreground text-right font-mono text-[12px]">
                  {keys}
                </dd>
              </Fragment>
            ))}
          </dl>
          <DialogFooter>
            <DialogClose render={<Button size="sm" variant="ghost" />}>
              Close
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog
        onOpenChange={(open) => {
          if (!open && !restoring) setPendingBackup(null);
        }}
        open={pendingBackup !== null}
      >
        <DialogContent>
          <DialogTitle>Replace this workspace?</DialogTitle>
          <DialogDescription>
            {pendingBackup ? describeBackup(pendingBackup) : null} Your current
            cards will be replaced. Export a backup first if you might need
            them.
          </DialogDescription>
          <DialogFooter>
            <DialogClose
              disabled={restoring}
              render={<Button size="sm" variant="ghost" />}
            >
              Cancel
            </DialogClose>
            <Button
              disabled={restoring}
              onClick={() => void confirmRestore()}
              size="sm"
              variant="destructive"
            >
              {restoring ? 'Restoring...' : 'Replace workspace'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </AlertDialog>
    </header>
  );
}
