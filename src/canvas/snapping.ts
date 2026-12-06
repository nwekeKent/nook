export type SnapRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

// A line drawn while dragging. `axis: 'x'` is a vertical line at x =
// `position`, running from `start` to `end` on the y axis; 'y' is horizontal.
export type SnapGuide = {
  axis: 'x' | 'y';
  position: number;
  start: number;
  end: number;
};

export type SnapResult = {
  x: number;
  y: number;
  guides: SnapGuide[];
};

type SnapOptions = {
  // How close, in world units, an edge or centre must be to line up.
  threshold: number;
  // Falls back to this grid when nothing lines up. 0 turns the grid off.
  gridSize: number;
};

// Left or top edge, centre, right or bottom edge.
const ANCHORS = [0, 0.5, 1];
// Positions closer than this count as the same line when drawing guides.
const LINE_EPSILON = 0.5;

function span(rect: SnapRect, axis: 'x' | 'y') {
  return axis === 'x'
    ? { position: rect.x, size: rect.width }
    : { position: rect.y, size: rect.height };
}

function snapAxis(
  rect: SnapRect,
  others: SnapRect[],
  axis: 'x' | 'y',
  { threshold, gridSize }: SnapOptions,
) {
  const { position, size } = span(rect, axis);
  let bestDelta: number | null = null;

  for (const other of others) {
    const target = span(other, axis);
    for (const from of ANCHORS) {
      for (const to of ANCHORS) {
        const delta =
          target.position + target.size * to - (position + size * from);
        if (
          Math.abs(delta) <= threshold &&
          (bestDelta === null || Math.abs(delta) < Math.abs(bestDelta))
        ) {
          bestDelta = delta;
        }
      }
    }
  }

  if (bestDelta !== null) return position + bestDelta;
  if (gridSize > 0) return Math.round(position / gridSize) * gridSize;
  return position;
}

function guidesFor(
  rect: SnapRect,
  others: SnapRect[],
  axis: 'x' | 'y',
): SnapGuide[] {
  const cross = axis === 'x' ? 'y' : 'x';
  const own = span(rect, axis);
  const ownCross = span(rect, cross);
  const guides: SnapGuide[] = [];

  for (const from of ANCHORS) {
    const line = own.position + own.size * from;
    let start = ownCross.position;
    let end = ownCross.position + ownCross.size;
    let matched = false;

    for (const other of others) {
      const target = span(other, axis);
      const lines = ANCHORS.map((to) => target.position + target.size * to);
      if (!lines.some((value) => Math.abs(value - line) < LINE_EPSILON)) {
        continue;
      }
      const otherCross = span(other, cross);
      start = Math.min(start, otherCross.position);
      end = Math.max(end, otherCross.position + otherCross.size);
      matched = true;
    }

    if (matched) guides.push({ axis, position: line, start, end });
  }

  return guides;
}

// Lines a dragged card up with the edges and centres of the other cards, and
// otherwise snaps its top-left corner to the grid. Each axis snaps on its own.
export function snapRect(
  rect: SnapRect,
  others: SnapRect[],
  options: SnapOptions,
): SnapResult {
  const snapped = {
    ...rect,
    x: snapAxis(rect, others, 'x', options),
    y: snapAxis(rect, others, 'y', options),
  };

  return {
    x: snapped.x,
    y: snapped.y,
    guides: [
      ...guidesFor(snapped, others, 'x'),
      ...guidesFor(snapped, others, 'y'),
    ],
  };
}
