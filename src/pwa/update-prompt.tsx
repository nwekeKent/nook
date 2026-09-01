import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

import { Button } from '@/components/ui/button';

export function UpdatePrompt() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const applyUpdateRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    const update = registerSW({
      immediate: true,
      onNeedRefresh() {
        setUpdateAvailable(true);
      },
    });
    applyUpdateRef.current = () => update(true);
  }, []);

  if (!updateAvailable) return null;

  return (
    <aside
      aria-live="polite"
      className="bg-popover ring-foreground/10 fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-3 rounded-xl p-3 pl-4 shadow-[0_12px_32px_rgb(31_35_31/0.16)] ring-1"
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
