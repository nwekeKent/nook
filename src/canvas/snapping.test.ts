import { snapRect, snapResize } from './snapping';

const options = { threshold: 6, gridSize: 24 };

describe('snapRect', () => {
  it('snaps to the grid when nothing lines up', () => {
    expect(
      snapRect({ x: 37, y: 61, width: 100, height: 80 }, [], options),
    ).toEqual({ x: 48, y: 72, guides: [] });
  });

  it('leaves the position alone with the grid off and nothing near', () => {
    expect(
      snapRect({ x: 37, y: 61, width: 100, height: 80 }, [], {
        ...options,
        gridSize: 0,
      }),
    ).toEqual({ x: 37, y: 61, guides: [] });
  });

  it('lines up left edges and draws a guide across both cards', () => {
    const result = snapRect(
      { x: 104, y: 300, width: 100, height: 80 },
      [{ x: 100, y: 0, width: 240, height: 120 }],
      options,
    );

    expect(result.x).toBe(100);
    // Nothing lines up vertically, so y falls back to the grid.
    expect(result.y).toBe(312);
    expect(result.guides).toEqual([
      { axis: 'x', position: 100, start: 0, end: 392 },
    ]);
  });

  it('lines up centres and opposite edges', () => {
    const other = { x: 0, y: 0, width: 200, height: 100 };

    // Centre to centre: 50 + 100 / 2 = 100 = the other's centre.
    expect(
      snapRect({ x: 53, y: 400, width: 100, height: 40 }, [other], options).x,
    ).toBe(50);
    // Top edge to the other's bottom edge.
    expect(
      snapRect({ x: 500, y: 104, width: 100, height: 40 }, [other], options).y,
    ).toBe(100);
  });

  it('prefers the closest line and ignores lines past the threshold', () => {
    const result = snapRect(
      { x: 205, y: 0, width: 100, height: 40 },
      [
        { x: 200, y: 200, width: 50, height: 50 },
        { x: 207, y: 400, width: 50, height: 50 },
        { x: 330, y: 600, width: 50, height: 50 },
      ],
      options,
    );

    // 2 away beats 5 away; the third card is out of range.
    expect(result.x).toBe(207);
    // Its left edge meets the second card's left, its centre that card's right.
    expect(result.guides.filter((guide) => guide.axis === 'x')).toEqual([
      { axis: 'x', position: 207, start: 0, end: 450 },
      { axis: 'x', position: 257, start: 0, end: 450 },
    ]);
  });
});

describe('snapResize', () => {
  const min = { width: 120, height: 80 };
  const other = { x: 400, y: 0, width: 200, height: 300 };

  it('snaps the moving right edge to a card edge, with a guide', () => {
    const result = snapResize(
      { x: 100, y: 100, width: 296, height: 130 },
      { x: 'end' },
      [other],
      options,
      min,
    );

    expect(result.rect).toEqual({ x: 100, y: 100, width: 300, height: 130 });
    expect(result.guides).toEqual([
      { axis: 'x', position: 400, start: 0, end: 300 },
    ]);
  });

  it('falls back to the grid and moves a top-left corner on both axes', () => {
    const result = snapResize(
      { x: 37, y: 61, width: 200, height: 200 },
      { x: 'start', y: 'start' },
      [],
      options,
      min,
    );

    // The right and bottom edges stay at 237 and 261.
    expect(result.rect).toEqual({ x: 48, y: 72, width: 189, height: 189 });
    expect(result.guides).toEqual([]);
  });

  it('keeps an edge put when snapping would go under the minimum size', () => {
    const result = snapResize(
      { x: 0, y: 0, width: 130, height: 100 },
      { x: 'end' },
      [],
      { ...options, gridSize: 300 },
      min,
    );

    expect(result.rect.width).toBe(130);
  });
});
