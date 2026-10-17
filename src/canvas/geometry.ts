import { MAX_ZOOM, MIN_ZOOM } from './viewport-constants';
import type { Point, Viewport } from './viewport-types';
import type { ResizeDirection } from './hooks/use-block-resize';

type Rect = { x: number; y: number; width: number; height: number };
type Size = Pick<Rect, 'width' | 'height'>;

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

export function resizeRect(
  rect: Rect,
  direction: ResizeDirection,
  delta: Point,
  minSize: Size,
): Rect {
  const fromLeft = direction.includes('w');
  const fromTop = direction.includes('n');
  const horizontal = direction.includes('e') || fromLeft;
  const vertical = direction.includes('s') || fromTop;
  const width = horizontal
    ? Math.max(minSize.width, rect.width + (fromLeft ? -delta.x : delta.x))
    : rect.width;
  const height = vertical
    ? Math.max(minSize.height, rect.height + (fromTop ? -delta.y : delta.y))
    : rect.height;

  return {
    x: horizontal && fromLeft ? rect.x + rect.width - width : rect.x,
    y: vertical && fromTop ? rect.y + rect.height - height : rect.y,
    width,
    height,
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

export function boundsOfRects(rects: Rect[]): Rect | null {
  if (rects.length === 0) return null;
  const left = Math.min(...rects.map((rect) => rect.x));
  const top = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * Centers world-space bounds in the canvas. Fitting never zooms past 100%, so
 * a single small card is shown at its natural size rather than blown up.
 */
export function fitBounds(
  bounds: Rect,
  canvas: Size,
  padding: number,
  maxZoom = 1,
): Viewport {
  const availableWidth = Math.max(1, canvas.width - padding * 2);
  const availableHeight = Math.max(1, canvas.height - padding * 2);
  const zoom = clampZoom(
    Math.min(
      maxZoom,
      availableWidth / bounds.width,
      availableHeight / bounds.height,
    ),
  );
  return {
    x: canvas.width / 2 - (bounds.x + bounds.width / 2) * zoom,
    y: canvas.height / 2 - (bounds.y + bounds.height / 2) * zoom,
    zoom,
  };
}

/**
 * The rect whose center is closest to `target`'s center. With a measured
 * canvas, only rects at least partly on screen are considered, so focus never
 * jumps somewhere the user can't see.
 */
export function nearestVisibleRect<T extends Rect>(
  target: Rect,
  candidates: T[],
  viewport: Viewport,
  canvas: Size,
): T | undefined {
  const measured = canvas.width > 0 && canvas.height > 0;
  const center = (rect: Rect) => ({
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
  });
  const origin = center(target);
  let nearest: T | undefined;
  let nearestDistance = Infinity;
  for (const candidate of candidates) {
    if (measured && !rectIntersectsViewport(candidate, viewport, canvas)) {
      continue;
    }
    const point = center(candidate);
    const distance = Math.hypot(point.x - origin.x, point.y - origin.y);
    if (distance < nearestDistance) {
      nearest = candidate;
      nearestDistance = distance;
    }
  }
  return nearest;
}

export function rectIntersectsViewport(
  rect: Rect,
  viewport: Viewport,
  canvas: Size,
): boolean {
  const topLeft = worldToScreen(rect, viewport);
  const right = topLeft.x + rect.width * viewport.zoom;
  const bottom = topLeft.y + rect.height * viewport.zoom;
  return (
    right > 0 &&
    bottom > 0 &&
    topLeft.x < canvas.width &&
    topLeft.y < canvas.height
  );
}

export type PointerSample = { point: Point; time: number };

const VELOCITY_WINDOW_MS = 100;
const MAX_SAMPLE_AGE_MS = 80;

/**
 * Release velocity for pan momentum, in px/ms. Returns zero for a click with a
 * little wobble (total travel within `slop`) and when the pointer paused
 * before release, so only a real, recent flick coasts.
 */
export function releaseVelocity(
  start: Point,
  samples: PointerSample[],
  releasedAt: number,
  slop: number,
  maxVelocity: number,
): Point {
  const last = samples.at(-1);
  if (!last) return { x: 0, y: 0 };
  const travel = Math.hypot(last.point.x - start.x, last.point.y - start.y);
  if (travel <= slop || releasedAt - last.time > MAX_SAMPLE_AGE_MS) {
    return { x: 0, y: 0 };
  }

  const recent = samples.filter(
    (sample) => last.time - sample.time <= VELOCITY_WINDOW_MS,
  );
  const first = recent[0];
  const elapsed = last.time - first.time;
  if (elapsed <= 0) return { x: 0, y: 0 };

  const clamp = (value: number) =>
    Math.max(-maxVelocity, Math.min(maxVelocity, value));
  return {
    x: clamp((last.point.x - first.point.x) / elapsed),
    y: clamp((last.point.y - first.point.y) / elapsed),
  };
}
