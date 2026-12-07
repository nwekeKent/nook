import { useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Copy01Icon,
  Folder01Icon,
  FolderAddIcon,
  LayerBringToFrontIcon,
  LayerSendToBackIcon,
  MoreHorizontalIcon,
  Tag01Icon,
} from '@hugeicons/core-free-icons';

import { CARD_COLORS, cardPalette } from '@/blocks/card-meta';
import type { CardColor } from '@/blocks/types';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores/workspace-store';

// What a press on a card needs for selection: Shift toggles, and a press on
// the drag handle keeps a group selected so it can be dragged together.
export type CardPress = { shiftKey: boolean; onHandle: boolean };

export type CardArrangeActions = {
  onDuplicate: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onEditTags: () => void;
  // Left out for folders, which can't go inside one another.
  onMoveToFolder?: (target: { folderId: string } | { name: string }) => void;
  // Left out for stickies, which have their own paper colours.
  color?: {
    value: CardColor | undefined;
    onChange: (color: CardColor | undefined) => void;
  };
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

// The folders a card can move into, newest first. Flat [id, name, ...] so
// the shallow compare sees plain values.
function useFolderChoices() {
  const flat = useWorkspaceStore(
    useShallow((state) =>
      Object.values(state.blocks)
        .filter((block) => block.type === 'folder')
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .flatMap((folder) => [folder.id, folder.title ?? 'Untitled folder']),
    ),
  );
  const folders: { id: string; title: string }[] = [];
  for (let index = 0; index < flat.length; index += 2) {
    folders.push({ id: flat[index], title: flat[index + 1] });
  }
  return folders;
}

function MoveToFolderSubmenu({
  onMove,
}: {
  onMove: (target: { folderId: string } | { name: string }) => void;
}) {
  const folders = useFolderChoices();
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <HugeiconsIcon icon={Folder01Icon} />
        Move to folder
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="max-h-72 w-56 overflow-y-auto">
        <DropdownMenuItem onClick={() => onMove({ name: 'New folder' })}>
          <HugeiconsIcon icon={FolderAddIcon} />
          New folder
        </DropdownMenuItem>
        {folders.length > 0 ? <DropdownMenuSeparator /> : null}
        {folders.map((folder) => (
          <DropdownMenuItem
            key={folder.id}
            onClick={() => onMove({ folderId: folder.id })}
          >
            <HugeiconsIcon
              className="text-(--type-folder)"
              icon={Folder01Icon}
            />
            <span className="truncate">{folder.title}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

const swatchClassName =
  'size-6 shrink-0 rounded-full border border-black/15 outline-none transition-transform duration-150 ease-out hover:scale-110 data-checked:ring-2 data-checked:ring-accent-brand data-checked:ring-offset-2 data-checked:ring-offset-popover data-highlighted:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100';

// The "more" menu on a card: actions that don't earn a button of their own.
export function CardActionsMenu({
  className,
  onDuplicate,
  onBringToFront,
  onSendToBack,
  onEditTags,
  onMoveToFolder,
  color,
}: CardActionsMenuProps) {
  // The tag input takes focus as the menu closes, so the menu must not hand
  // focus back to its trigger.
  const keepFocusRef = useRef(false);

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) keepFocusRef.current = false;
      }}
    >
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
      <DropdownMenuContent
        align="end"
        className="w-60"
        finalFocus={() => !keepFocusRef.current}
        side="bottom"
        sideOffset={6}
      >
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
        {onMoveToFolder ? (
          <MoveToFolderSubmenu
            onMove={(target) => {
              // A new folder's name takes focus, so don't hand it back to
              // the trigger.
              if ('name' in target) keepFocusRef.current = true;
              onMoveToFolder(target);
            }}
          />
        ) : null}
        <DropdownMenuSeparator />
        {color ? (
          <MenuPrimitive.Group>
            <DropdownMenuLabel>Colour</DropdownMenuLabel>
            <MenuPrimitive.RadioGroup
              className="flex items-center gap-2 px-2 pt-1 pb-2"
              onValueChange={(value: string) =>
                color.onChange(
                  value === 'none' ? undefined : (value as CardColor),
                )
              }
              value={color.value ?? 'none'}
            >
              <MenuPrimitive.RadioItem
                aria-label="No colour"
                className={cn(
                  swatchClassName,
                  'bg-[linear-gradient(135deg,white_45%,#b3372f_45%,#b3372f_55%,white_55%)]',
                )}
                closeOnClick={false}
                value="none"
              />
              {CARD_COLORS.map((option) => (
                <MenuPrimitive.RadioItem
                  aria-label={cardPalette[option].label}
                  className={swatchClassName}
                  closeOnClick={false}
                  key={option}
                  style={{ backgroundColor: cardPalette[option].card }}
                  value={option}
                />
              ))}
            </MenuPrimitive.RadioGroup>
          </MenuPrimitive.Group>
        ) : null}
        <DropdownMenuItem
          onClick={() => {
            keepFocusRef.current = true;
            onEditTags();
          }}
        >
          <HugeiconsIcon icon={Tag01Icon} />
          Edit tags
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
