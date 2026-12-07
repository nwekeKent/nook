import { motion } from 'motion/react';

import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

const RING_OUTSET = 6;

// A ring that pulses around the card search just jumped to, then fades.
// Drawn inside the canvas world so it pans and zooms with the card.
export function SearchFlash() {
  const flash = useCanvasToolStore((state) => state.flash);
  const clearFlash = useCanvasToolStore((state) => state.clearFlash);
  const block = useWorkspaceStore((state) =>
    flash ? state.blocks[flash.id] : undefined,
  );
  if (!flash || !block) return null;

  return (
    <motion.div
      animate={{ opacity: [0, 1, 1, 0] }}
      aria-hidden="true"
      className="border-accent-brand pointer-events-none absolute rounded-[18px] border-2"
      data-search-flash={block.id}
      initial={{ opacity: 0 }}
      key={flash.key}
      onAnimationComplete={clearFlash}
      style={{
        left: block.x - RING_OUTSET,
        top: block.y - RING_OUTSET,
        width: block.width + RING_OUTSET * 2,
        height: block.height + RING_OUTSET * 2,
        zIndex: 2147483646,
      }}
      transition={{ duration: 1.4, times: [0, 0.15, 0.6, 1], ease: 'easeOut' }}
    />
  );
}
