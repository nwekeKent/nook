import { useRef, type FocusEvent, type KeyboardEvent } from 'react';
import { ArrowUpRightIcon } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { GlobeSimpleIcon } from '@phosphor-icons/react/dist/csr/GlobeSimple';

import type { BlockBodyProps, LinkBlockData } from '@/blocks/types';
import { useContentEditor } from '@/blocks/use-content-editor';
import { useAutoGrow } from '@/canvas/hooks/use-auto-grow';
import { useWorkspaceStore } from '@/stores/workspace-store';

function getHostname(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function LinkBlockBody({ block, autoFocus }: BlockBodyProps) {
  if (block.type !== 'link') return null;

  return <LinkEditor block={block} autoFocus={autoFocus} />;
}

function LinkEditor({
  block,
  autoFocus,
}: {
  block: LinkBlockData;
  autoFocus?: boolean;
}) {
  const editingBlockId = useWorkspaceStore((state) => state.editingBlockId);
  const isEditing = editingBlockId === block.id;
  const { draft, setDraft, commit } = useContentEditor(
    block.id,
    { url: block.content.url, pageTitle: block.content.pageTitle ?? '' },
    ({ url, pageTitle }) => ({ url, pageTitle: pageTitle || undefined }),
  );
  const measureRef = useRef<HTMLDivElement>(null);

  useAutoGrow(block.id, measureRef, true);

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node)) return;
    commit();
    const store = useWorkspaceStore.getState();
    if (store.editingBlockId === block.id) {
      store.setEditingBlockId(null);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur();
    }
  };

  return (
    <div ref={measureRef} className="h-full min-h-0" onBlur={handleBlur}>
      {isEditing ? (
        <div className="flex min-h-28 flex-col justify-center gap-2 px-4 py-3.5">
          <label className="sr-only" htmlFor={`${block.id}-url`}>
            URL
          </label>
          <input
            autoFocus={autoFocus}
            className="border-card-border bg-card focus-visible:ring-ring/50 w-full rounded-md border px-2.5 py-1.5 text-[13px] outline-none focus-visible:ring-2"
            id={`${block.id}-url`}
            onChange={(event) =>
              setDraft({ ...draft, url: event.target.value })
            }
            onKeyDown={handleKeyDown}
            placeholder="https://example.com"
            value={draft.url}
          />
          <label className="sr-only" htmlFor={`${block.id}-title`}>
            Title
          </label>
          <input
            className="border-card-border bg-card focus-visible:ring-ring/50 w-full rounded-md border px-2.5 py-1.5 text-[13px] outline-none focus-visible:ring-2"
            id={`${block.id}-title`}
            onChange={(event) =>
              setDraft({ ...draft, pageTitle: event.target.value })
            }
            onKeyDown={handleKeyDown}
            placeholder="Page title (optional)"
            value={draft.pageTitle}
          />
        </div>
      ) : (
        <LinkReadView block={block} />
      )}
    </div>
  );
}

function LinkReadView({ block }: { block: LinkBlockData }) {
  const { url, pageTitle } = block.content;
  const hostname = getHostname(url);

  if (!url) {
    return (
      <div className="text-muted-foreground flex min-h-28 items-center justify-center px-4 py-3.5 text-[12px]">
        No URL yet — edit to add one.
      </div>
    );
  }

  return (
    <a
      className="group/link focus-visible:ring-ring flex min-h-28 items-start gap-3 px-4 py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-inset"
      href={url}
      rel="noreferrer"
      target="_blank"
    >
      <span className="bg-card-header text-muted-foreground ring-card-border flex size-10 shrink-0 items-center justify-center rounded-xl ring-1">
        <GlobeSimpleIcon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-card-foreground block text-[13px] font-semibold break-words">
          {pageTitle ?? hostname}
        </span>
        <span className="text-muted-foreground mt-1 block text-[11px] break-all">
          {hostname}
        </span>
      </span>
      <ArrowUpRightIcon
        className="text-muted-foreground mt-0.5 shrink-0 transition-transform duration-150 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
        size={16}
      />
    </a>
  );
}
