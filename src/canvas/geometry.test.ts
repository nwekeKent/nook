import {
  clampZoom,
  normalizeWheelDelta,
  panByScreenDelta,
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
});
