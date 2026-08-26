import { MAX_ZOOM, MIN_ZOOM } from './viewport-constants';
import type { Point, Viewport } from './viewport-types';

const LINE_HEIGHT = 16;
const DELTA_LINE = 1;
const DELTA_PAGE = 2;

export function clampZoom(zoom: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function screenToWorld(point: Point, viewport: Viewport): Point {
  return {
    x: (point.x - viewport.x) / viewport.zoom,
    y: (point.y - viewport.y) / viewport.zoom,
  };
}

export function worldToScreen(point: Point, viewport: Viewport): Point {
  return {
    x: point.x * viewport.zoom + viewport.x,
    y: point.y * viewport.zoom + viewport.y,
  };
}

export function panByScreenDelta(viewport: Viewport, delta: Point): Viewport {
  return {
    ...viewport,
    x: viewport.x + delta.x,
    y: viewport.y + delta.y,
  };
}

export function screenDeltaToWorld(delta: Point, zoom: number): Point {
  return {
    x: delta.x / zoom,
    y: delta.y / zoom,
  };
}

export function zoomAtPoint(
  viewport: Viewport,
  requestedZoom: number,
  anchor: Point,
): Viewport {
  const zoom = clampZoom(requestedZoom);
  const worldPoint = screenToWorld(anchor, viewport);

  return {
    x: anchor.x - worldPoint.x * zoom,
    y: anchor.y - worldPoint.y * zoom,
    zoom,
  };
}

export function normalizeWheelDelta(
  delta: Point,
  deltaMode: number,
  pageHeight: number,
): Point {
  if (deltaMode === DELTA_LINE) {
    return {
      x: delta.x * LINE_HEIGHT,
      y: delta.y * LINE_HEIGHT,
    };
  }

  if (deltaMode === DELTA_PAGE) {
    return {
      x: delta.x * pageHeight,
      y: delta.y * pageHeight,
    };
  }

  return delta;
}
