import { CanvasView } from '@/canvas/canvas-view';
import { useBlockActions } from '@/canvas/hooks/use-block-actions';
import { useBlockDrag } from '@/canvas/hooks/use-block-drag';
import { useBlockResize } from '@/canvas/hooks/use-block-resize';
import { useCanvasViewport } from '@/canvas/hooks/use-canvas-viewport';
import { ZoomControls } from '@/canvas/zoom-controls';

export function CanvasController() {
  const { beginCanvasInteraction, canvasViewProps, zoomControlsProps } =
    useCanvasViewport();
  const blockDrag = useBlockDrag(beginCanvasInteraction);
  const blockResize = useBlockResize(beginCanvasInteraction);
  const blockActions = useBlockActions();

  return (
    <>
      <CanvasView
        {...canvasViewProps}
        blockActions={blockActions}
        blockDrag={blockDrag}
        blockResize={blockResize}
      />
      <ZoomControls {...zoomControlsProps} />
    </>
  );
}
