import { useRef } from 'react';
import { ListBulletsIcon } from '@phosphor-icons/react/dist/csr/ListBullets';
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { TextBIcon } from '@phosphor-icons/react/dist/csr/TextB';
import { TextHOneIcon } from '@phosphor-icons/react/dist/csr/TextHOne';
import { TextItalicIcon } from '@phosphor-icons/react/dist/csr/TextItalic';

import type { BlockBodyProps, NoteBlockData } from '@/blocks/types';
import { useContentEditor } from '@/blocks/use-content-editor';
import { useAutoGrow } from '@/canvas/hooks/use-auto-grow';
import { renderMarkdown } from '@/lib/markdown';
import { useWorkspaceStore } from '@/stores/workspace-store';

type FormatKind = 'bold' | 'italic' | 'heading' | 'list';

const FORMAT_BUTTONS: {
  label: string;
  icon: typeof TextBIcon;
  kind: FormatKind;
}[] = [
  { label: 'Bold', icon: TextBIcon, kind: 'bold' },
  { label: 'Italic', icon: TextItalicIcon, kind: 'italic' },
  { label: 'Heading', icon: TextHOneIcon, kind: 'heading' },
  { label: 'List', icon: ListBulletsIcon, kind: 'list' },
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

export function NoteBlockBody({ block, autoFocus }: BlockBodyProps) {
  if (block.type !== 'note') return null;

  return <NoteEditor block={block} autoFocus={autoFocus} />;
}

function NoteEditor({
  block,
  autoFocus,
}: {
  block: NoteBlockData;
  autoFocus?: boolean;
}) {
  const editingBlockId = useWorkspaceStore((state) => state.editingBlockId);
  const isEditing = editingBlockId === block.id;
  const { draft, setDraft, commit } = useContentEditor(
    block.id,
    'note',
    block.content.text,
    (text) => ({ text }),
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useAutoGrow(block.id, textareaRef);

  const focusBlock = () => {
    const store = useWorkspaceStore.getState();
    store.selectBlock(block.id);
    store.setEditingBlockId(block.id);
  };

  const handleBlur = () => {
    commit();
    const store = useWorkspaceStore.getState();
    if (store.editingBlockId === block.id) {
      store.setEditingBlockId(null);
    }
  };

  if (!isEditing) {
    const markdown = renderMarkdown(draft);

    return (
      <div
        className="group/note relative h-full"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('a, button')) return;
          focusBlock();
        }}
      >
        <div
          className="note-markdown px-4 py-3.5"
          dangerouslySetInnerHTML={{ __html: markdown }}
        />
        <button
          aria-label="Edit note"
          className="text-muted-foreground bg-card/90 hover:bg-accent hover:text-foreground focus-visible:ring-ring absolute top-2 right-2 flex size-8 items-center justify-center rounded-md opacity-0 transition-opacity outline-none group-hover/note:opacity-100 focus-visible:opacity-100 focus-visible:ring-2"
          onClick={focusBlock}
          type="button"
        >
          <PencilSimpleIcon size={15} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-card-border bg-card-header flex h-8 shrink-0 items-center gap-0.5 border-b px-2">
        {FORMAT_BUTTONS.map(({ label, icon: IconComponent, kind }) => (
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
            <IconComponent size={14} weight="bold" />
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
        onFocus={focusBlock}
        placeholder="Write a note… (markdown supported)"
        value={draft}
      />
    </div>
  );
}
