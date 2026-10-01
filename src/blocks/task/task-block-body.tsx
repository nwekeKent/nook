import { useState, type FocusEvent, type KeyboardEvent } from 'react';
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';

import type { BlockBodyProps, TaskBlockData, TaskItem } from '@/blocks/types';
import { useContentEditor } from '@/blocks/use-content-editor';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function TaskBlockBody({ block, autoFocus }: BlockBodyProps) {
  if (block.type !== 'task') return null;

  return <TaskEditor block={block} autoFocus={autoFocus} />;
}

function TaskEditor({
  block,
  autoFocus,
}: {
  block: TaskBlockData;
  autoFocus?: boolean;
}) {
  const { draft, setDraft, commit } = useContentEditor<TaskItem[], 'task'>(
    block.id,
    'task',
    block.content.items,
    (items) => ({ items }),
  );
  const [newItemText, setNewItemText] = useState('');

  const handleFocus = () => {
    const store = useWorkspaceStore.getState();
    store.selectBlock(block.id);
    store.setEditingBlockId(block.id);
  };

  const commitItems = (items: TaskItem[]) => {
    setDraft(items);
    commit(items);
  };

  const toggleItem = (id: string) => {
    commitItems(
      draft.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item,
      ),
    );
  };

  const updateItemText = (id: string, text: string) => {
    setDraft(draft.map((item) => (item.id === id ? { ...item, text } : item)));
  };

  const removeItem = (id: string) => {
    commitItems(draft.filter((item) => item.id !== id));
  };

  const addItem = () => {
    const text = newItemText.trim();
    if (!text) return;
    commitItems([...draft, { id: crypto.randomUUID(), text, done: false }]);
    setNewItemText('');
  };

  const handleAddKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      addItem();
    }
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node)) return;
    commit();
    const store = useWorkspaceStore.getState();
    if (store.editingBlockId === block.id) {
      store.setEditingBlockId(null);
    }
  };

  return (
    <div className="flex h-full flex-col gap-1 px-3 py-3" onBlur={handleBlur}>
      <ul className="flex flex-col gap-1">
        {draft.map((item) => (
          <li
            className="group flex min-h-9 items-center gap-1.5 rounded-lg text-[14px]"
            key={item.id}
          >
            <button
              aria-label={`${item.done ? 'Mark as incomplete' : 'Mark as complete'}: ${item.text || 'Untitled task'}`}
              aria-pressed={item.done}
              className={cn(
                'focus-visible:ring-ring flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md outline-none focus-visible:ring-2',
              )}
              onClick={() => toggleItem(item.id)}
              type="button"
            >
              <span
                className={cn(
                  'flex size-4 items-center justify-center rounded-[5px]',
                  item.done
                    ? 'bg-foreground text-background'
                    : 'border-card-border bg-card border',
                )}
              >
                {item.done ? <CheckIcon size={11} weight="bold" /> : null}
              </span>
            </button>
            <input
              aria-label={`Task: ${item.text || 'Untitled task'}`}
              className={cn(
                'focus-visible:ring-ring min-w-0 flex-1 rounded-sm bg-transparent px-1 text-[14px] outline-none focus-visible:ring-2',
                item.done && 'text-muted-foreground line-through',
              )}
              onChange={(event) => updateItemText(item.id, event.target.value)}
              onFocus={handleFocus}
              placeholder="Task"
              value={item.text}
            />
            <button
              aria-label={`Remove task: ${item.text || 'Untitled task'}`}
              className="text-muted-foreground hover:text-destructive focus-visible:ring-ring flex size-8 items-center justify-center rounded-md opacity-0 transition-opacity outline-none group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2"
              onClick={() => removeItem(item.id)}
              type="button"
            >
              <XIcon size={13} />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex min-h-9 items-center gap-1.5 rounded-lg">
        <span
          aria-hidden="true"
          className="border-card-border mx-2 size-4 shrink-0 rounded-[5px] border border-dashed"
        />
        <input
          autoFocus={autoFocus}
          aria-label="New task"
          className="placeholder:text-muted-foreground focus-visible:ring-ring min-w-0 flex-1 rounded-sm bg-transparent px-1 text-[14px] outline-none focus-visible:ring-2"
          onChange={(event) => setNewItemText(event.target.value)}
          onFocus={handleFocus}
          onKeyDown={handleAddKeyDown}
          placeholder="Add a task…"
          value={newItemText}
        />
      </div>
    </div>
  );
}
