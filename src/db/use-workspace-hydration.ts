import { useEffect } from 'react';

import { useWorkspaceStore } from '@/stores/workspace-store';
import { flushPendingEditors } from '@/blocks/use-content-editor';
import { subscribeToWorkspaceChanges } from '@/db/workspace-sync';

export function useWorkspaceHydration() {
  const hydrationStatus = useWorkspaceStore((state) => state.hydrationStatus);
  const hydrateWorkspace = useWorkspaceStore((state) => state.hydrateWorkspace);

  useEffect(() => {
    void hydrateWorkspace();
  }, [hydrateWorkspace]);

  useEffect(
    () =>
      subscribeToWorkspaceChanges((change) => {
        void useWorkspaceStore.getState().applyRemoteChange(change);
      }),
    [],
  );

  useEffect(() => {
    const flushWorkspace = () => {
      flushPendingEditors();
      void useWorkspaceStore.getState().flushPersistence();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushWorkspace();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', flushWorkspace);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', flushWorkspace);
    };
  }, []);

  return hydrationStatus;
}
