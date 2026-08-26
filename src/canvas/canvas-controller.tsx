import { CanvasView } from '@/canvas/canvas-view';
import { useBlockDrag } from '@/canvas/hooks/use-block-drag';
import { useCanvasViewport } from '@/canvas/hooks/use-canvas-viewport';
import { ZoomControls } from '@/canvas/zoom-controls';

export function CanvasController() {
  const { canvasViewProps, zoomControlsProps } = useCanvasViewport();
  const blockDrag = useBlockDrag();

  return (
    <>
      <CanvasView {...canvasViewProps} blockDrag={blockDrag} />
      <ZoomControls {...zoomControlsProps} />
    </>
  );
}
