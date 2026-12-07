import { Outlet } from '@tanstack/react-router';
import { Toaster } from 'sonner';

import { useWorkspaceHydration } from '@/db/use-workspace-hydration';
import { UpdatePrompt } from '@/pwa/update-prompt';

export default function RootLayout() {
  const hydrationStatus = useWorkspaceHydration();

  if (hydrationStatus === 'idle' || hydrationStatus === 'loading') {
    return (
      <div className="bg-background text-muted-foreground grid h-dvh place-items-center text-sm">
        <p role="status">Opening your workspace...</p>
      </div>
    );
  }

  return (
    <div className="bg-background h-dvh overflow-hidden">
      <main className="h-full">
        <Outlet />
      </main>
      <UpdatePrompt />
      {/* Raised so toasts sit above the selection bar. */}
      <Toaster
        mobileOffset={{ bottom: 120 }}
        offset={{ bottom: 88 }}
        position="bottom-center"
      />
    </div>
  );
}
