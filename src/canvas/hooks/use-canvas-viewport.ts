import {
  useCallback,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import {
  clampZoom,
  normalizeWheelDelta,
  panByScreenDelta,
  zoomAtPoint,
} from '@/canvas/geometry';
import {
  GRID_SIZE,
  INITIAL_VIEWPORT,
  MAX_ZOOM,
  MIN_ZOOM,
  ZOOM_STEP,
} from '@/canvas/viewport-constants';
import type { Point, Viewport } from '@/canvas/viewport-types';
import { useWorkspaceStore } from '@/stores/workspace-store';

type PanGesture = {
  pointerId: number;
  lastPoint: Point;
};

function pointsMatch(a: Point, b: Point) {
  return a.x === b.x && a.y === b.y;
}

export function useCanvasViewport() {
  const canvasRef = useRef<HTMLElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<Viewport>(useWorkspaceStore.getState().viewport);
  const panGestureRef = useRef<PanGesture | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const pendingViewportRef = useRef<Viewport | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const zoom = useWorkspaceStore((state) => state.viewport.zoom);

  const renderViewport = useCallback((viewport: Viewport) => {
    pendingViewportRef.current = viewport;

    if (animationFrameRef.current !== null) return;

    animationFrameRef.current = requestAnimationFrame(() => {
      const pendingViewport = pendingViewportRef.current;
      const canvas = canvasRef.current;
      const world = worldRef.current;

      animationFrameRef.current = null;
      if (!pendingViewport || !canvas || !world) return;

      world.style.transform = `translate3d(${pendingViewport.x}px, ${pendingViewport.y}px, 0) scale(${pendingViewport.zoom})`;
      canvas.style.backgroundPosition = `${pendingViewport.x}px ${pendingViewport.y}px`;

      const gridSize = GRID_SIZE * pendingViewport.zoom;
      canvas.style.backgroundSize = `${gridSize}px ${gridSize}px`;
    });
  }, []);

  const handleWheel = useEffectEvent((event: WheelEvent) => {
    event.preventDefault();

    const delta = normalizeWheelDelta(
      { x: event.deltaX, y: event.deltaY },
      event.deltaMode,
      canvasRef.current?.clientHeight ?? 0,
    );

    if (event.ctrlKey || event.metaKey) {
      const requestedZoom =
        viewportRef.current.zoom * Math.exp(-delta.y * 0.0025);
      commitViewport(
        zoomAtPoint(
          viewportRef.current,
          requestedZoom,
          getCanvasPoint(event.clientX, event.clientY),
        ),
      );
      return;
    }

    commitViewport(
      panByScreenDelta(viewportRef.current, {
        x: -delta.x,
        y: -delta.y,
      }),
    );
  });

  useLayoutEffect(() => {
    const initialViewport = useWorkspaceStore.getState().viewport;
    const canvas = canvasRef.current;
    viewportRef.current = initialViewport;
    renderViewport(initialViewport);
    canvas?.addEventListener('wheel', handleWheel, { passive: false });

    const unsubscribe = useWorkspaceStore.subscribe((state) => {
      viewportRef.current = state.viewport;
      renderViewport(state.viewport);
    });

    return () => {
      unsubscribe();
      canvas?.removeEventListener('wheel', handleWheel);
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [renderViewport]);

  function previewViewport(viewport: Viewport) {
    viewportRef.current = viewport;
    renderViewport(viewport);
  }

  function commitViewport(viewport: Viewport) {
    viewportRef.current = viewport;
    useWorkspaceStore.getState().setViewport(viewport);
  }

  function getCanvasPoint(clientX: number, clientY: number): Point {
    const bounds = canvasRef.current?.getBoundingClientRect();

    return {
      x: clientX - (bounds?.left ?? 0),
      y: clientY - (bounds?.top ?? 0),
    };
  }

  function getCanvasCenter(): Point {
    const canvas = canvasRef.current;

    return {
      x: (canvas?.clientWidth ?? 0) / 2,
      y: (canvas?.clientHeight ?? 0) / 2,
    };
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0) return;

    const target = event.target;
    if (target instanceof Element && target.closest('[data-block]')) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    useWorkspaceStore.getState().clearSelection();
    panGestureRef.current = {
      pointerId: event.pointerId,
      lastPoint: { x: event.clientX, y: event.clientY },
    };
    worldRef.current?.style.setProperty('will-change', 'transform');
    setIsPanning(true);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    const gesture = panGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;

    const point = { x: event.clientX, y: event.clientY };
    if (pointsMatch(point, gesture.lastPoint)) return;

    const nextViewport = panByScreenDelta(viewportRef.current, {
      x: point.x - gesture.lastPoint.x,
      y: point.y - gesture.lastPoint.y,
    });

    gesture.lastPoint = point;
    previewViewport(nextViewport);
  }

  function endPan(event: ReactPointerEvent<HTMLElement>) {
    const gesture = panGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    panGestureRef.current = null;
    worldRef.current?.style.removeProperty('will-change');
    setIsPanning(false);
    commitViewport(viewportRef.current);
  }

  function changeZoom(delta: number) {
    const requestedZoom = Math.round((zoom + delta) * 100) / 100;
    commitViewport(
      zoomAtPoint(
        viewportRef.current,
        clampZoom(requestedZoom),
        getCanvasCenter(),
      ),
    );
  }

  function resetView() {
    commitViewport(INITIAL_VIEWPORT);
  }

  return {
    canvasViewProps: {
      canvasRef,
      isPanning,
      onPointerCancel: endPan,
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: endPan,
      worldRef,
    },
    zoomControlsProps: {
      canZoomIn: zoom < MAX_ZOOM,
      canZoomOut: zoom > MIN_ZOOM,
      onReset: resetView,
      onZoomIn: () => changeZoom(ZOOM_STEP),
      onZoomOut: () => changeZoom(-ZOOM_STEP),
      zoomPercent: Math.round(zoom * 100),
    },
  };
}
