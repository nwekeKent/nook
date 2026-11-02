import { useState, type FocusEvent, type KeyboardEvent } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { XIcon } from '@hugeicons/core-free-icons';

import type { BlockBodyProps, TaskBlockData, TaskItem } from '@/blocks/types';
import { useContentEditor } from '@/blocks/use-content-editor';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

export function TaskBlockBody({ block, autoFocus, runtime }: BlockBodyProps) {
  if (block.type !== 'task') return null;

  return <TaskEditor block={block} autoFocus={autoFocus} runtime={runtime} />;
}

function TaskEditor({
  block,
  autoFocus,
  runtime,
}: {
  block: TaskBlockData;
  autoFocus?: boolean;
  runtime: BlockBodyProps['runtime'];
}) {
  const { draft, setDraft, commit } = useContentEditor(
    block.id,
    block.content.items,
    (items) => ({ items }),
    () => {
      const current = runtime.getBlock();
      return current?.type === 'task' ? current.content : undefined;
    },
    (content) => runtime.commitContent('task', content),
  );
  const [newItemText, setNewItemText] = useState('');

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
    runtime.stopEditing();
  };

  return (
    <div className="flex h-full flex-col gap-1 px-3 py-3" onBlur={handleBlur}>
      <ul className="flex flex-col gap-1">
        {draft.map((item) => (
          <li
            className="group flex min-h-9 items-center gap-1.5 rounded-lg text-[14px]"
            key={item.id}
          >
            <Checkbox
              aria-label={`${item.done ? 'Mark as incomplete' : 'Mark as complete'}: ${item.text || 'Untitled task'}`}
              checked={item.done}
              className="bg-card dark:bg-card mx-2 transition-[color,background-color,border-color,transform] duration-150 active:scale-90"
              onCheckedChange={() => toggleItem(item.id)}
            />
            <input
              aria-label={`Task: ${item.text || 'Untitled task'}`}
              className={cn(
                'min-w-0 flex-1 rounded-sm bg-transparent px-1 text-[14px] outline-none',
                item.done &&
                  'text-muted-foreground decoration-muted-foreground/60 line-through',
              )}
              onChange={(event) => updateItemText(item.id, event.target.value)}
              onFocus={runtime.startEditing}
              placeholder="Task"
              value={item.text}
            />
            <button
              aria-label={`Remove task: ${item.text || 'Untitled task'}`}
              className="text-muted-foreground hover:text-destructive focus-visible:ring-ring flex size-8 items-center justify-center rounded-md opacity-0 transition-opacity outline-none group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2"
              onClick={() => removeItem(item.id)}
              type="button"
            >
              <HugeiconsIcon icon={XIcon} size={13} />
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
          className="placeholder:text-muted-foreground min-w-0 flex-1 rounded-sm bg-transparent px-1 text-[14px] outline-none"
          onBlur={addItem}
          onChange={(event) => setNewItemText(event.target.value)}
          onFocus={runtime.startEditing}
          onKeyDown={handleAddKeyDown}
          placeholder="Add a task…"
          value={newItemText}
        />
      </div>
    </div>
  );
}
