import { freeSpot, rectsIntersect, tidyLayout } from '@/canvas/arrange';
import { GRID_SIZE } from '@/canvas/viewport-constants';

describe('tidyLayout', () => {
  it('returns nothing for no cards', () => {
    expect(tidyLayout([])).toEqual({});
  });

  it('lays cards out in rows of about √n, in reading order, on the grid', () => {
    const positions = tidyLayout([
      { id: 'c', x: 500, y: 410, width: 200, height: 100 },
      { id: 'a', x: 101, y: 98, width: 200, height: 150 },
      { id: 'd', x: 90, y: 700, width: 200, height: 100 },
      { id: 'b', x: 600, y: 120, width: 200, height: 100 },
    ]);

    // Two columns; the origin is the group's top-left, snapped to the grid.
    expect(positions.a).toEqual({ x: 96, y: 96 });
    expect(positions.b).toEqual({ x: 96 + 240, y: 96 });
    // The second row starts below the taller card of the first.
    expect(positions.c).toEqual({ x: 96, y: 96 + 192 });
    expect(positions.d).toEqual({ x: 96 + 240, y: 96 + 192 });
    for (const { x, y } of Object.values(positions)) {
      expect(x % GRID_SIZE).toBe(0);
      expect(y % GRID_SIZE).toBe(0);
    }
  });

  it('never overlaps cards', () => {
    const rects = Array.from({ length: 7 }, (_, index) => ({
      id: `card-${index}`,
      x: index * 13,
      y: index * 7,
      width: 150 + index * 40,
      height: 90 + index * 25,
    }));
    const positions = tidyLayout(rects);
    const placed = rects.map((rect) => ({ ...rect, ...positions[rect.id] }));
    for (const a of placed) {
      for (const b of placed) {
        if (a !== b) expect(rectsIntersect(a, b)).toBe(false);
      }
    }
  });
});

describe('rectsIntersect', () => {
  const base = { x: 0, y: 0, width: 100, height: 100 };

  it('detects overlap and ignores rects that only touch', () => {
    expect(
      rectsIntersect(base, { x: 50, y: 50, width: 100, height: 100 }),
    ).toBe(true);
    expect(rectsIntersect(base, { x: 100, y: 0, width: 50, height: 50 })).toBe(
      false,
    );
    expect(rectsIntersect(base, { x: 10, y: 10, width: 5, height: 5 })).toBe(
      true,
    );
  });
});

describe('freeSpot', () => {
  it('keeps the start when it is free, and moves down past cards otherwise', () => {
    const size = { width: 100, height: 100 };
    expect(freeSpot(size, { x: 0, y: 0 }, [])).toEqual({ x: 0, y: 0 });

    const obstacles = [
      { x: 0, y: 0, width: 200, height: 100 },
      { x: 50, y: 120, width: 50, height: 50 },
    ];
    // Below the first card (ends at 100, plus a gap: 144), which still hits
    // the second (ends at 170, plus a gap: 216).
    expect(freeSpot(size, { x: 0, y: 0 }, obstacles)).toEqual({ x: 0, y: 216 });
  });
});
