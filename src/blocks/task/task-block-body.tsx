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
  const { draft, setDraft, commit } = useContentEditor<TaskItem[]>(
    block.id,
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
            className="group flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-[13px]"
            key={item.id}
          >
            <button
              aria-label={item.done ? 'Mark as not done' : 'Mark as done'}
              aria-pressed={item.done}
              className={cn(
                'size-4 shrink-0 cursor-pointer rounded-[5px]',
                item.done
                  ? 'bg-foreground text-background flex items-center justify-center'
                  : 'border-card-border bg-card border',
              )}
              onClick={() => toggleItem(item.id)}
              type="button"
            >
              {item.done ? <CheckIcon size={11} weight="bold" /> : null}
            </button>
            <input
              className={cn(
                'min-w-0 flex-1 bg-transparent text-[13px] outline-none',
                item.done && 'text-muted-foreground line-through',
              )}
              onChange={(event) => updateItemText(item.id, event.target.value)}
              onFocus={handleFocus}
              placeholder="Task"
              value={item.text}
            />
            <button
              aria-label="Remove task"
              className="text-muted-foreground hover:text-destructive opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
              onClick={() => removeItem(item.id)}
              type="button"
            >
              <XIcon size={13} />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5">
        <span
          aria-hidden="true"
          className="border-card-border size-4 shrink-0 rounded-[5px] border border-dashed"
        />
        <input
          autoFocus={autoFocus}
          className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-[13px] outline-none"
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
