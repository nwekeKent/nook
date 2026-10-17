import {
  boundsOfRects,
  clampZoom,
  fitBounds,
  nearestVisibleRect,
  normalizeWheelDelta,
  panByScreenDelta,
  rectIntersectsViewport,
  releaseVelocity,
  resizeRect,
  screenDeltaToWorld,
  screenToWorld,
  worldToScreen,
  zoomAtPoint,
} from './geometry';

describe('canvas geometry', () => {
  it('clamps zoom to the supported range', () => {
    expect(clampZoom(0.1)).toBe(0.25);
    expect(clampZoom(1.4)).toBe(1.4);
    expect(clampZoom(3)).toBe(2);
  });

  it('converts between world and screen coordinates', () => {
    const viewport = { x: 120, y: -40, zoom: 1.5 };
    const worldPoint = { x: 80, y: 60 };
    const screenPoint = worldToScreen(worldPoint, viewport);

    expect(screenPoint).toEqual({ x: 240, y: 50 });
    expect(screenToWorld(screenPoint, viewport)).toEqual(worldPoint);
  });

  it('preserves the world point beneath the zoom anchor', () => {
    const viewport = { x: 40, y: 20, zoom: 1 };
    const anchor = { x: 300, y: 180 };
    const worldBefore = screenToWorld(anchor, viewport);
    const nextViewport = zoomAtPoint(viewport, 1.5, anchor);

    expect(screenToWorld(anchor, nextViewport)).toEqual(worldBefore);
  });

  it('pans using screen-space deltas', () => {
    expect(
      panByScreenDelta({ x: 20, y: 30, zoom: 0.5 }, { x: -10, y: 25 }),
    ).toEqual({ x: 10, y: 55, zoom: 0.5 });
  });

  it('normalizes line and page wheel deltas', () => {
    expect(normalizeWheelDelta({ x: 2, y: 3 }, 1, 800)).toEqual({
      x: 32,
      y: 48,
    });
    expect(normalizeWheelDelta({ x: 0, y: 1 }, 2, 800)).toEqual({
      x: 0,
      y: 800,
    });
  });

  it('converts screen drag deltas into world deltas', () => {
    expect(screenDeltaToWorld({ x: 80, y: 40 }, 2)).toEqual({ x: 40, y: 20 });
    expect(screenDeltaToWorld({ x: 30, y: -10 }, 0.5)).toEqual({
      x: 60,
      y: -20,
    });
  });

  it('resizes from an edge while preserving the opposite edge', () => {
    expect(
      resizeRect(
        { x: 100, y: 50, width: 300, height: 200 },
        'nw',
        { x: 250, y: 160 },
        { width: 180, height: 96 },
      ),
    ).toEqual({ x: 220, y: 154, width: 180, height: 96 });
  });

  it('only changes axes represented by the resize direction', () => {
    expect(
      resizeRect(
        { x: 10, y: 20, width: 200, height: 120 },
        'e',
        { x: 40, y: 80 },
        { width: 180, height: 96 },
      ),
    ).toEqual({ x: 10, y: 20, width: 240, height: 120 });
  });

  it('measures the bounds of several rects', () => {
    expect(
      boundsOfRects([
        { x: -100, y: 50, width: 200, height: 100 },
        { x: 300, y: -20, width: 50, height: 50 },
      ]),
    ).toEqual({ x: -100, y: -20, width: 450, height: 170 });
    expect(boundsOfRects([])).toBeNull();
  });

  it('fits bounds into the canvas without zooming past 100%', () => {
    const canvas = { width: 1000, height: 800 };

    const large = fitBounds(
      { x: 0, y: 0, width: 1800, height: 600 },
      canvas,
      100,
    );
    expect(large.zoom).toBeCloseTo(800 / 1800);
    // The bounds' center lands on the canvas center.
    expect(worldToScreen({ x: 900, y: 300 }, large)).toEqual({
      x: 500,
      y: 400,
    });

    const small = fitBounds(
      { x: 40, y: 40, width: 100, height: 100 },
      canvas,
      100,
    );
    expect(small).toEqual({ x: 410, y: 310, zoom: 1 });
  });

  it('detects whether a rect is inside the visible canvas', () => {
    const canvas = { width: 800, height: 600 };
    const viewport = { x: -1000, y: 0, zoom: 1 };

    expect(
      rectIntersectsViewport(
        { x: 0, y: 0, width: 200, height: 100 },
        viewport,
        canvas,
      ),
    ).toBe(false);
    expect(
      rectIntersectsViewport(
        { x: 1100, y: 100, width: 200, height: 100 },
        viewport,
        canvas,
      ),
    ).toBe(true);
  });

  it('picks the nearest card that is on screen', () => {
    const target = { x: 0, y: 0, width: 100, height: 100 };
    const near = { id: 'near', x: 150, y: 0, width: 100, height: 100 };
    const far = { id: 'far', x: 600, y: 0, width: 100, height: 100 };
    const canvas = { width: 1000, height: 800 };

    expect(
      nearestVisibleRect(target, [far, near], { x: 0, y: 0, zoom: 1 }, canvas)
        ?.id,
    ).toBe('near');
    // When the near card is off screen, the visible one wins.
    expect(
      nearestVisibleRect(
        target,
        [far, near],
        { x: -500, y: 0, zoom: 1 },
        canvas,
      )?.id,
    ).toBe('far');
  });

  describe('releaseVelocity', () => {
    const start = { x: 0, y: 0 };
    const sample = (x: number, time: number) => ({ point: { x, y: 0 }, time });

    it('ignores the wobble of a click', () => {
      expect(
        releaseVelocity(start, [sample(0, 0), sample(3, 8)], 8, 5, 2.5),
      ).toEqual({ x: 0, y: 0 });
    });

    it('ignores a flick followed by a pause before release', () => {
      expect(
        releaseVelocity(
          start,
          [sample(0, 0), sample(30, 10), sample(60, 20)],
          320,
          5,
          2.5,
        ),
      ).toEqual({ x: 0, y: 0 });
    });

    it('measures a recent flick over the sample window, clamped', () => {
      const flick = [sample(0, 0), sample(20, 10), sample(40, 20)];
      expect(releaseVelocity(start, flick, 22, 5, 2.5)).toEqual({ x: 2, y: 0 });
      const fast = [sample(0, 0), sample(100, 10)];
      expect(releaseVelocity(start, fast, 12, 5, 2.5)).toEqual({
        x: 2.5,
        y: 0,
      });
    });
  });
});
