import { CornersOutIcon } from '@phosphor-icons/react/dist/csr/CornersOut';
import { MinusIcon } from '@phosphor-icons/react/dist/csr/Minus';
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus';

import { ToolButton } from '@/canvas/tool-button';

export type ZoomControlsProps = {
  canZoomIn: boolean;
  canZoomOut: boolean;
  onReset: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  zoomPercent: number;
};

export function ZoomControls({
  canZoomIn,
  canZoomOut,
  onReset,
  onZoomIn,
  onZoomOut,
  zoomPercent,
}: ZoomControlsProps) {
  return (
    <div
      aria-label="Zoom controls"
      className="bg-popover/95 ring-foreground/10 pointer-events-auto absolute right-3 bottom-3 z-20 flex h-10 items-center gap-0.5 rounded-xl p-0.5 shadow-[0_8px_24px_rgb(31_35_31/0.08)] ring-1 backdrop-blur-sm sm:right-4 sm:bottom-4"
      role="group"
    >
      <ToolButton label="Reset view" onClick={onReset} tooltipSide="top">
        <CornersOutIcon />
      </ToolButton>
      <span aria-hidden="true" className="bg-border mx-0.5 h-4 w-px" />
      <ToolButton
        disabled={!canZoomOut}
        label="Zoom out"
        onClick={onZoomOut}
        tooltipSide="top"
      >
        <MinusIcon />
      </ToolButton>
      <output className="text-muted-foreground min-w-11 text-center text-[11px] font-medium tabular-nums">
        {zoomPercent}%
      </output>
      <ToolButton
        disabled={!canZoomIn}
        label="Zoom in"
        onClick={onZoomIn}
        tooltipSide="top"
      >
        <PlusIcon />
      </ToolButton>
    </div>
  );
}
