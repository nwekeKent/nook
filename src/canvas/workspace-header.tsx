import { HugeiconsIcon } from '@hugeicons/react';
import {
  ComputerIcon,
  Download01Icon,
  KeyboardIcon,
  Moon02Icon,
  RotateCcwIcon,
  RotateClockwiseIcon,
  Settings01Icon,
  Sun01Icon,
  Upload01Icon,
} from '@hugeicons/core-free-icons';
import { useRef, useState } from 'react';

import { NookWordmark } from '@/components/nook-wordmark';
import { ToolButton } from '@/canvas/tool-button';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useThemeStore, type ThemePreference } from '@/stores/theme-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function WorkspaceHeader() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const saveStatus = useWorkspaceStore((state) => state.saveStatus);
  const persistenceError = useWorkspaceStore((state) => state.persistenceError);
  const canUndo = useWorkspaceStore((state) => state.past.length > 0);
  const canRedo = useWorkspaceStore((state) => state.future.length > 0);
  const themePreference = useThemeStore((state) => state.preference);
  const setThemePreference = useThemeStore((state) => state.setPreference);
  const undo = useWorkspaceStore((state) => state.undo);
  const redo = useWorkspaceStore((state) => state.redo);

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

  async function restoreBackup(file: File) {
    setRestoreError(null);
    try {
      if (file.size > 10 * 1024 * 1024)
        throw new Error('Backup files must be under 10 MB.');
      const value: unknown = JSON.parse(await file.text());
      if (!window.confirm('Replace this workspace with the selected backup?'))
        return;
      await useWorkspaceStore.getState().restoreBackup(value);
    } catch (error) {
      setRestoreError(
        error instanceof Error ? error.message : 'Could not restore backup.',
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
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
        <ToolButton disabled={!canUndo} label="Undo" onClick={undo}>
          <HugeiconsIcon icon={RotateCcwIcon} />
        </ToolButton>
        <ToolButton disabled={!canRedo} label="Redo" onClick={redo}>
          <HugeiconsIcon icon={RotateClockwiseIcon} />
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
            <HugeiconsIcon icon={Settings01Icon} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="bottom" sideOffset={8}>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Workspace</DropdownMenuLabel>
              <DropdownMenuItem onClick={downloadBackup}>
                <HugeiconsIcon icon={Download01Icon} />
                Export backup
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                <HugeiconsIcon icon={Upload01Icon} />
                Restore backup
              </DropdownMenuItem>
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
            if (file) void restoreBackup(file);
          }}
          type="file"
        />
      </div>
      {restoreError ? (
        <p
          className="surface-popup text-destructive pointer-events-auto absolute top-14 right-0 max-w-xs px-3 py-2 text-xs"
          role="alert"
        >
          {restoreError}
        </p>
      ) : null}
      {showShortcuts ? (
        <aside className="surface-popup pointer-events-auto absolute top-14 right-0 w-[min(18rem,calc(100vw-1.5rem))] p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Keyboard shortcuts</h2>
            <Button
              aria-label="Close keyboard shortcuts"
              onClick={() => setShowShortcuts(false)}
              size="sm"
              variant="ghost"
            >
              Close
            </Button>
          </div>
          <dl className="text-muted-foreground mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-[13px]">
            <dt>Undo / redo</dt>
            <dd className="text-foreground">Mod Z / Mod Shift Z</dd>
            <dt>Create note, code, link, task</dt>
            <dd className="text-foreground">Mod Shift N/C/L/T</dd>
            <dt>Delete selected card</dt>
            <dd className="text-foreground">Delete</dd>
            <dt>Move selected card</dt>
            <dd className="text-foreground">Alt + arrows</dd>
            <dt>Pan focused canvas</dt>
            <dd className="text-foreground">Arrow keys</dd>
            <dt>Clear editing and selection</dt>
            <dd className="text-foreground">Escape</dd>
          </dl>
        </aside>
      ) : null}
    </header>
  );
}
