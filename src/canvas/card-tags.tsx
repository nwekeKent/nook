import { useState, type KeyboardEvent } from 'react';

import { addTag, MAX_TAGS } from '@/blocks/card-meta';
import { cn } from '@/lib/utils';

export type CardTagsRuntime = {
  editing: boolean;
  onChange: (tags: string[]) => void;
  onStopEditing: () => void;
  onPickTag: (tag: string) => void;
};

type CardTagsProps = {
  tags: readonly string[];
  editing: boolean;
  // Tag chips sit on pastel paper, so they share its border colour.
  className?: string;
  onChange: (tags: string[]) => void;
  onStopEditing: () => void;
  onPickTag: (tag: string) => void;
};

const chipClassName =
  'inline-flex h-5 items-center rounded-full border border-(--card-border,var(--border)) bg-white/80 px-2 text-[11px] leading-none font-medium text-[#1b1e1a]';

// The tags along the bottom of a card. Clicking one filters the canvas by it.
// While editing, chips get a remove button and an input adds more.
export function CardTags({
  tags,
  editing,
  className,
  onChange,
  onStopEditing,
  onPickTag,
}: CardTagsProps) {
  const [draft, setDraft] = useState('');
  if (!editing && tags.length === 0) return null;

  function commitDraft() {
    if (!draft.trim()) return;
    const next = addTag(tags, draft);
    setDraft('');
    if (next.length !== tags.length) onChange(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      commitDraft();
    } else if (event.key === 'Backspace' && draft === '' && tags.length) {
      event.preventDefault();
      onChange(tags.slice(0, -1));
    } else if (event.key === 'Escape') {
      // Keep the canvas from also clearing the selection.
      event.stopPropagation();
      setDraft('');
      onStopEditing();
    }
  }

  return (
    <div
      aria-label="Tags"
      className={cn('flex flex-wrap items-center gap-1', className)}
      data-card-tags
      onDoubleClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      role="group"
    >
      {tags.map((tag) =>
        editing ? (
          <span className={chipClassName} key={tag}>
            #{tag}
            <button
              aria-label={`Remove tag ${tag}`}
              className="-mr-1 ml-0.5 flex size-4 items-center justify-center rounded-full opacity-60 hover:opacity-100"
              onClick={() => onChange(tags.filter((other) => other !== tag))}
              // Keep focus in the input so editing doesn't end.
              onMouseDown={(event) => event.preventDefault()}
              type="button"
            >
              ×
            </button>
          </span>
        ) : (
          <button
            aria-label={`Show cards tagged ${tag}`}
            className={cn(
              chipClassName,
              'transition-transform duration-150 ease-out hover:scale-105 active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100',
            )}
            key={tag}
            onClick={() => onPickTag(tag)}
            type="button"
          >
            #{tag}
          </button>
        ),
      )}
      {editing ? (
        <input
          aria-label="Add tag"
          autoFocus
          className="h-5 min-w-16 flex-1 bg-transparent text-[11px] text-[#1b1e1a] outline-none placeholder:text-[#5d645b]"
          onBlur={() => {
            commitDraft();
            onStopEditing();
          }}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            tags.length < MAX_TAGS ? 'add tag…' : `${MAX_TAGS} tags max`
          }
          spellCheck={false}
          value={draft}
        />
      ) : null}
    </div>
  );
}
