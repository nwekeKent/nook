import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';

import { blockRegistry } from '@/blocks/block-registry';
import type { BlockType } from '@/blocks/types';
import {
  countByType,
  describeDistance,
  queryTerms,
  searchBlocks,
  type SearchResult,
} from '@/canvas/search';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

type Filter = 'all' | BlockType;

const FILTER_LABELS: Record<Filter, string> = {
  all: 'All',
  note: 'Notes',
  code: 'Code',
  link: 'Links',
  task: 'Tasks',
  sticky: 'Stickies',
  folder: 'Folders',
};
const FILTERS = [
  'all',
  ...(Object.keys(blockRegistry) as BlockType[]),
] satisfies Filter[];
const MAX_RESULTS = 50;

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (terms.length === 0) return text;
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  return text.split(pattern).map((part, index) =>
    index % 2 === 1 ? (
      <mark
        className="text-foreground rounded-[3px] bg-[color-mix(in_oklab,var(--accent-brand)_22%,transparent)] px-px"
        key={index}
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

// Mod+K opens and closes search from anywhere, even while typing in a card.
function useSearchShortcut() {
  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== 'k'
      )
        return;
      event.preventDefault();
      const store = useCanvasToolStore.getState();
      store.setSearchOpen(!store.searchOpen);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}

type SearchDialogProps = {
  onJump: (id: string) => void;
};

export function SearchDialog({ onJump }: SearchDialogProps) {
  const open = useCanvasToolStore((state) => state.searchOpen);
  const setOpen = useCanvasToolStore((state) => state.setSearchOpen);
  const inputRef = useRef<HTMLInputElement>(null);
  // After a jump, focus goes to the canvas rather than back to whatever was
  // focused before (which may be a card far off screen).
  const jumpedRef = useRef(false);
  useSearchShortcut();
  useEffect(() => {
    if (open) jumpedRef.current = false;
  }, [open]);

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogContent
        className="top-[14vh] w-[min(36rem,calc(100vw-2rem))] translate-y-0 overflow-hidden p-0"
        finalFocus={() => !jumpedRef.current}
        initialFocus={inputRef}
      >
        <DialogTitle className="sr-only">Search cards</DialogTitle>
        <SearchPanel
          inputRef={inputRef}
          onJump={(id) => {
            jumpedRef.current = true;
            setOpen(false);
            onJump(id);
            // Move focus now rather than after the close animation, so keys
            // like Delete reach the card that was just selected.
            document
              .querySelector<HTMLElement>('[data-canvas]')
              ?.focus({ preventScroll: true });
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

type SearchPanelProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  onJump: (id: string) => void;
};

// Lives inside the popup, so its state starts fresh each time search opens.
function SearchPanel({ inputRef, onJump }: SearchPanelProps) {
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const blocks = useWorkspaceStore((state) => state.blocks);
  const viewport = useWorkspaceStore((state) => state.viewport);
  const canvasSize = useWorkspaceStore((state) => state.canvasSize);

  const terms = queryTerms(query);
  const matches = useMemo(
    () => searchBlocks(Object.values(blocks), query),
    [blocks, query],
  );
  const counts = countByType(matches);
  const results = (
    filter === 'all'
      ? matches
      : matches.filter(({ block }) => block.type === filter)
  ).slice(0, MAX_RESULTS);
  const active: SearchResult | undefined =
    results[Math.min(activeIndex, results.length - 1)];
  const optionId = (id: string) => `${listId}-${id}`;

  useEffect(() => {
    if (!active) return;
    listRef.current
      ?.querySelector(`[id="${CSS.escape(optionId(active.block.id))}"]`)
      ?.scrollIntoView?.({ block: 'nearest' });
    // optionId only depends on listId, which never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.block.id]);

  function changeFilter(next: Filter) {
    setFilter(next);
    setActiveIndex(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const current = Math.min(activeIndex, results.length - 1);
      setActiveIndex((current + step + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (active) onJump(active.block.id);
    } else if (event.key === 'Tab') {
      event.preventDefault();
      const step = event.shiftKey ? -1 : 1;
      const index = FILTERS.indexOf(filter);
      changeFilter(FILTERS[(index + step + FILTERS.length) % FILTERS.length]);
    }
  }

  const emptyWorkspace = Object.keys(blocks).length === 0;

  return (
    <>
      <div className="border-border flex h-12 items-center gap-2.5 border-b px-4">
        <HugeiconsIcon
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
          icon={Search01Icon}
        />
        <input
          aria-activedescendant={active ? optionId(active.block.id) : undefined}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded="true"
          aria-label="Search cards"
          autoComplete="off"
          className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-[14px] outline-none"
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search cards"
          ref={inputRef}
          role="combobox"
          spellCheck={false}
          value={query}
        />
        <kbd className="text-muted-foreground border-border rounded-[5px] border px-1.5 py-0.5 font-mono text-[10px]">
          Esc
        </kbd>
      </div>

      <div
        aria-label="Filter by type"
        className="border-border flex gap-1 overflow-x-auto border-b px-3 py-2"
        role="group"
      >
        {FILTERS.map((type) => {
          const count = type === 'all' ? matches.length : (counts[type] ?? 0);
          return (
            <button
              aria-pressed={filter === type}
              className={cn(
                'text-muted-foreground hover:bg-muted aria-pressed:bg-accent-brand-soft aria-pressed:text-accent-brand flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium transition-colors duration-150',
                count === 0 && filter !== type && 'opacity-50',
              )}
              key={type}
              onClick={() => {
                changeFilter(type);
                inputRef.current?.focus();
              }}
              tabIndex={-1}
              type="button"
            >
              {FILTER_LABELS[type]}
              <span className="font-mono text-[10px] tabular-nums opacity-70">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <ul
        aria-label="Results"
        className="max-h-[min(22rem,50vh)] overflow-y-auto p-1.5"
        id={listId}
        ref={listRef}
        role="listbox"
      >
        {results.map((result) => {
          const { block, title, snippet } = result;
          const definition = blockRegistry[block.type];
          const isActive = active?.block.id === block.id;
          return (
            <li
              aria-selected={isActive}
              className="aria-selected:bg-muted flex cursor-pointer items-center gap-3 rounded-[10px] px-2.5 py-2"
              id={optionId(block.id)}
              key={block.id}
              onClick={() => onJump(block.id)}
              onPointerMove={() =>
                setActiveIndex(results.findIndex((r) => r === result))
              }
              role="option"
            >
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-[8px]"
                style={{
                  color: definition.accent.fg,
                  background: definition.accent.soft,
                }}
              >
                <HugeiconsIcon className="size-4" icon={definition.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-foreground block truncate text-[13px] font-medium">
                  <Highlight terms={terms} text={title} />
                </span>
                {snippet && snippet !== title ? (
                  <span className="text-muted-foreground block truncate text-[12px]">
                    <Highlight terms={terms} text={snippet} />
                  </span>
                ) : null}
              </span>
              <span className="text-muted-foreground shrink-0 text-[11px]">
                {block.folderId && blocks[block.folderId]
                  ? `in ${blocks[block.folderId].title ?? 'a folder'}`
                  : describeDistance(block, viewport, canvasSize)}
              </span>
              <kbd
                aria-hidden="true"
                className={cn(
                  'text-muted-foreground w-3 shrink-0 font-mono text-[11px]',
                  !isActive && 'invisible',
                )}
              >
                ↵
              </kbd>
            </li>
          );
        })}
      </ul>

      {results.length === 0 ? (
        <p className="text-muted-foreground px-4 pt-2 pb-6 text-center text-[13px]">
          {emptyWorkspace
            ? 'No cards yet. Create one from the toolbar.'
            : query
              ? `No cards match “${query.trim()}”.`
              : `No ${FILTER_LABELS[filter as BlockType].toLowerCase()} yet.`}
        </p>
      ) : null}

      <div className="border-border text-muted-foreground flex items-center gap-3 border-t px-4 py-2 text-[11px]">
        <span>
          <kbd className="font-mono">↑↓</kbd> move
        </span>
        <span>
          <kbd className="font-mono">↵</kbd> jump and select
        </span>
        <span>
          <kbd className="font-mono">⇥</kbd> filter type
        </span>
        <span className="ml-auto hidden sm:inline">
          Searches titles and content
        </span>
      </div>
    </>
  );
}
