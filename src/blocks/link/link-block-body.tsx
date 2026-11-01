import {
  useLayoutEffect,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowUpRight01Icon, GlobeIcon } from '@hugeicons/core-free-icons';

import type { BlockBodyProps, LinkBlockData } from '@/blocks/types';
import { normalizeHttpUrl } from '@/blocks/link/url';
import { useContentEditor } from '@/blocks/use-content-editor';
import { useAutoGrow } from '@/canvas/hooks/use-auto-grow';

export function LinkBlockBody({ block, autoFocus, runtime }: BlockBodyProps) {
  if (block.type !== 'link') return null;

  return <LinkEditor block={block} autoFocus={autoFocus} runtime={runtime} />;
}

function LinkEditor({
  block,
  autoFocus,
  runtime,
}: {
  block: LinkBlockData;
  autoFocus?: boolean;
  runtime: BlockBodyProps['runtime'];
}) {
  const isEditing = runtime.editing;
  const { draft, setDraft, commit } = useContentEditor(
    block.id,
    { url: block.content.url, pageTitle: block.content.pageTitle ?? '' },
    ({ url, pageTitle }) => ({
      url,
      pageTitle: pageTitle.trim() || undefined,
      ...faviconContent(url, block.content.favicon),
    }),
    () => {
      const current = runtime.getBlock();
      return current?.type === 'link' ? current.content : undefined;
    },
    (content) => runtime.commitContent('link', content),
  );
  const measureRef = useRef<HTMLDivElement>(null);
  const normalizedUrl = normalizeHttpUrl(draft.url);
  const urlError = normalizedUrl.error;

  const { resizeHeight } = runtime;
  const shrinkPendingRef = useRef(false);

  useAutoGrow(measureRef, block.height, isEditing, resizeHeight, true);

  // The edit form is taller than the saved link. Once editing ends, fit the card
  // to the link instead of keeping the height the form needed. Only this
  // transition shrinks, so a height the user set by hand is left alone.
  useLayoutEffect(() => {
    if (isEditing) {
      shrinkPendingRef.current = true;
      return;
    }
    if (!shrinkPendingRef.current) return;
    shrinkPendingRef.current = false;

    const body = measureRef.current;
    const content = body?.firstElementChild;
    if (!body || !(content instanceof HTMLElement)) return;

    const target = content.offsetHeight + (block.height - body.clientHeight);
    if (Math.abs(target - block.height) > 1) resizeHeight(target);
  }, [block.height, isEditing, resizeHeight]);

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node)) return;
    const nextDraft = {
      ...draft,
      url: normalizedUrl.url ?? draft.url.trim(),
    };
    setDraft(nextDraft);
    commit(nextDraft);
    runtime.stopEditing();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur();
    }
  };

  return (
    <div ref={measureRef} className="h-full min-h-0" onBlur={handleBlur}>
      {isEditing ? (
        <div className="flex min-h-28 flex-col justify-center gap-1.5 px-4 py-3.5">
          <label
            className="text-card-foreground text-[12px] font-medium"
            htmlFor={`${block.id}-url`}
          >
            URL
          </label>
          <input
            aria-describedby={urlError ? `${block.id}-url-error` : undefined}
            aria-invalid={urlError ? true : undefined}
            autoFocus={autoFocus}
            className="border-card-border bg-card aria-invalid:border-destructive w-full rounded-md border px-2.5 py-2 text-[16px] outline-none sm:text-[14px]"
            id={`${block.id}-url`}
            inputMode="url"
            onChange={(event) =>
              setDraft({ ...draft, url: event.target.value })
            }
            onKeyDown={handleKeyDown}
            placeholder="https://example.com"
            value={draft.url}
          />
          {urlError ? (
            <p
              className="text-destructive text-[12px] leading-4"
              id={`${block.id}-url-error`}
              role="alert"
            >
              {urlError}
            </p>
          ) : null}
          <label
            className="text-card-foreground mt-0.5 text-[12px] font-medium"
            htmlFor={`${block.id}-title`}
          >
            Title
          </label>
          <input
            className="border-card-border bg-card w-full rounded-md border px-2.5 py-2 text-[16px] outline-none sm:text-[14px]"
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

function faviconContent(url: string, current?: string) {
  const normalizedUrl = normalizeHttpUrl(url).url;
  if (normalizedUrl) {
    return { favicon: new URL('/favicon.ico', normalizedUrl).href };
  }
  return current ? { favicon: current } : {};
}

function LinkReadView({ block }: { block: LinkBlockData }) {
  const { url, pageTitle } = block.content;
  const normalizedUrl = normalizeHttpUrl(url);

  if (!url) {
    return (
      <div className="text-muted-foreground flex min-h-16 items-center justify-center px-4 py-3.5 text-[13px]">
        No URL yet. Edit to add one.
      </div>
    );
  }

  if (!normalizedUrl.url) {
    return (
      <div
        className="text-destructive flex min-h-16 items-center justify-center px-4 py-3.5 text-[13px]"
        role="status"
      >
        This link has an invalid or unsafe URL. Edit it before opening.
      </div>
    );
  }

  const hostname = new URL(normalizedUrl.url).hostname;
  const favicon = normalizeHttpUrl(block.content.favicon ?? '').url || null;

  return (
    <a
      className="group/link focus-visible:ring-ring hover:bg-muted flex items-start gap-3 px-4 py-3.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
      href={normalizedUrl.url}
      rel="noopener noreferrer"
      target="_blank"
    >
      <span className="text-type-link bg-type-link-soft relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg">
        <HugeiconsIcon icon={GlobeIcon} size={17} />
        {favicon ? <LinkFavicon key={favicon} src={favicon} /> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-card-foreground block text-[14px] font-semibold break-words">
          {pageTitle ?? hostname}
        </span>
        <span className="text-muted-foreground mt-1 block font-mono text-[11.5px] break-all">
          {hostname}
        </span>
      </span>
      <HugeiconsIcon
        icon={ArrowUpRight01Icon}
        className="text-muted-foreground mt-0.5 shrink-0 transition-transform duration-150 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
        size={16}
      />
    </a>
  );
}

function LinkFavicon({ src }: { src: string }) {
  return (
    <img
      alt=""
      className="bg-type-link-soft absolute inset-0 size-full object-contain p-1.5"
      onError={(event) => event.currentTarget.remove()}
      src={src}
    />
  );
}
