import type { BlockBodyProps } from '@/blocks/types';

export function NoteBlockBody({ block }: BlockBodyProps) {
  if (block.type !== 'note') return null;

  return (
    <div className="flex min-h-36 flex-col px-4 py-3.5">
      <p className="text-card-foreground text-[14px] leading-[1.55]">
        {block.content.text}
      </p>
    </div>
  );
}
