import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

import { Button } from '@/components/ui/button';

// An installed window can stay open for days, so look for a new version on a
// timer and when the window comes back into view, not only at startup.
const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000;
const MIN_FOCUS_CHECK_GAP = 5 * 60 * 1000;

export function UpdatePrompt() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const applyUpdateRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let registration: ServiceWorkerRegistration | undefined;
    let lastCheck = Date.now();

    const checkForUpdate = () => {
      if (!registration || registration.installing || !navigator.onLine) return;
      lastCheck = Date.now();
      registration.update().catch(() => {
        // A failed check is retried on the next interval or focus.
      });
    };

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastCheck > MIN_FOCUS_CHECK_GAP
      ) {
        checkForUpdate();
      }
    };

    const update = registerSW({
      immediate: true,
      onNeedRefresh() {
        setUpdateAvailable(true);
      },
      onRegisteredSW(_url, swRegistration) {
        registration = swRegistration;
      },
    });
    applyUpdateRef.current = () => update(true);

    const interval = window.setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  if (!updateAvailable) return null;

  return (
    <aside
      aria-live="polite"
      className="surface-floating fixed right-3 bottom-16 z-50 flex max-w-[calc(100vw-1.5rem)] items-center gap-3 p-3 pl-4 sm:right-4 sm:bottom-18 sm:max-w-sm"
    >
      <p className="text-sm font-medium">A new version of Nook is ready.</p>
      <Button onClick={() => void applyUpdateRef.current()} size="sm">
        Update
      </Button>
      <Button
        onClick={() => setUpdateAvailable(false)}
        size="sm"
        variant="ghost"
      >
        Later
      </Button>
    </aside>
  );
}
