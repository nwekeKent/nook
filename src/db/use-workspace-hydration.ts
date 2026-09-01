import { useEffect } from 'react';

import { useWorkspaceStore } from '@/stores/workspace-store';

export function useWorkspaceHydration() {
  const hydrationStatus = useWorkspaceStore((state) => state.hydrationStatus);
  const hydrateWorkspace = useWorkspaceStore((state) => state.hydrateWorkspace);

  useEffect(() => {
    void hydrateWorkspace();
  }, [hydrateWorkspace]);

  return hydrationStatus;
}
