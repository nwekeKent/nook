// Tells other tabs (and the installed PWA) on the same origin which records
// this tab just wrote, so they can reload them from IndexedDB instead of
// overwriting them with stale copies on their next save.

export type WorkspaceChange =
  | { kind: 'blocks'; ids: string[] }
  | { kind: 'reset' };

type WorkspaceChangeMessage = WorkspaceChange & { source: string };

const CHANNEL_NAME = 'nook-workspace';
const tabId = crypto.randomUUID();

// The channel lives only while a subscriber is mounted, so tests and
// Storybook don't keep an open handle around.
let channel: BroadcastChannel | null = null;

export function broadcastWorkspaceChange(change: WorkspaceChange) {
  channel?.postMessage({ ...change, source: tabId });
}

export function subscribeToWorkspaceChanges(
  onChange: (change: WorkspaceChange) => void,
): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => {};

  const ownChannel = new BroadcastChannel(CHANNEL_NAME);
  channel = ownChannel;
  ownChannel.onmessage = (event: MessageEvent<WorkspaceChangeMessage>) => {
    const { source, ...change } = event.data;
    if (source !== tabId) onChange(change);
  };

  return () => {
    ownChannel.close();
    if (channel === ownChannel) channel = null;
  };
}
