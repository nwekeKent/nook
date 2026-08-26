import { CanvasController } from '@/canvas/canvas-controller';
import { CanvasToolbar } from '@/canvas/canvas-toolbar';
import { WorkspaceHeader } from '@/canvas/workspace-header';

export default function Workspace() {
  return (
    <div className="bg-canvas relative h-full min-h-0 overflow-hidden">
      <h1 className="sr-only">Nook personal workspace</h1>
      <CanvasController />
      <WorkspaceHeader />
      <CanvasToolbar />
    </div>
  );
}
