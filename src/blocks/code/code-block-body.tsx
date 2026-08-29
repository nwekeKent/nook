import { useEffect, useRef, useState, type FocusEvent } from 'react';

import type { BlockBodyProps, CodeBlockData } from '@/blocks/types';
import { useContentEditor } from '@/blocks/use-content-editor';
import { useAutoGrow } from '@/canvas/hooks/use-auto-grow';
import { escapeHtml, highlightCode } from '@/lib/highlighter';
import { useWorkspaceStore } from '@/stores/workspace-store';

const LANGUAGES = [
  'typescript',
  'javascript',
  'python',
  'go',
  'sql',
  'css',
  'html',
  'bash',
  'json',
];

export function CodeBlockBody({ block, autoFocus }: BlockBodyProps) {
  if (block.type !== 'code') return null;

  return <CodeEditor block={block} autoFocus={autoFocus} />;
}

function CodeEditor({
  block,
  autoFocus,
}: {
  block: CodeBlockData;
  autoFocus?: boolean;
}) {
  const editingBlockId = useWorkspaceStore((state) => state.editingBlockId);
  const isEditing = editingBlockId === block.id;
  const { draft, setDraft, commit } = useContentEditor(
    block.id,
    { language: block.content.language, code: block.content.code },
    (content) => content,
  );
  const measureRef = useRef<HTMLDivElement>(null);
  const preScrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [html, setHtml] = useState<string | null>(null);

  useAutoGrow(block.id, textareaRef);

  useEffect(() => {
    if (isEditing) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const result = await highlightCode(draft.code, draft.language);
        if (!cancelled) setHtml(result);
      } catch {
        if (!cancelled) setHtml(null);
      }
    }, 160);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [draft.code, draft.language, isEditing]);

  const handleFocus = () => {
    const store = useWorkspaceStore.getState();
    store.selectBlock(block.id);
    store.setEditingBlockId(block.id);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node)) return;
    commit();
    const store = useWorkspaceStore.getState();
    if (store.editingBlockId === block.id) {
      store.setEditingBlockId(null);
    }
  };

  const enterEdit = () => {
    const store = useWorkspaceStore.getState();
    store.selectBlock(block.id);
    store.setEditingBlockId(block.id);
  };

  const handleScroll = () => {
    if (preScrollRef.current && textareaRef.current) {
      preScrollRef.current.scrollTop = textareaRef.current.scrollTop;
      preScrollRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  return (
    <div className="flex h-full flex-col" onBlur={handleBlur}>
      <div className="border-card-border bg-card-header flex h-8 shrink-0 items-center gap-2 border-b px-3">
        <label className="sr-only" htmlFor={`${block.id}-language`}>
          Language
        </label>
        <select
          className="text-muted-foreground bg-transparent text-[11px] font-medium outline-none"
          id={`${block.id}-language`}
          onChange={(event) =>
            setDraft({ ...draft, language: event.target.value })
          }
          onFocus={handleFocus}
          value={draft.language}
        >
          {LANGUAGES.map((language) => (
            <option key={language} value={language}>
              {language}
            </option>
          ))}
        </select>
      </div>

      <div
        className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)]"
        onClick={isEditing ? undefined : enterEdit}
        onPointerDown={
          isEditing
            ? undefined
            : (event) => {
                event.preventDefault();
                enterEdit();
              }
        }
        onKeyDown={
          isEditing
            ? undefined
            : (event) => {
                if (event.key === 'Enter') enterEdit();
              }
        }
        role={isEditing ? undefined : 'button'}
        tabIndex={isEditing ? undefined : 0}
      >
        <div
          ref={measureRef}
          aria-hidden={isEditing}
          className="shiki-surface bg-code col-start-1 row-start-1 min-h-0 overflow-hidden px-4 py-3.5 font-mono text-[12px] leading-6 [tab-size:2]"
          dangerouslySetInnerHTML={{
            __html:
              html ??
              `<pre class="shiki"><code>${escapeHtml(draft.code)}</code></pre>`,
          }}
        />
        {isEditing ? (
          <textarea
            ref={textareaRef}
            autoFocus={autoFocus}
            className="code-overlay bg-code text-code-foreground col-start-1 row-start-1 min-h-0 w-full resize-none overflow-auto px-4 py-3.5 font-mono text-[12px] leading-6 whitespace-pre-wrap [tab-size:2] outline-none"
            onChange={(event) =>
              setDraft({ ...draft, code: event.target.value })
            }
            onFocus={handleFocus}
            onScroll={handleScroll}
            spellCheck={false}
            style={{
              caretColor: 'var(--code-foreground)',
            }}
            value={draft.code}
          />
        ) : null}
      </div>
    </div>
  );
}
