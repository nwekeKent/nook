import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Copy01Icon,
  Delete01Icon,
  LayoutGridIcon,
} from '@hugeicons/core-free-icons';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

import { CARD_COLORS, cardPalette } from '@/blocks/card-meta';
import type { CardColor } from '@/blocks/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoveToFolder } from '@/canvas/move-to-folder';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores/workspace-store';

type SelectionBarProps = {
  onDuplicate: () => void;
  onColor: (color: CardColor | undefined) => void;
  onTidy: () => void;
  onMoveToFolder: (target: { folderId: string } | { name: string }) => void;
  onDelete: () => void;
};

const actionClassName =
  'flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 outline-none transition-colors duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-accent-brand data-popup-open:bg-muted';

const swatchClassName =
  'size-6 shrink-0 rounded-full border border-black/15 outline-none transition-transform duration-150 ease-out hover:scale-110 data-checked:ring-2 data-checked:ring-accent-brand data-checked:ring-offset-2 data-checked:ring-offset-popover data-highlighted:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100';

const NO_COLOUR_SWATCH =
  'linear-gradient(135deg,white 45%,#b3372f 45%,#b3372f 55%,white 55%)';

// The trigger's dot: the group's shared colour, a crossed-out swatch when
// none has one, and every colour when they differ.
function swatchBackground(color: string | null) {
  if (color === 'none') return NO_COLOUR_SWATCH;
  if (color) return cardPalette[color as CardColor].card;
  return `conic-gradient(${CARD_COLORS.map((option) => cardPalette[option].card).join(',')})`;
}

function Action({
  children,
  className,
  label,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(actionClassName, className)}
      onClick={onClick}
      title={label}
      type="button"
    >
      {children}
    </button>
  );
}

// Bulk actions for a group selection, floating at the bottom of the canvas.
export function SelectionBar({
  onDuplicate,
  onColor,
  onTidy,
  onMoveToFolder,
  onDelete,
}: SelectionBarProps) {
  const count = useWorkspaceStore((state) => state.selectedIds.size);
  const folderable = useWorkspaceStore(
    (state) =>
      [...state.selectedIds].filter(
        (id) => state.blocks[id] && state.blocks[id].type !== 'folder',
      ).length,
  );
  // The shared colour, if every non-sticky card in the group has the same.
  const color = useWorkspaceStore((state) => {
    const colors = new Set(
      [...state.selectedIds]
        .map((id) => state.blocks[id])
        .filter((block) => block && block.type !== 'sticky')
        .map((block) => block.color ?? 'none'),
    );
    return colors.size === 1 ? [...colors][0] : null;
  });
  const dragging = useWorkspaceStore((state) => state.draggingBlockId !== null);
  const visible = count > 1 && !dragging;

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="pointer-events-none absolute inset-x-0 bottom-16 z-20 flex justify-center sm:bottom-6"
          exit={{ opacity: 0, y: 8, transition: { duration: 0.12 } }}
          initial={{ opacity: 0, y: 8 }}
          transition={{ type: 'spring', visualDuration: 0.2, bounce: 0 }}
        >
          <div
            aria-label="Selection actions"
            className="surface-floating pointer-events-auto flex h-12 items-center gap-0.5 px-1.5 text-[12.5px] font-medium"
            data-selection-bar
            onPointerDown={(event) => event.stopPropagation()}
            role="toolbar"
          >
            <span aria-live="polite" className="pr-3 pl-2 font-semibold">
              {count} selected
            </span>
            <span aria-hidden="true" className="bg-border mx-1 h-5 w-px" />
            <Action label="Duplicate (⌘D)" onClick={onDuplicate}>
              <HugeiconsIcon icon={Copy01Icon} size={16} />
              Duplicate
            </Action>
            <DropdownMenu>
              <DropdownMenuTrigger className={actionClassName}>
                <span
                  aria-hidden="true"
                  className="border-foreground/20 size-3.5 rounded-full border"
                  style={{ background: swatchBackground(color) }}
                />
                Colour
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-auto" side="top" sideOffset={8}>
                <MenuPrimitive.RadioGroup
                  aria-label="Card colour"
                  className="flex items-center gap-2 p-2"
                  onValueChange={(value: string) =>
                    onColor(value === 'none' ? undefined : (value as CardColor))
                  }
                  value={color ?? ''}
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
              </DropdownMenuContent>
            </DropdownMenu>
            <Action label="Tidy into a grid" onClick={onTidy}>
              <HugeiconsIcon icon={LayoutGridIcon} size={16} />
              Tidy
            </Action>
            <MoveToFolder
              count={folderable}
              onMove={onMoveToFolder}
              triggerClassName={cn(actionClassName, 'disabled:opacity-40')}
            />
            <Action
              className="text-destructive"
              label="Delete (⌫)"
              onClick={onDelete}
            >
              <HugeiconsIcon icon={Delete01Icon} size={16} />
              Delete
            </Action>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
