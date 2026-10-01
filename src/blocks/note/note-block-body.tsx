import { useRef } from 'react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  BoldIcon,
  Heading01Icon,
  ItalicIcon,
  LeftToRightListBulletIcon,
  PencilEdit01Icon,
} from '@hugeicons/core-free-icons';

import type { BlockBodyProps, NoteBlockData } from '@/blocks/types';
import { useContentEditor } from '@/blocks/use-content-editor';
import { useAutoGrow } from '@/canvas/hooks/use-auto-grow';
import { renderMarkdown } from '@/lib/markdown';

type FormatKind = 'bold' | 'italic' | 'heading' | 'list';

const FORMAT_BUTTONS: {
  label: string;
  icon: IconSvgElement;
  kind: FormatKind;
}[] = [
  { label: 'Bold', icon: BoldIcon, kind: 'bold' },
  { label: 'Italic', icon: ItalicIcon, kind: 'italic' },
  { label: 'Heading', icon: Heading01Icon, kind: 'heading' },
  { label: 'List', icon: LeftToRightListBulletIcon, kind: 'list' },
];

function applyFormat(
  textarea: HTMLTextAreaElement,
  kind: FormatKind,
): { value: string; caret: number } {
  const { selectionStart, selectionEnd, value } = textarea;

  if (kind === 'bold' || kind === 'italic') {
    const marker = kind === 'bold' ? '**' : '_';
    const selected = value.slice(selectionStart, selectionEnd);
    return {
      value:
        value.slice(0, selectionStart) +
        marker +
        selected +
        marker +
        value.slice(selectionEnd),
      caret: selectionStart + marker.length + selected.length,
    };
  }

  const prefix = kind === 'heading' ? '## ' : '- ';
  const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
  return {
    value: value.slice(0, lineStart) + prefix + value.slice(lineStart),
    caret: lineStart + prefix.length,
  };
}

export function NoteBlockBody({ block, autoFocus, runtime }: BlockBodyProps) {
  if (block.type !== 'note') return null;

  return <NoteEditor block={block} autoFocus={autoFocus} runtime={runtime} />;
}

function NoteEditor({
  block,
  autoFocus,
  runtime,
}: {
  block: NoteBlockData;
  autoFocus?: boolean;
  runtime: BlockBodyProps['runtime'];
}) {
  const isEditing = runtime.editing;
  const { draft, setDraft, commit } = useContentEditor(
    block.id,
    block.content.text,
    (text) => ({ text }),
    () => {
      const current = runtime.getBlock();
      return current?.type === 'note' ? current.content : undefined;
    },
    (content) => runtime.commitContent('note', content),
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useAutoGrow(textareaRef, block.height, isEditing, runtime.resizeHeight);

  const handleBlur = () => {
    commit();
    runtime.stopEditing();
  };

  if (!isEditing) {
    const markdown = renderMarkdown(draft);

    return (
      <div
        className="group/note relative h-full"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('a, button')) return;
          runtime.startEditing();
        }}
      >
        <div
          className="note-markdown px-4 py-3.5"
          dangerouslySetInnerHTML={{ __html: markdown }}
        />
        <button
          aria-label="Edit note"
          className="text-muted-foreground bg-card/90 hover:bg-accent hover:text-foreground focus-visible:ring-ring absolute top-2 right-2 flex size-8 items-center justify-center rounded-md opacity-0 transition-opacity outline-none group-hover/note:opacity-100 focus-visible:opacity-100 focus-visible:ring-2"
          onClick={runtime.startEditing}
          type="button"
        >
          <HugeiconsIcon icon={PencilEdit01Icon} size={15} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-card-border bg-card-header flex h-8 shrink-0 items-center gap-0.5 border-b px-2">
        {FORMAT_BUTTONS.map(({ label, icon, kind }) => (
          <button
            aria-label={label}
            className="text-muted-foreground hover:text-foreground hover:bg-accent focus-visible:ring-ring flex size-7 items-center justify-center rounded-md outline-none focus-visible:ring-2"
            key={label}
            onClick={() => {
              const textarea = textareaRef.current;
              if (!textarea) return;
              const { value, caret } = applyFormat(textarea, kind);
              setDraft(value);
              requestAnimationFrame(() => {
                textarea.focus();
                textarea.setSelectionRange(
                  Math.min(caret, value.length),
                  Math.min(caret, value.length),
                );
              });
            }}
            onMouseDown={(event) => event.preventDefault()}
            type="button"
          >
            <HugeiconsIcon icon={icon} size={14} strokeWidth={2.5} />
          </button>
        ))}
      </div>
      <textarea
        ref={textareaRef}
        aria-label="Note content"
        autoFocus={autoFocus}
        className="text-card-foreground placeholder:text-muted-foreground focus-visible:ring-ring min-h-0 w-full flex-1 resize-none bg-transparent px-4 py-3.5 text-[14px] leading-[1.55] outline-none focus-visible:ring-2 focus-visible:ring-inset"
        onBlur={handleBlur}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={runtime.startEditing}
        placeholder="Write a note… (markdown supported)"
        value={draft}
      />
    </div>
  );
}
