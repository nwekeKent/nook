import { HugeiconsIcon } from '@hugeicons/react';
import {
  FitToScreenIcon,
  Home01Icon,
  MinusIcon,
  PlusIcon,
} from '@hugeicons/core-free-icons';

import { ToolButton } from '@/canvas/tool-button';

export type ZoomControlsProps = {
  canFit: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  onFit: () => void;
  onReset: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  zoomPercent: number;
};

export function ZoomControls({
  canFit,
  canZoomIn,
  canZoomOut,
  onFit,
  onReset,
  onZoomIn,
  onZoomOut,
  zoomPercent,
}: ZoomControlsProps) {
  return (
    <div
      aria-label="Zoom controls"
      className="surface-floating pointer-events-auto absolute right-3 bottom-3 z-20 flex h-10 items-center gap-0.5 p-0.5 sm:right-4 sm:bottom-4"
      role="group"
    >
      <ToolButton
        disabled={!canFit}
        label="Zoom to fit"
        onClick={onFit}
        shortcut="⇧1"
        tooltipSide="top"
      >
        <HugeiconsIcon icon={FitToScreenIcon} />
      </ToolButton>
      <ToolButton label="Reset view" onClick={onReset} tooltipSide="top">
        <HugeiconsIcon icon={Home01Icon} />
      </ToolButton>
      <span aria-hidden="true" className="bg-border mx-0.5 h-4 w-px" />
      <ToolButton
        disabled={!canZoomOut}
        label="Zoom out"
        onClick={onZoomOut}
        tooltipSide="top"
      >
        <HugeiconsIcon icon={MinusIcon} />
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
        <HugeiconsIcon icon={PlusIcon} />
      </ToolButton>
    </div>
  );
}
