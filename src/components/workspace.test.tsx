import { StrictMode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TooltipProvider } from '@/components/ui/tooltip';
import { useWorkspaceStore } from '@/stores/workspace-store';

import Workspace from './workspace';

describe('Workspace', () => {
  afterEach(() => {
    useWorkspaceStore.getState().resetViewport();
  });

  it('shows the canvas shell and block creation menu', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    expect(
      screen.getByRole('region', { name: 'Infinite canvas preview' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('article', { name: 'Note block: Launch notes' }),
    ).toBeInTheDocument();

    for (const blockType of ['note', 'code', 'link', 'task']) {
      expect(
        screen.getByRole('button', { name: `New ${blockType}` }),
      ).toBeInTheDocument();
    }

    await user.click(screen.getByRole('button', { name: 'Add a block' }));

    await screen.findByRole('menuitem', { name: /^Note/ });

    for (const blockType of ['Note', 'Code', 'Link', 'Task']) {
      expect(
        screen.getByRole('menuitem', { name: new RegExp(`^${blockType}`) }),
      ).toBeInTheDocument();
    }
  });

  it('zooms in and resets through the visible controls', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByText('110%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset view' }));
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('applies pan gestures under StrictMode', async () => {
    render(
      <StrictMode>
        <TooltipProvider>
          <Workspace />
        </TooltipProvider>
      </StrictMode>,
    );

    const canvas = screen.getByRole('region', {
      name: 'Infinite canvas preview',
    });
    const world = canvas.querySelector('[data-canvas-world]') as HTMLElement;

    canvas.dispatchEvent(
      new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        deltaY: 40,
      }),
    );

    await waitFor(() => {
      expect(world.style.transform).toContain('translate3d');
      expect(world.style.transform).not.toContain('0px) scale(1)');
    });
  });

  it('selects a block and drags it by its header', () => {
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const note = screen.getByRole('article', {
      name: 'Note block: Launch notes',
    });
    const header = note.querySelector('[data-card-header]') as HTMLElement;
    const before = useWorkspaceStore.getState().blocks['demo-note'];

    fireEvent.pointerDown(header, {
      button: 0,
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });

    expect(useWorkspaceStore.getState().selectedIds.has('demo-note')).toBe(
      true,
    );

    fireEvent.pointerMove(header, {
      button: 0,
      pointerId: 1,
      clientX: 130,
      clientY: 140,
    });
    fireEvent.pointerUp(header, {
      pointerId: 1,
      clientX: 130,
      clientY: 140,
    });

    const moved = useWorkspaceStore.getState().blocks['demo-note'];
    expect(moved.x).toBeCloseTo(before.x + 30);
    expect(moved.y).toBeCloseTo(before.y + 40);
    expect(useWorkspaceStore.getState().draggingBlockId).toBeNull();
  });
});
