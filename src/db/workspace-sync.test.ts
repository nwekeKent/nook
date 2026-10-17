import {
  broadcastWorkspaceChange,
  subscribeToWorkspaceChanges,
  type WorkspaceChange,
} from './workspace-sync';

describe('workspace sync channel', () => {
  it('exchanges change notices with other tabs but not itself', async () => {
    const otherTab = new BroadcastChannel('nook-workspace');
    const fromOtherTab = vi.fn<(change: WorkspaceChange) => void>();
    const received = new Promise<unknown>((resolve) => {
      otherTab.onmessage = (event) => resolve(event.data);
    });
    const unsubscribe = subscribeToWorkspaceChanges(fromOtherTab);

    broadcastWorkspaceChange({ kind: 'blocks', ids: ['a'] });
    expect(await received).toMatchObject({ kind: 'blocks', ids: ['a'] });

    otherTab.postMessage({ kind: 'reset', source: 'other-tab' });
    await vi.waitFor(() =>
      expect(fromOtherTab).toHaveBeenCalledWith({ kind: 'reset' }),
    );
    expect(fromOtherTab).toHaveBeenCalledTimes(1);

    unsubscribe();
    otherTab.close();
  });
});
