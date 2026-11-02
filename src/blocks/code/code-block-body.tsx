import { useEffect, useMemo, useRef, useState, type FocusEvent } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckIcon, Copy01Icon } from '@hugeicons/core-free-icons';

import type { BlockBodyProps, CodeBlockData } from '@/blocks/types';
import { useContentEditor } from '@/blocks/use-content-editor';
import { useAutoGrow } from '@/canvas/hooks/use-auto-grow';
import { detectLanguage } from '@/lib/detect-language';
import {
  escapeHtml,
  highlightSync,
  prepareHighlighter,
  resolveLanguage,
} from '@/lib/highlighter';
import { AUTO_LANGUAGE, CODE_LANGUAGES } from '@/lib/languages';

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
  const preScrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);
  // Bumped when the highlighter or a grammar finishes loading.
  const [highlighterVersion, setHighlighterVersion] = useState(0);

  const isAuto = draft.language === AUTO_LANGUAGE;
  const detected = useMemo(
    () => (isAuto ? detectLanguage(draft.code) : null),
    [draft.code, isAuto],
  );
  const language = resolveLanguage(draft.language, draft.code);
  const hasCode = draft.code.length > 0;

  useAutoGrow(textareaRef, block.height, isEditing, runtime.resizeHeight);

  useEffect(() => {
    if (!hasCode) return;

    let cancelled = false;
    prepareHighlighter(language).then(
      () => {
        if (!cancelled) setHighlighterVersion((version) => version + 1);
      },
      () => {
        // Plain text stays on screen if the highlighter can't load.
      },
    );
    return () => {
      cancelled = true;
    };
  }, [hasCode, language]);

  // Highlighting is synchronous once loaded, so the colors update on the same
  // render as each keystroke instead of trailing behind it.
  const highlightedHtml = useMemo(
    () => highlightSync(draft.code, language),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the version marks a finished load
    [draft.code, language, highlighterVersion],
  );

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
          <option value={AUTO_LANGUAGE}>
            {detected ? `Auto · ${detected}` : 'Auto'}
          </option>
          {CODE_LANGUAGES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <button
          aria-label={copied ? 'Code copied' : 'Copy code'}
          className="text-code-foreground/70 hover:text-code-foreground focus-visible:ring-ring ml-auto flex size-8 items-center justify-center rounded-md transition-transform duration-150 ease-out outline-none hover:scale-110 focus-visible:ring-2 active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100"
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
          ref={preScrollRef}
          aria-hidden={isEditing}
          className="shiki-surface bg-code col-start-1 row-start-1 min-h-0 [scrollbar-gutter:stable] overflow-hidden px-4 py-3.5 font-mono text-[12.5px] leading-6 [tab-size:2]"
          dangerouslySetInnerHTML={{
            __html:
              highlightedHtml ??
              `<pre class="shiki"><code>${escapeHtml(draft.code)}</code></pre>`,
          }}
        />
        {isEditing ? (
          <textarea
            ref={textareaRef}
            aria-label="Code"
            autoFocus={autoFocus}
            className="code-overlay col-start-1 row-start-1 min-h-0 w-full resize-none [scrollbar-gutter:stable] overflow-auto bg-transparent px-4 py-3.5 font-mono text-[12.5px] leading-6 whitespace-pre-wrap [tab-size:2] text-transparent outline-none"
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
