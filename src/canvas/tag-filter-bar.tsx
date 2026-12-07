import { HugeiconsIcon } from '@hugeicons/react';
import { Tag01Icon } from '@hugeicons/core-free-icons';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useShallow } from 'zustand/react/shallow';

import { normalizeTag, tagsInUse } from '@/blocks/card-meta';
import { cn } from '@/lib/utils';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { isOnCanvas } from '@/stores/slices/blocks-slice';
import { useWorkspaceStore } from '@/stores/workspace-store';

const MAX_VISIBLE_TAGS = 8;

function cardCount(count: number) {
  return `${count} ${count === 1 ? 'card' : 'cards'}`;
}

// Renaming a tag in place: Enter saves, Escape or leaving cancels.
function TagRenameInput({
  tag,
  onDone,
}: {
  tag: string;
  onDone: (to: string | null) => void;
}) {
  const [value, setValue] = useState(tag);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onDone(value);
  }

  return (
    <form className="shrink-0" onSubmit={handleSubmit}>
      <input
        aria-label={`Rename #${tag}`}
        autoFocus
        className="bg-background text-foreground focus-visible:ring-accent-brand h-7 w-28 rounded-full border px-2.5 text-[12px] font-medium outline-none focus-visible:ring-2"
        onBlur={() => onDone(null)}
        onChange={(event) => setValue(event.target.value)}
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            onDone(null);
          }
        }}
        value={value}
      />
    </form>
  );
}

// Every tag in use, as chips. Picking tags dims the cards without them (any
// or all of them); nothing is hidden or moved. Right-click a chip (or F2) to
// rename the tag on every card.
export function TagFilterBar() {
  const tagLists = useWorkspaceStore(
    useShallow((state) =>
      Object.values(state.blocks)
        .filter(isOnCanvas)
        .map((block) => block.tags),
    ),
  );
  const tags = useMemo(
    () => tagsInUse(tagLists.map((list) => ({ tags: list }))),
    [tagLists],
  );
  const storedFilters = useCanvasToolStore((state) => state.tagFilters);
  const tagMatch = useCanvasToolStore((state) => state.tagMatch);
  const { toggleTagFilter, setTagFilters, setTagMatch } = useCanvasToolStore(
    useShallow((state) => ({
      toggleTagFilter: state.toggleTagFilter,
      setTagFilters: state.setTagFilters,
      setTagMatch: state.setTagMatch,
    })),
  );
  const [renaming, setRenaming] = useState<string | null>(null);
  // A tag whose last card lost it no longer filters.
  const filters = storedFilters.filter((tag) => tags.includes(tag));
  const stale = filters.length !== storedFilters.length;
  useEffect(() => {
    if (stale) {
      setTagFilters(
        useCanvasToolStore
          .getState()
          .tagFilters.filter((tag) => tags.includes(tag)),
      );
    }
  }, [setTagFilters, stale, tags]);

  if (tags.length === 0) return null;

  // Keep the active tags visible even when they aren't among the most used.
  const visible = tags.slice(0, MAX_VISIBLE_TAGS);
  for (const tag of filters) {
    if (visible.includes(tag)) continue;
    const spare = visible.findLastIndex(
      (candidate) => !filters.includes(candidate),
    );
    if (spare >= 0) visible[spare] = tag;
    else visible.push(tag);
  }

  function finishRename(from: string, raw: string | null) {
    setRenaming(null);
    if (raw === null) return;
    const to = normalizeTag(raw);
    if (!to || to === from) return;
    const changed = useWorkspaceStore.getState().renameTag(from, to);
    if (changed === 0) return;
    // Keep filtering by the tag under its new name.
    const tools = useCanvasToolStore.getState();
    if (tools.tagFilters.includes(from)) {
      tools.setTagFilters([
        ...new Set(tools.tagFilters.map((tag) => (tag === from ? to : tag))),
      ]);
    }
    toast(`Renamed #${from} to #${to} on ${cardCount(changed)}`, {
      action: {
        label: 'Undo',
        onClick: () => useWorkspaceStore.getState().undo(),
      },
    });
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-20 hidden justify-center sm:top-4 md:flex">
      <div
        aria-label="Filter by tag"
        className="surface-floating pointer-events-auto flex h-11 max-w-[min(40rem,calc(100vw-30rem))] items-center gap-1.5 overflow-x-auto pr-1.5 pl-3.5 text-[12px]"
        role="group"
      >
        <HugeiconsIcon
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
          icon={Tag01Icon}
        />
        <span className="text-muted-foreground mr-0.5 shrink-0">
          {filters.length ? 'Showing' : 'Tags'}
        </span>
        {visible.map((tag) => {
          if (tag === renaming) {
            return (
              <TagRenameInput
                key={tag}
                onDone={(to) => finishRename(tag, to)}
                tag={tag}
              />
            );
          }
          const active = filters.includes(tag);
          return (
            <button
              aria-pressed={active}
              className={cn(
                'h-7 shrink-0 rounded-full px-2.5 font-medium transition-colors duration-150',
                active
                  ? 'bg-foreground text-background'
                  : 'bg-muted text-foreground hover:bg-accent',
              )}
              key={tag}
              onClick={() => toggleTagFilter(tag)}
              // Not double-click: the first click toggles the chip, which
              // can shift the bar under the second.
              onContextMenu={(event) => {
                event.preventDefault();
                setRenaming(tag);
              }}
              onKeyDown={(event) => {
                if (event.key === 'F2') {
                  event.preventDefault();
                  setRenaming(tag);
                }
              }}
              title="Right-click or press F2 to rename"
              type="button"
            >
              #{tag}
              {active ? <span aria-hidden="true"> ×</span> : null}
            </button>
          );
        })}
        {filters.length > 1 ? (
          <div
            aria-label="Cards must have"
            className="bg-muted ml-1 flex h-7 shrink-0 items-center rounded-full p-0.5"
            role="radiogroup"
          >
            {(['any', 'all'] as const).map((match) => (
              <button
                aria-checked={tagMatch === match}
                className={cn(
                  'h-6 rounded-full px-2 font-medium transition-colors duration-150',
                  tagMatch === match
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                key={match}
                onClick={() => setTagMatch(match)}
                role="radio"
                type="button"
              >
                {match === 'any' ? 'Any' : 'All'}
              </button>
            ))}
          </div>
        ) : null}
        {filters.length ? (
          <button
            className="text-accent-brand h-7 shrink-0 rounded-full px-2.5 font-semibold hover:underline"
            onClick={() => setTagFilters([])}
            type="button"
          >
            Clear
          </button>
        ) : null}
      </div>
    </div>
  );
}
