import {
  useCallback,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { animate } from 'motion/react';

import {
  boundsOfRects,
  clampZoom,
  fitBounds,
  normalizeWheelDelta,
  panByScreenDelta,
  releaseVelocity,
  type PointerSample,
  zoomAtPoint,
} from '@/canvas/geometry';
import {
  GRID_SIZE,
  MAX_ZOOM,
  MIN_ZOOM,
  ZOOM_STEP,
} from '@/canvas/viewport-constants';
import type { Point, Viewport } from '@/canvas/viewport-types';
import { HOLD_SLOP_PX, isPrimaryButtonHeld } from '@/canvas/hooks/pointer';
import { rectsIntersect } from '@/canvas/arrange';
import { viewportFocusing } from '@/canvas/search';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { isOnCanvas } from '@/stores/slices/blocks-slice';
import { useWorkspaceStore } from '@/stores/workspace-store';

type PanGesture = {
  pointerId: number;
  startPoint: Point;
  lastPoint: Point;
  samples: PointerSample[];
};

type MarqueeGesture = {
  pointerId: number;
  start: Point;
  // Shift+drag adds to whatever was already selected.
  baseSelection: Set<string>;
};

type ViewportAnimation = {
  stop: () => void;
};

const MOMENTUM_THRESHOLD = 0.35;
const MOMENTUM_MAX_VELOCITY = 2.5;
const MOMENTUM_DISTANCE = 180;
const SAMPLE_WINDOW_MS = 100;
// Leaves room for the floating header, toolbar, and zoom controls.
const FIT_PADDING = 96;

function pointsMatch(a: Point, b: Point) {
  return a.x === b.x && a.y === b.y;
}

export function useCanvasViewport() {
  const canvasRef = useRef<HTMLElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<Viewport>(useWorkspaceStore.getState().viewport);
  const panGestureRef = useRef<PanGesture | null>(null);
  const marqueeRef = useRef<MarqueeGesture | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const pendingViewportRef = useRef<Viewport | null>(null);
  const viewportAnimationRef = useRef<ViewportAnimation | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const zoom = useWorkspaceStore((state) => state.viewport.zoom);
  const hasBlocks = useWorkspaceStore((state) =>
    Object.values(state.blocks).some(isOnCanvas),
  );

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
    const target = event.target;
    const cardScroller =
      target instanceof Element
        ? target.closest<HTMLElement>('[data-card-scroll]')
        : null;
    const canScrollCard =
      cardScroller &&
      ((event.deltaY < 0 && cardScroller.scrollTop > 0) ||
        (event.deltaY > 0 &&
          cardScroller.scrollTop + cardScroller.clientHeight <
            cardScroller.scrollHeight));
    if (!event.ctrlKey && !event.metaKey && canScrollCard) {
      return;
    }

    event.preventDefault();

    const delta = normalizeWheelDelta(
      { x: event.deltaX, y: event.deltaY },
      event.deltaMode,
      canvasRef.current?.clientHeight ?? 0,
    );

    if (event.ctrlKey || event.metaKey) {
      const requestedZoom =
        viewportRef.current.zoom * Math.exp(-delta.y * 0.0025);
      stopViewportAnimation();
      commitViewport(
        zoomAtPoint(
          viewportRef.current,
          clampZoom(requestedZoom),
          getCanvasPoint(event.clientX, event.clientY),
        ),
      );
      return;
    }

    stopViewportAnimation();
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

    const updateCanvasSize = () => {
      if (!canvas) return;
      useWorkspaceStore.getState().setCanvasSize({
        width: canvas.clientWidth,
        height: canvas.clientHeight,
      });
    };
    updateCanvasSize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateCanvasSize)
        : null;
    if (canvas) resizeObserver?.observe(canvas);

    const unsubscribe = useWorkspaceStore.subscribe((state) => {
      viewportRef.current = state.viewport;
      renderViewport(state.viewport);
    });

    return () => {
      unsubscribe();
      resizeObserver?.disconnect();
      canvas?.removeEventListener('wheel', handleWheel);
      viewportAnimationRef.current?.stop();
      viewportAnimationRef.current = null;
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

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function stopViewportAnimation(commitCurrent = true) {
    const wasAnimating = viewportAnimationRef.current !== null;
    viewportAnimationRef.current?.stop();
    viewportAnimationRef.current = null;
    if (wasAnimating && commitCurrent) commitViewport(viewportRef.current);
  }

  function beginCanvasInteraction() {
    stopViewportAnimation();
    return viewportRef.current;
  }

  function commitAnimatedViewport(viewport: Viewport) {
    previewViewport(viewport);
    commitViewport(viewport);
  }

  function animateZoom(targetZoom: number, anchor: Point) {
    stopViewportAnimation();

    const start = viewportRef.current;
    const zoom = clampZoom(targetZoom);
    if (prefersReducedMotion() || start.zoom === zoom) {
      commitAnimatedViewport(zoomAtPoint(start, zoom, anchor));
      return;
    }

    const worldPoint = {
      x: (anchor.x - start.x) / start.zoom,
      y: (anchor.y - start.y) / start.zoom,
    };
    const controls = animate(start.zoom, zoom, {
      type: 'spring',
      visualDuration: 0.3,
      stiffness: 180,
      damping: 26,
      onUpdate: (nextZoom) => {
        previewViewport({
          x: anchor.x - worldPoint.x * nextZoom,
          y: anchor.y - worldPoint.y * nextZoom,
          zoom: nextZoom,
        });
      },
      onComplete: () => {
        viewportAnimationRef.current = null;
        commitViewport(viewportRef.current);
      },
    });
    viewportAnimationRef.current = controls;
  }

  function animateTo(target: Viewport) {
    stopViewportAnimation();

    const start = viewportRef.current;
    if (
      prefersReducedMotion() ||
      (start.x === target.x &&
        start.y === target.y &&
        start.zoom === target.zoom)
    ) {
      commitAnimatedViewport(target);
      return;
    }

    const controls = animate(0, 1, {
      type: 'spring',
      visualDuration: 0.3,
      stiffness: 180,
      damping: 26,
      onUpdate: (progress) => {
        previewViewport({
          x: start.x + (target.x - start.x) * progress,
          y: start.y + (target.y - start.y) * progress,
          zoom: start.zoom + (target.zoom - start.zoom) * progress,
        });
      },
      onComplete: () => {
        viewportAnimationRef.current = null;
        commitViewport(target);
      },
    });
    viewportAnimationRef.current = controls;
  }

  function animatePanMomentum(velocity: Point) {
    stopViewportAnimation();

    const start = viewportRef.current;
    const distance = {
      x: velocity.x * MOMENTUM_DISTANCE,
      y: velocity.y * MOMENTUM_DISTANCE,
    };
    let current = start;
    let completed = 0;
    const onComplete = () => {
      completed += 1;
      if (completed === 2) {
        viewportAnimationRef.current = null;
        commitViewport(current);
      }
    };
    const update = (axis: 'x' | 'y', value: number) => {
      current = { ...current, [axis]: start[axis] + value };
      previewViewport(current);
    };
    const xControls = animate(0, distance.x, {
      type: 'spring',
      stiffness: 120,
      damping: 26,
      velocity: velocity.x,
      onUpdate: (value) => update('x', value),
      onComplete,
    });
    const yControls = animate(0, distance.y, {
      type: 'spring',
      stiffness: 120,
      damping: 26,
      velocity: velocity.y,
      onUpdate: (value) => update('y', value),
      onComplete,
    });
    viewportAnimationRef.current = {
      stop: () => {
        xControls.stop();
        yControls.stop();
      },
    };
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
    if (!event.currentTarget.contains(event.target as Node)) return;

    const target = event.target;
    if (target instanceof Element && target.closest('[data-block]')) return;

    stopViewportAnimation();

    if (
      document.activeElement instanceof HTMLElement &&
      document.activeElement.closest('[data-block]')
    ) {
      document.activeElement.blur();
    }

    if (typeof event.currentTarget.setPointerCapture === 'function') {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    const onHandOverlay =
      target instanceof Element &&
      Boolean(target.closest('[data-hand-overlay]'));
    if (event.shiftKey && !onHandOverlay) {
      const start = getCanvasPoint(event.clientX, event.clientY);
      marqueeRef.current = {
        pointerId: event.pointerId,
        start,
        baseSelection: new Set(useWorkspaceStore.getState().selectedIds),
      };
      useCanvasToolStore
        .getState()
        .setMarquee({ ...start, width: 0, height: 0 });
      event.currentTarget.style.userSelect = 'none';
      return;
    }

    // The hand pans over cards without dropping the selection.
    if (!(target instanceof Element && target.closest('[data-hand-overlay]'))) {
      useWorkspaceStore.getState().clearSelection();
    }
    panGestureRef.current = {
      pointerId: event.pointerId,
      startPoint: { x: event.clientX, y: event.clientY },
      lastPoint: { x: event.clientX, y: event.clientY },
      samples: [
        {
          point: { x: event.clientX, y: event.clientY },
          time: performance.now(),
        },
      ],
    };
    worldRef.current?.style.setProperty('will-change', 'transform');
    event.currentTarget.style.userSelect = 'none';
    setIsPanning(true);
  }

  function updateMarquee(event: ReactPointerEvent<HTMLElement>) {
    const marquee = marqueeRef.current;
    if (!marquee) return;
    const point = getCanvasPoint(event.clientX, event.clientY);
    const box = {
      x: Math.min(marquee.start.x, point.x),
      y: Math.min(marquee.start.y, point.y),
      width: Math.abs(point.x - marquee.start.x),
      height: Math.abs(point.y - marquee.start.y),
    };
    useCanvasToolStore.getState().setMarquee(box);
    const viewport = viewportRef.current;
    const worldBox = {
      x: (box.x - viewport.x) / viewport.zoom,
      y: (box.y - viewport.y) / viewport.zoom,
      width: box.width / viewport.zoom,
      height: box.height / viewport.zoom,
    };
    const store = useWorkspaceStore.getState();
    const hits = Object.values(store.blocks)
      .filter(isOnCanvas)
      .filter((block) => rectsIntersect(block, worldBox))
      .map((block) => block.id);
    const next = new Set([...marquee.baseSelection, ...hits]);
    if (
      next.size !== store.selectedIds.size ||
      [...next].some((id) => !store.selectedIds.has(id))
    ) {
      store.selectBlocks(next);
    }
  }

  function endMarquee(event: ReactPointerEvent<HTMLElement>) {
    const marquee = marqueeRef.current;
    if (!marquee || marquee.pointerId !== event.pointerId) return false;
    marqueeRef.current = null;
    if (
      typeof event.currentTarget.hasPointerCapture === 'function' &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    event.currentTarget.style.userSelect = '';
    useCanvasToolStore.getState().setMarquee(null);
    return true;
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    if (marqueeRef.current?.pointerId === event.pointerId) {
      if (!isPrimaryButtonHeld(event)) endMarquee(event);
      else updateMarquee(event);
      return;
    }
    const gesture = panGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;

    // The release was missed (context menu, another window): stop panning.
    if (!isPrimaryButtonHeld(event)) {
      endPan(event);
      return;
    }

    const point = { x: event.clientX, y: event.clientY };
    if (pointsMatch(point, gesture.lastPoint)) return;

    const nextViewport = panByScreenDelta(viewportRef.current, {
      x: point.x - gesture.lastPoint.x,
      y: point.y - gesture.lastPoint.y,
    });

    gesture.lastPoint = point;
    const now = performance.now();
    gesture.samples.push({ point, time: now });
    while (now - gesture.samples[0].time > SAMPLE_WINDOW_MS) {
      gesture.samples.shift();
    }
    previewViewport(nextViewport);
  }

  function endPan(event: ReactPointerEvent<HTMLElement>) {
    if (endMarquee(event)) return;
    const gesture = panGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;

    if (
      typeof event.currentTarget.hasPointerCapture === 'function' &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    panGestureRef.current = null;
    worldRef.current?.style.removeProperty('will-change');
    event.currentTarget.style.userSelect = '';
    setIsPanning(false);

    const velocity = releaseVelocity(
      gesture.startPoint,
      gesture.samples,
      performance.now(),
      HOLD_SLOP_PX,
      MOMENTUM_MAX_VELOCITY,
    );

    if (
      !prefersReducedMotion() &&
      Math.hypot(velocity.x, velocity.y) >= MOMENTUM_THRESHOLD
    ) {
      animatePanMomentum(velocity);
    } else {
      commitViewport(viewportRef.current);
    }
  }

  function changeZoom(delta: number) {
    const requestedZoom = Math.round((zoom + delta) * 100) / 100;
    animateZoom(clampZoom(requestedZoom), getCanvasCenter());
  }

  function fitToContent() {
    const { blocks, canvasSize } = useWorkspaceStore.getState();
    const bounds = boundsOfRects(Object.values(blocks).filter(isOnCanvas));
    if (!bounds) return;
    animateTo(fitBounds(bounds, canvasSize, FIT_PADDING));
  }

  function focusBlock(id: string) {
    const { blocks, canvasSize } = useWorkspaceStore.getState();
    const block = blocks[id];
    if (!block) return;
    animateTo(
      viewportFocusing(block, canvasSize, viewportRef.current, FIT_PADDING),
    );
  }

  const handleFitShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.code !== 'Digit1' ||
      !event.shiftKey ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      (event.target instanceof Element &&
        event.target.closest(
          'input,textarea,select,[contenteditable="true"],[role="menu"],[role="dialog"]',
        ))
    ) {
      return;
    }
    event.preventDefault();
    fitToContent();
  });

  useLayoutEffect(() => {
    window.addEventListener('keydown', handleFitShortcut);
    return () => window.removeEventListener('keydown', handleFitShortcut);
  }, []);

  return {
    canvasViewProps: {
      canvasRef,
      isPanning,
      onLostPointerCapture: endPan,
      onPointerCancel: endPan,
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: endPan,
      worldRef,
    },
    beginCanvasInteraction,
    fitToContent,
    focusBlock,
    zoomControlsProps: {
      canFit: hasBlocks,
      canZoomIn: zoom < MAX_ZOOM,
      canZoomOut: zoom > MIN_ZOOM,
      onFit: fitToContent,
      onZoomIn: () => changeZoom(ZOOM_STEP),
      onZoomOut: () => changeZoom(-ZOOM_STEP),
      zoomPercent: Math.round(zoom * 100),
    },
  };
}
