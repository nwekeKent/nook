import { ArrowUpRightIcon } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { GlobeSimpleIcon } from '@phosphor-icons/react/dist/csr/GlobeSimple';

import type { BlockBodyProps } from '@/blocks/types';

function getHostname(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function LinkBlockBody({ block }: BlockBodyProps) {
  if (block.type !== 'link') return null;

  const { url, pageTitle } = block.content;
  const hostname = getHostname(url);

  return (
    <a
      className="group/link focus-visible:ring-ring flex min-h-28 items-center gap-3 px-4 py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-inset"
      href={url}
      rel="noreferrer"
      target="_blank"
    >
      <span className="bg-card-header text-muted-foreground ring-card-border flex size-10 shrink-0 items-center justify-center rounded-xl ring-1">
        <GlobeSimpleIcon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-card-foreground block truncate text-[13px] font-semibold">
          {pageTitle ?? hostname}
        </span>
        <span className="text-muted-foreground mt-1 block truncate text-[11px]">
          {hostname}
        </span>
      </span>
      <ArrowUpRightIcon
        className="text-muted-foreground shrink-0 transition-transform duration-150 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
        size={16}
      />
    </a>
  );
}
