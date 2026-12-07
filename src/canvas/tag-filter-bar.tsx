import { HugeiconsIcon } from '@hugeicons/react';
import { Tag01Icon } from '@hugeicons/core-free-icons';
import { useEffect, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { tagsInUse } from '@/blocks/card-meta';
import { cn } from '@/lib/utils';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { isOnCanvas } from '@/stores/slices/blocks-slice';
import { useWorkspaceStore } from '@/stores/workspace-store';

const MAX_VISIBLE_TAGS = 8;

// Every tag in use, as chips. Picking one dims the cards without it; nothing
// is hidden or moved.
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
  const storedFilter = useCanvasToolStore((state) => state.tagFilter);
  const setTagFilter = useCanvasToolStore((state) => state.setTagFilter);
  // A filter whose last card lost the tag no longer applies.
  const filter =
    storedFilter && tags.includes(storedFilter) ? storedFilter : null;
  useEffect(() => {
    if (storedFilter && !filter) setTagFilter(null);
  }, [filter, setTagFilter, storedFilter]);

  if (tags.length === 0) return null;

  // Keep the active tag visible even when it isn't among the most used.
  const visible = tags.slice(0, MAX_VISIBLE_TAGS);
  if (filter && !visible.includes(filter)) visible[visible.length - 1] = filter;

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
          {filter ? 'Showing' : 'Tags'}
        </span>
        {visible.map((tag) => {
          const active = tag === filter;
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
              onClick={() => setTagFilter(active ? null : tag)}
              type="button"
            >
              #{tag}
              {active ? <span aria-hidden="true"> ×</span> : null}
            </button>
          );
        })}
        {filter ? (
          <button
            className="text-accent-brand h-7 shrink-0 rounded-full px-2.5 font-semibold hover:underline"
            onClick={() => setTagFilter(null)}
            type="button"
          >
            Clear
          </button>
        ) : null}
      </div>
    </div>
  );
}
