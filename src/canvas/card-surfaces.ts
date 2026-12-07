import { blockRegistry, pastelInk } from '@/blocks/block-registry';
import { cardPalette } from '@/blocks/card-meta';
import type { Block } from '@/blocks/types';

// A chosen colour repaints the card in that pastel. Code cards keep their
// dark body, so only the header and border take the colour.
export function cardSurfaces(block: Block) {
  const surface = blockRegistry[block.type].surface;
  if (!block.color) return { surface };
  const palette = cardPalette[block.color];
  if (block.type === 'code') {
    return {
      surface: { ...surface, '--card-border': palette.border },
      headerSurface: {
        ...pastelInk,
        '--card-header': palette.header,
        '--card-accent': '#3b5bb5',
        '--card-accent-soft': '#e8edfa',
      },
    };
  }
  return {
    surface: {
      ...surface,
      ...pastelInk,
      '--card': palette.card,
      '--card-header': palette.header,
      '--card-border': palette.border,
    },
  };
}
