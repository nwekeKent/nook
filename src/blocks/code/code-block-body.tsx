import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckIcon, Copy01Icon } from '@hugeicons/core-free-icons';

import type { BlockBodyProps, CodeBlockData } from '@/blocks/types';
import { useContentEditor } from '@/blocks/use-content-editor';
import { useAutoGrow } from '@/canvas/hooks/use-auto-grow';
import { escapeHtml, highlightCode } from '@/lib/highlighter';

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

export function CodeBlockBody({ block, autoFocus, runtime }: BlockBodyProps) {
  if (block.type !== 'code') return null;

  return <CodeEditor block={block} autoFocus={autoFocus} runtime={runtime} />;
}

function CodeEditor({
  block,
  autoFocus,
  runtime,
}: {
  block: CodeBlockData;
  autoFocus?: boolean;
  runtime: BlockBodyProps['runtime'];
}) {
  const isEditing = runtime.editing;
  const { draft, setDraft, commit } = useContentEditor(
    block.id,
    { language: block.content.language, code: block.content.code },
    (content) => content,
    () => {
      const current = runtime.getBlock();
      return current?.type === 'code' ? current.content : undefined;
    },
    (content) => runtime.commitContent('code', content),
  );
  const measureRef = useRef<HTMLDivElement>(null);
  const preScrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightKey = `${draft.language}\u0000${draft.code}`;
  const [highlighted, setHighlighted] = useState<{
    key: string;
    html: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useAutoGrow(textareaRef, block.height, isEditing, runtime.resizeHeight);

  useEffect(() => {
    if (isEditing || !draft.code) return;

    let cancelled = false;
    const key = highlightKey;
    const timer = window.setTimeout(async () => {
      try {
        const result = await highlightCode(draft.code, draft.language);
        if (!cancelled) setHighlighted({ key, html: result });
      } catch {
        if (!cancelled) setHighlighted(null);
      }
    }, 160);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [draft.code, draft.language, highlightKey, isEditing]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(draft.code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node)) return;
    commit();
    runtime.stopEditing();
  };

  const enterEdit = runtime.startEditing;

  const handleScroll = () => {
    if (preScrollRef.current && textareaRef.current) {
      preScrollRef.current.scrollTop = textareaRef.current.scrollTop;
      preScrollRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  return (
    <div
      className="code-surface bg-code flex h-full flex-col"
      onBlur={handleBlur}
    >
      <div className="flex min-h-9 shrink-0 items-center gap-2 border-b border-white/10 px-2">
        <label
          className="text-code-foreground/70 font-mono text-[11px] font-medium"
          htmlFor={`${block.id}-language`}
        >
          Language
        </label>
        <select
          className="text-code-foreground focus-visible:ring-ring [&>option]:bg-code rounded-sm bg-transparent px-1 py-1 font-mono text-[11px] font-medium outline-none focus-visible:ring-2"
          id={`${block.id}-language`}
          onChange={(event) =>
            setDraft({ ...draft, language: event.target.value })
          }
          onFocus={runtime.startEditing}
          value={draft.language}
        >
          {LANGUAGES.map((language) => (
            <option key={language} value={language}>
              {language}
            </option>
          ))}
        </select>
        <button
          aria-label={copied ? 'Code copied' : 'Copy code'}
          className="text-code-foreground/70 hover:text-code-foreground focus-visible:ring-ring ml-auto flex size-8 items-center justify-center rounded-md outline-none hover:bg-white/10 focus-visible:ring-2"
          onClick={copyCode}
          type="button"
        >
          {copied ? (
            <HugeiconsIcon icon={CheckIcon} size={15} strokeWidth={2.5} />
          ) : (
            <HugeiconsIcon icon={Copy01Icon} size={15} />
          )}
        </button>
        <span className="sr-only" role="status">
          {copied ? 'Code copied to clipboard' : ''}
        </span>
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
          className="shiki-surface bg-code col-start-1 row-start-1 min-h-0 overflow-hidden px-4 py-3.5 font-mono text-[12.5px] leading-6 [tab-size:2]"
          dangerouslySetInnerHTML={{
            __html:
              (highlighted?.key === highlightKey ? highlighted.html : null) ??
              `<pre class="shiki"><code>${escapeHtml(draft.code)}</code></pre>`,
          }}
        />
        {isEditing ? (
          <textarea
            ref={textareaRef}
            aria-label="Code"
            autoFocus={autoFocus}
            className="code-overlay bg-code text-code-foreground focus-visible:ring-ring col-start-1 row-start-1 min-h-0 w-full resize-none overflow-auto px-4 py-3.5 font-mono text-[12.5px] leading-6 whitespace-pre-wrap [tab-size:2] outline-none focus-visible:ring-2 focus-visible:ring-inset"
            onChange={(event) =>
              setDraft({ ...draft, code: event.target.value })
            }
            onFocus={runtime.startEditing}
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
