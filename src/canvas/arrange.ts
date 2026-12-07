import { GRID_SIZE } from '@/canvas/viewport-constants';

type Rect = { id: string; x: number; y: number; width: number; height: number };

const TIDY_GAP = GRID_SIZE;

function snapToGrid(value: number) {
  return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

// Rounds up, so the gap between cards never shrinks below one step.
function ceilToGrid(value: number) {
  return Math.ceil(value / GRID_SIZE) * GRID_SIZE;
}

// Lays cards out in rows of about √n, in reading order (top to bottom, then
// left to right), starting at the group's top-left corner. Each row is as
// tall as its tallest card, with one grid step between cards.
export function tidyLayout(
  rects: readonly Rect[],
  // Where the grid starts. Defaults to the group's own top-left corner.
  origin?: { x: number; y: number },
): Record<string, { x: number; y: number }> {
  if (rects.length === 0) return {};
  const columns = Math.ceil(Math.sqrt(rects.length));
  const ordered = [...rects].sort((a, b) => a.y - b.y || a.x - b.x);
  const originX = snapToGrid(
    origin?.x ?? Math.min(...rects.map((rect) => rect.x)),
  );
  const originY = snapToGrid(
    origin?.y ?? Math.min(...rects.map((rect) => rect.y)),
  );

  const positions: Record<string, { x: number; y: number }> = {};
  let y = originY;
  for (let start = 0; start < ordered.length; start += columns) {
    const row = ordered.slice(start, start + columns);
    let x = originX;
    for (const rect of row) {
      positions[rect.id] = { x, y };
      x += ceilToGrid(rect.width + TIDY_GAP);
    }
    y += ceilToGrid(Math.max(...row.map((rect) => rect.height)) + TIDY_GAP);
  }
  return positions;
}

export function rectsIntersect(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

// The first spot at or below `start` where a box of this size overlaps none
// of `obstacles`, moving down past each card it hits. Stays on the grid.
export function freeSpot(
  size: { width: number; height: number },
  start: { x: number; y: number },
  obstacles: readonly { x: number; y: number; width: number; height: number }[],
) {
  const spot = { x: snapToGrid(start.x), y: snapToGrid(start.y) };
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const hit = obstacles.find((obstacle) =>
      rectsIntersect({ ...spot, ...size }, obstacle),
    );
    if (!hit) break;
    spot.y = ceilToGrid(hit.y + hit.height + TIDY_GAP);
  }
  return spot;
}
