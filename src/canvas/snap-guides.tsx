import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

// Drawn inside the canvas world, so guides pan and zoom with the cards.
export function SnapGuides() {
  const guides = useCanvasToolStore((state) => state.guides);
  const zoom = useWorkspaceStore((state) => state.viewport.zoom);
  // Stay one screen pixel wide at any zoom.
  const thickness = 1 / zoom;

  return guides.map((guide) => (
    <div
      aria-hidden="true"
      className="bg-snap-guide pointer-events-none absolute"
      data-snap-guide={guide.axis}
      key={`${guide.axis}:${guide.position}`}
      style={
        guide.axis === 'x'
          ? {
              left: guide.position - thickness / 2,
              top: guide.start,
              width: thickness,
              height: guide.end - guide.start,
              zIndex: 2147483647,
            }
          : {
              left: guide.start,
              top: guide.position - thickness / 2,
              width: guide.end - guide.start,
              height: thickness,
              zIndex: 2147483647,
            }
      }
    />
  ));
}
