import type { BlockBodyProps } from '@/blocks/types';

export function CodeBlockBody({ block }: BlockBodyProps) {
  if (block.type !== 'code') return null;

  return (
    <pre className="bg-code text-code-foreground min-h-48 overflow-auto px-4 py-3.5 font-mono text-[12px] leading-6 whitespace-pre-wrap">
      {block.content.code}
    </pre>
  );
}
