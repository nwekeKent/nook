import type { Point } from '@/canvas/viewport-types';

// A press only becomes a drag once it has been held this long without
// wandering. Quick clicks while the cursor is moving stay clicks.
export const HOLD_TO_DRAG_MS = 150;
export const HOLD_SLOP_PX = 5;

export function isPrimaryButtonHeld(event: { buttons: number }) {
  return (event.buttons & 1) === 1;
}

export function exceedsSlop(start: Point, x: number, y: number) {
  return Math.hypot(x - start.x, y - start.y) > HOLD_SLOP_PX;
}
