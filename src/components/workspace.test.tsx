import { StrictMode } from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { Block } from '@/blocks/types';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useWorkspaceStore } from '@/stores/workspace-store';

import Workspace from './workspace';

type ContentOf<T extends Block['type']> = {
  [K in Block['type']]: Extract<Block, { type: K }>['content'];
}[T];

function blockContent<T extends Block['type']>(
  id: string,
  type: T,
): ContentOf<T> {
  const block = useWorkspaceStore.getState().blocks[id];
  if (block.type !== type) {
    throw new Error(`Expected block ${id} to be of type ${type}`);
  }
  return block.content as ContentOf<T>;
}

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
    expect(await screen.findByText('110%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset view' }));
    expect(await screen.findByText('100%')).toBeInTheDocument();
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

  it('resizes a selected block horizontally and vertically', () => {
    useWorkspaceStore.getState().selectBlock('demo-note');

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const note = screen.getByRole('article', {
      name: 'Note block: Launch notes',
    });
    const before = useWorkspaceStore.getState().blocks['demo-note'];
    const rightHandle = within(note).getByRole('button', {
      name: 'Resize right edge',
    });

    fireEvent.pointerDown(rightHandle, {
      button: 0,
      pointerId: 2,
      clientX: 100,
      clientY: 100,
    });
    fireEvent.pointerMove(rightHandle, {
      pointerId: 2,
      clientX: 140,
      clientY: 100,
    });
    fireEvent.pointerUp(rightHandle, { pointerId: 2 });

    const resized = useWorkspaceStore.getState().blocks['demo-note'];
    expect(resized.width).toBeCloseTo(before.width + 40);
    expect(resized.height).toBe(before.height);

    const bottomHandle = within(note).getByRole('button', {
      name: 'Resize bottom edge',
    });
    fireEvent.pointerDown(bottomHandle, {
      button: 0,
      pointerId: 3,
      clientX: 100,
      clientY: 100,
    });
    fireEvent.pointerMove(bottomHandle, {
      pointerId: 3,
      clientX: 100,
      clientY: 132,
    });
    fireEvent.pointerUp(bottomHandle, { pointerId: 3 });

    expect(useWorkspaceStore.getState().blocks['demo-note'].height).toBeCloseTo(
      before.height + 32,
    );
  });

  it('creates a block from the toolbar rail and selects it', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const before = Object.keys(useWorkspaceStore.getState().blocks).length;

    await user.click(screen.getByRole('button', { name: 'New note' }));

    const state = useWorkspaceStore.getState();
    const newBlocks = Object.values(state.blocks).filter(
      (block) => block.type === 'note' && block.content.text === '',
    );

    expect(Object.keys(state.blocks)).toHaveLength(before + 1);
    expect(newBlocks).toHaveLength(1);
    expect(state.selectedIds.has(newBlocks[0].id)).toBe(true);
  });

  it('creates a block from the Add menu', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const before = Object.keys(useWorkspaceStore.getState().blocks).length;

    await user.click(screen.getByRole('button', { name: 'Add a block' }));
    await user.click(await screen.findByRole('menuitem', { name: /^Code/ }));

    const state = useWorkspaceStore.getState();
    const newBlocks = Object.values(state.blocks).filter(
      (block) => block.type === 'code' && block.content.code === '',
    );

    expect(Object.keys(state.blocks)).toHaveLength(before + 1);
    expect(newBlocks).toHaveLength(1);
    expect(state.selectedIds.has(newBlocks[0].id)).toBe(true);
  });

  it('types into a note and commits the text on blur', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const note = screen.getByRole('article', {
      name: 'Note block: Launch notes',
    });
    await user.click(
      within(note).getByRole('button', { name: /Keep the workspace quiet/ }),
    );
    const textarea = await within(note).findByRole('textbox');

    await user.type(textarea, 'typed words');
    fireEvent.blur(textarea);

    const content = useWorkspaceStore.getState().blocks['demo-note'].content;
    expect(content).toMatchObject({
      text: expect.stringContaining('typed words'),
    });
  });

  it('edits code by typing and commits on canvas click', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const code = screen.getByRole('article', {
      name: 'Code block: createBlock.ts',
    });
    await user.click(
      within(code).getByRole('button', { name: /const createBlock/ }),
    );
    const codeTextarea = await within(code).findByRole('textbox');

    await user.type(codeTextarea, ' // edited');
    fireEvent.pointerDown(
      screen.getByRole('region', { name: 'Infinite canvas preview' }),
      {
        button: 0,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
      },
    );
    fireEvent.pointerUp(
      screen.getByRole('region', { name: 'Infinite canvas preview' }),
      {
        pointerId: 1,
        clientX: 0,
        clientY: 0,
      },
    );

    expect(blockContent('demo-code', 'code').code).toContain('// edited');
  });

  it('edits a link from the card menu and commits on canvas click', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const link = screen.getByRole('article', {
      name: 'Link block: Local-first software',
    });

    await user.click(
      within(link).getByRole('button', { name: 'Block actions' }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));

    const urlInput = await within(link).findByLabelText('URL');
    await user.type(urlInput, 'modified');

    const canvas = screen.getByRole('region', {
      name: 'Infinite canvas preview',
    });
    fireEvent.pointerDown(canvas, {
      button: 0,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
    });
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 0, clientY: 0 });

    expect(blockContent('demo-link', 'link').url).toContain('modified');
  });

  it('toggles and adds tasks in a checklist', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const task = screen.getByRole('article', {
      name: 'Task block: Canvas prototype',
    });
    const initialDone = blockContent('demo-task', 'task').items[0].done;

    await user.click(
      within(task).getAllByRole('button', { name: /Mark as/ })[0],
    );
    expect(blockContent('demo-task', 'task').items[0].done).toBe(!initialDone);

    await user.type(
      within(task).getByPlaceholderText('Add a task…'),
      'New task{Enter}',
    );

    const items = blockContent('demo-task', 'task').items;
    expect(items).toHaveLength(4);
    expect(items[3].text).toBe('New task');
  });

  it('deletes a block from the card menu', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const before = Object.keys(useWorkspaceStore.getState().blocks).length;
    await user.click(screen.getByRole('button', { name: 'New task' }));

    const newTask = screen.getByRole('article', { name: 'Task block: Task' });
    const newTaskId = newTask.getAttribute('data-block-id') as string;
    expect(useWorkspaceStore.getState().blocks[newTaskId]).toBeDefined();

    await user.click(
      within(newTask).getByRole('button', { name: 'Block actions' }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));

    expect(useWorkspaceStore.getState().blocks[newTaskId]).toBeUndefined();
    expect(Object.keys(useWorkspaceStore.getState().blocks)).toHaveLength(
      before,
    );
  });
});
