import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createRouter } from '@tanstack/react-router';

import { routeTree } from './routeTree.gen';
import { IconProvider } from './providers/icon-provider';
import { TooltipProvider } from './components/ui/tooltip';
import './index.css';

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <IconProvider>
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
    </IconProvider>
  </StrictMode>,
);
