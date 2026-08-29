import { useRef, useState } from 'react';

import type { BlockContent } from '@/blocks/types';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function useContentEditor<T>(
  blockId: string,
  initialDraft: T,
  buildContent: (draft: T) => BlockContent,
) {
  const [draft, setDraft] = useState<T>(initialDraft);
  const lastCommittedRef = useRef<T>(initialDraft);

  const commit = (value?: T) => {
    const next = value ?? draft;
    if (next === lastCommittedRef.current) return;
    lastCommittedRef.current = next;
    useWorkspaceStore
      .getState()
      .updateBlockContent(blockId, buildContent(next));
  };

  const resetDraft = () => setDraft(lastCommittedRef.current);

  return { draft, setDraft, commit, resetDraft };
}
