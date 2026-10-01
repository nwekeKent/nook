import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';

import type { BlockContent } from '@/blocks/types';

const COMMIT_DELAY = 400;
const pendingEditors = new Map<string, () => void>();

export function flushPendingEditors() {
  for (const commit of Array.from(pendingEditors.values())) commit();
}

function contentEquals(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (
    typeof left !== 'object' ||
    left === null ||
    typeof right !== 'object' ||
    right === null
  ) {
    return false;
  }

  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right)) return false;
    return (
      left.length === right.length &&
      left.every((value, index) => contentEquals(value, right[index]))
    );
  }

  const leftRecord = left as Record<string, unknown>;
  const rightRecord = right as Record<string, unknown>;
  const keys = Object.keys(leftRecord);
  return (
    keys.length === Object.keys(rightRecord).length &&
    keys.every(
      (key) =>
        Object.hasOwn(rightRecord, key) &&
        contentEquals(leftRecord[key], rightRecord[key]),
    )
  );
}

export function useContentEditor<T, TContent extends BlockContent>(
  blockId: string,
  initialDraft: T,
  buildContent: (draft: T) => TContent,
  getCurrentContent: () => TContent | undefined,
  commitContent: (content: TContent) => void,
) {
  const [draft, setDraft] = useState<T>(initialDraft);
  const draftRef = useRef<T>(initialDraft);
  const lastCommittedRef = useRef<T>(initialDraft);
  const storeContentRef = useRef<TContent>(
    getCurrentContent() ?? buildContent(initialDraft),
  );
  const buildContentRef = useRef(buildContent);
  const getCurrentContentRef = useRef(getCurrentContent);
  const commitContentRef = useRef(commitContent);
  const commitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    buildContentRef.current = buildContent;
    getCurrentContentRef.current = getCurrentContent;
    commitContentRef.current = commitContent;
  }, [buildContent, commitContent, getCurrentContent]);

  const clearCommitTimer = () => {
    if (commitTimerRef.current === null) return;
    clearTimeout(commitTimerRef.current);
    commitTimerRef.current = null;
  };

  const commit = (value?: T) => {
    clearCommitTimer();
    pendingEditors.delete(blockId);
    const next = value ?? draftRef.current;
    const nextContent = buildContentRef.current(next);
    const currentContent = getCurrentContentRef.current();

    // A store update that has not reached this render wins over a stale draft.
    if (
      currentContent &&
      !contentEquals(currentContent, storeContentRef.current)
    ) {
      return;
    }
    if (
      contentEquals(next, lastCommittedRef.current) &&
      contentEquals(nextContent, currentContent)
    ) {
      return;
    }

    lastCommittedRef.current = next;
    storeContentRef.current = nextContent;
    commitContentRef.current(nextContent);
  };

  const updateDraft: Dispatch<SetStateAction<T>> = (nextValue) => {
    const next =
      typeof nextValue === 'function'
        ? (nextValue as (current: T) => T)(draftRef.current)
        : nextValue;
    draftRef.current = next;
    setDraft(next);
    clearCommitTimer();
    pendingEditors.set(blockId, () => commit(next));
    commitTimerRef.current = setTimeout(() => commit(next), COMMIT_DELAY);
  };

  const resetDraft = () => {
    clearCommitTimer();
    draftRef.current = lastCommittedRef.current;
    setDraft(lastCommittedRef.current);
  };

  useEffect(() => {
    if (contentEquals(initialDraft, lastCommittedRef.current)) return;

    clearCommitTimer();
    storeContentRef.current =
      getCurrentContentRef.current() ?? buildContentRef.current(initialDraft);
    lastCommittedRef.current = initialDraft;
    draftRef.current = initialDraft;
    setDraft(initialDraft);
  }, [blockId, initialDraft]);

  useEffect(
    () => () => {
      pendingEditors.get(blockId)?.();
      pendingEditors.delete(blockId);
      clearCommitTimer();
    },
    [blockId],
  );

  return { draft, setDraft: updateDraft, commit, resetDraft };
}
