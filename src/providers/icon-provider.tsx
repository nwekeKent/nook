import type { ReactNode } from 'react';
import { IconContext } from '@phosphor-icons/react/dist/lib/context';

export function IconProvider({ children }: { children: ReactNode }) {
  return (
    <IconContext.Provider
      value={{ color: 'currentColor', weight: 'regular', size: 20 }}
    >
      {children}
    </IconContext.Provider>
  );
}
