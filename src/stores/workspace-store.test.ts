import { INITIAL_VIEWPORT } from '@/canvas/viewport-constants';

import { useWorkspaceStore } from './workspace-store';

describe('workspace store', () => {
  afterEach(() => {
    useWorkspaceStore.getState().resetViewport();
  });

  it('updates and resets the viewport', () => {
    const viewport = { x: 120, y: -80, zoom: 1.4 };

    useWorkspaceStore.getState().setViewport(viewport);
    expect(useWorkspaceStore.getState().viewport).toEqual(viewport);

    useWorkspaceStore.getState().resetViewport();
    expect(useWorkspaceStore.getState().viewport).toEqual(INITIAL_VIEWPORT);
  });
});
