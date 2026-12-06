import { useEffect, useRef } from 'react';

import type { BlockBodyProps, StickyBlockData } from '@/blocks/types';
import { useContentEditor } from '@/blocks/use-content-editor';

export function StickyBlockBody({ block, autoFocus, runtime }: BlockBodyProps) {
  if (block.type !== 'sticky') return null;

  return <StickyEditor block={block} autoFocus={autoFocus} runtime={runtime} />;
}

function StickyEditor({
  block,
  autoFocus,
  runtime,
}: {
  block: StickyBlockData;
  autoFocus?: boolean;
  runtime: BlockBodyProps['runtime'];
}) {
  // The editor only owns the text. Colour changes go straight to the store,
  // so they never look like a newer edit that a text draft must yield to.
  const { draft, setDraft, commit } = useContentEditor(
    block.id,
    block.content.text,
    (text) => ({ text }),
    () => {
      const current = runtime.getBlock();
      return current?.type === 'sticky'
        ? { text: current.content.text }
        : undefined;
    },
    ({ text }) => {
      const current = runtime.getBlock();
      if (current?.type !== 'sticky') return;
      runtime.commitContent('sticky', { ...current.content, text });
    },
  );

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Reopening a sticky continues where the text ends.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!runtime.editing || !textarea) return;
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  }, [runtime.editing]);

  if (!runtime.editing) {
    return (
      <div className="h-full px-4 py-3.5 text-[15px] leading-[1.4] font-medium break-words whitespace-pre-wrap">
        {draft || <span className="opacity-55">Double-click to write</span>}
      </div>
    );
  }

  return (
    <textarea
      ref={textareaRef}
      aria-label="Sticky text"
      autoFocus={autoFocus}
      className="h-full w-full resize-none bg-transparent px-4 py-3.5 text-[15px] leading-[1.4] font-medium outline-none placeholder:text-current/55"
      onBlur={() => {
        commit();
        runtime.stopEditing();
      }}
      onChange={(event) => setDraft(event.target.value)}
      onFocus={runtime.startEditing}
      placeholder="Write something…"
      value={draft}
    />
  );
}
