import { StrictMode } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { Block } from '@/blocks/types';
import { HOLD_TO_DRAG_MS } from '@/canvas/hooks/pointer';
import { INITIAL_VIEWPORT } from '@/canvas/viewport-constants';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { representativeBlocks } from '@/test/fixtures/workspace-fixtures';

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

// Gestures only start after a press has been held; fake just the timers the
// hold uses so animation frames keep running.
function useHoldTimers() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
}

function hold() {
  act(() => {
    vi.advanceTimersByTime(HOLD_TO_DRAG_MS);
  });
}

describe('Workspace', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    act(() => {
      useWorkspaceStore.setState({
        blocks: Object.fromEntries(
          structuredClone(representativeBlocks).map((block) => [
            block.id,
            block,
          ]),
        ),
        selectedIds: new Set(),
        draggingBlockId: null,
        editingBlockId: null,
        titleEditingBlockId: null,
        viewport: INITIAL_VIEWPORT,
        past: [],
        future: [],
        historyKey: null,
        historyTimestamp: 0,
      });
      useCanvasToolStore.setState({
        tool: 'select',
        spaceHeld: false,
        guides: [],
        searchOpen: false,
        flash: null,
        tagFilters: [],
        tagMatch: 'any',
        tagEditingBlockId: null,
        marquee: null,
        openFolderId: null,
        pendingDelete: null,
        snapping: true,
        dropFolderId: null,
      });
      localStorage.removeItem('nook-snapping');
    });
  });

  it('shows the canvas shell and block creation tools', () => {
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    expect(
      screen.getByRole('region', { name: 'Workspace canvas' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('article', { name: 'Note block: Launch notes' }),
    ).toBeInTheDocument();

    for (const blockType of ['note', 'code', 'link', 'task', 'sticky']) {
      expect(
        screen.getByRole('button', { name: `New ${blockType}` }),
      ).toBeInTheDocument();
    }

    expect(
      screen.queryByRole('button', { name: 'Add a block' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Hand' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('snaps a dragged card to other cards and the grid, with guides', () => {
    useHoldTimers();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const canvas = screen.getByRole('region', { name: 'Workspace canvas' });
    const note = screen.getByRole('article', {
      name: 'Note block: Launch notes',
    });
    const header = note.querySelector('[data-card-header]') as HTMLElement;

    fireEvent.pointerDown(header, {
      button: 0,
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });
    hold();
    // Raw position 210, 210. The task card's left edge sits at x = 210, and
    // nothing lines up vertically, so y rounds to the 24px grid: 216.
    fireEvent.pointerMove(header, {
      buttons: 1,
      pointerId: 1,
      clientX: 130,
      clientY: 140,
    });

    expect(note.style.transform).toContain('translate3d(30px, 46px');
    const guides = canvas.querySelectorAll('[data-snap-guide]');
    expect(guides).toHaveLength(1);
    expect(guides[0]).toHaveAttribute('data-snap-guide', 'x');

    fireEvent.pointerUp(header, { pointerId: 1, clientX: 130, clientY: 140 });

    const moved = useWorkspaceStore.getState().blocks['demo-note'];
    expect(moved.x).toBe(210);
    expect(moved.y).toBe(216);
    expect(canvas.querySelectorAll('[data-snap-guide]')).toHaveLength(0);
  });

  it('drags freely once snapping is turned off in the menu, and remembers it', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Workspace options' }));
    const option = await screen.findByRole('menuitemcheckbox', {
      name: 'Snap to cards and grid',
    });
    expect(option).toHaveAttribute('aria-checked', 'true');
    await user.click(option);
    expect(option).toHaveAttribute('aria-checked', 'false');
    expect(useCanvasToolStore.getState().snapping).toBe(false);
    expect(localStorage.getItem('nook-snapping')).toBe('off');
    await user.keyboard('{Escape}');

    useHoldTimers();
    const note = screen.getByRole('article', {
      name: 'Note block: Launch notes',
    });
    const header = note.querySelector('[data-card-header]') as HTMLElement;
    fireEvent.pointerDown(header, {
      button: 0,
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });
    hold();
    fireEvent.pointerMove(header, {
      buttons: 1,
      pointerId: 1,
      clientX: 130,
      clientY: 140,
    });
    expect(document.querySelectorAll('[data-snap-guide]')).toHaveLength(0);
    fireEvent.pointerUp(header, { pointerId: 1, clientX: 130, clientY: 140 });

    // The raw position, 210, 210, with no grid or alignment.
    expect(useWorkspaceStore.getState().blocks['demo-note']).toMatchObject({
      x: 210,
      y: 210,
    });
  });

  it('drops a dragged card into a folder card it is released over', () => {
    const folderId = useWorkspaceStore
      .getState()
      .moveToFolder(['demo-link'], { name: 'Reading' })!;
    useHoldTimers();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const { viewport, blocks } = useWorkspaceStore.getState();
    const folder = blocks[folderId];
    const toScreen = (x: number, y: number) => ({
      clientX: x * viewport.zoom + viewport.x,
      clientY: y * viewport.zoom + viewport.y,
    });
    const note = screen.getByRole('article', {
      name: 'Note block: Launch notes',
    });
    const header = note.querySelector('[data-card-header]') as HTMLElement;
    const start = toScreen(200, 180);
    const over = toScreen(
      folder.x + folder.width / 2,
      folder.y + folder.height / 2,
    );

    fireEvent.pointerDown(header, { button: 0, pointerId: 1, ...start });
    hold();
    fireEvent.pointerMove(header, { buttons: 1, pointerId: 1, ...over });
    expect(useCanvasToolStore.getState().dropFolderId).toBe(folderId);
    fireEvent.pointerUp(header, { pointerId: 1, ...over });

    const state = useWorkspaceStore.getState();
    expect(state.blocks['demo-note'].folderId).toBe(folderId);
    // Where it was on the canvas is kept for when it comes back out.
    expect(state.blocks['demo-note']).toMatchObject({ x: 180, y: 170 });
    expect(useCanvasToolStore.getState().dropFolderId).toBeNull();
    expect([...state.selectedIds]).toEqual([folderId]);
  });

  it('pans over cards with the hand tool and keeps the selection', async () => {
    const user = userEvent.setup();
    useWorkspaceStore.getState().selectBlock('demo-note');
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const canvas = screen.getByRole('region', { name: 'Workspace canvas' });
    const noteBefore = useWorkspaceStore.getState().blocks['demo-note'];

    await user.click(screen.getByRole('button', { name: 'Hand' }));
    expect(screen.getByRole('button', { name: 'Hand' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const overlay = canvas.querySelector('[data-hand-overlay]') as HTMLElement;
    expect(overlay).toBeInTheDocument();

    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerId: 2,
      clientX: 300,
      clientY: 260,
    });
    fireEvent.pointerMove(overlay, {
      buttons: 1,
      pointerId: 2,
      clientX: 340,
      clientY: 280,
    });
    // Pause past the momentum window so the release doesn't coast.
    await act(() => new Promise((resolve) => setTimeout(resolve, 120)));
    fireEvent.pointerUp(overlay, { pointerId: 2, clientX: 340, clientY: 280 });

    await waitFor(() =>
      expect(useWorkspaceStore.getState().viewport).toMatchObject({
        x: INITIAL_VIEWPORT.x + 40,
        y: INITIAL_VIEWPORT.y + 20,
      }),
    );
    const state = useWorkspaceStore.getState();
    expect(state.blocks['demo-note']).toBe(noteBefore);
    expect(state.selectedIds.has('demo-note')).toBe(true);

    await user.keyboard('v');
    expect(canvas.querySelector('[data-hand-overlay]')).toBeNull();
  });

  it('borrows the hand while Space is held, outside editors', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const canvas = screen.getByRole('region', { name: 'Workspace canvas' });

    canvas.focus();
    await user.keyboard('[Space>]');
    expect(canvas).toHaveAttribute('data-tool', 'hand');
    expect(useCanvasToolStore.getState().tool).toBe('select');
    await user.keyboard('[/Space]');
    expect(canvas).toHaveAttribute('data-tool', 'select');

    await user.keyboard('h');
    expect(canvas).toHaveAttribute('data-tool', 'hand');

    // Letters typed into a card stay text.
    act(() => useCanvasToolStore.getState().setTool('select'));
    await user.click(screen.getByRole('button', { name: 'New note' }));
    await user.keyboard('h ');
    expect(screen.getByRole('textbox', { name: 'Block title' })).toHaveValue(
      'h ',
    );
    expect(canvas).toHaveAttribute('data-tool', 'select');
  });

  it('creates a sticky that starts in its text, and recolours it', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    screen.getByRole('region', { name: 'Workspace canvas' }).focus();
    await user.keyboard('s');

    const text = screen.getByRole('textbox', { name: 'Sticky text' });
    expect(text).toHaveFocus();
    await user.keyboard('Ask Sam');
    await user.click(screen.getByRole('button', { name: 'Pink' }));

    const sticky = Object.values(useWorkspaceStore.getState().blocks).find(
      (block) => block.type === 'sticky',
    );
    expect(sticky?.content).toEqual({ text: 'Ask Sam', color: 'pink' });
    expect(
      screen.getByRole('article', { name: 'Sticky block: Ask Sam' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pink' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Editing again after the colour change still saves the text.
    await user.click(
      within(
        screen.getByRole('article', { name: 'Sticky block: Ask Sam' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    await user.keyboard(' today');
    await user.click(screen.getByRole('region', { name: 'Workspace canvas' }));
    expect(blockContent(sticky!.id, 'sticky')).toEqual({
      text: 'Ask Sam today',
      color: 'pink',
    });
  });

  it('invites creation when the workspace is empty', async () => {
    const user = userEvent.setup();
    act(() => useWorkspaceStore.setState({ blocks: {} }));

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    expect(screen.getByText('Your nook is clear')).toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(
      screen.getByRole('region', { name: 'Workspace canvas' }),
    ).toBeVisible();
    expect(screen.getByRole('group', { name: 'Zoom controls' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Create a note' }));

    expect(screen.queryByText('Your nook is clear')).not.toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: 'Block title' })).toHaveFocus();
  });

  it('zooms in and out through the visible controls', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(await screen.findByText('110%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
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
      name: 'Workspace canvas',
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

  it('previews a header drag and commits it once on release', () => {
    useHoldTimers();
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
    const afterStart = useWorkspaceStore.getState().blocks['demo-note'];
    hold();
    expect(useWorkspaceStore.getState().draggingBlockId).toBe('demo-note');

    // Alt drags freely, so the preview follows the pointer exactly.
    fireEvent.pointerMove(header, {
      altKey: true,
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 130,
      clientY: 140,
    });

    expect(useWorkspaceStore.getState().blocks['demo-note']).toBe(afterStart);
    expect(note.style.transform).toContain('translate3d(30px, 40px');

    fireEvent.pointerUp(header, {
      pointerId: 1,
      clientX: 130,
      clientY: 140,
    });

    const moved = useWorkspaceStore.getState().blocks['demo-note'];
    expect(moved.x).toBeCloseTo(before.x + 30);
    expect(moved.y).toBeCloseTo(before.y + 40);
    expect(useWorkspaceStore.getState().draggingBlockId).toBeNull();
    expect(note.style.transform).toBe('');
    expect(useWorkspaceStore.getState().past).toHaveLength(1);
  });

  it('resizes a selected block horizontally and vertically', () => {
    useHoldTimers();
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
    hold();
    fireEvent.pointerMove(rightHandle, {
      // Alt resizes freely, so the size follows the pointer exactly.
      altKey: true,
      buttons: 1,
      pointerId: 2,
      clientX: 140,
      clientY: 100,
    });
    expect(useWorkspaceStore.getState().blocks['demo-note']).toBe(before);
    expect(note.style.width).toBe(`${before.width + 40}px`);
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
    hold();
    fireEvent.pointerMove(bottomHandle, {
      // Alt resizes freely, so the size follows the pointer exactly.
      altKey: true,
      buttons: 1,
      pointerId: 3,
      clientX: 100,
      clientY: 132,
    });
    fireEvent.pointerUp(bottomHandle, { pointerId: 3 });

    expect(useWorkspaceStore.getState().blocks['demo-note'].height).toBeCloseTo(
      before.height + 32,
    );
  });

  it('treats a quick press that moves as a click, not a drag', () => {
    useHoldTimers();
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

    // A 40px sweep with a click in the middle, released before the hold.
    fireEvent.pointerDown(header, { button: 0, pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(header, { buttons: 1, pointerId: 1, clientX: 140 });
    // Even after the hold time passes, the abandoned press never drags.
    hold();
    fireEvent.pointerMove(header, { buttons: 1, pointerId: 1, clientX: 180 });
    fireEvent.pointerUp(header, { pointerId: 1, clientX: 180 });

    const after = useWorkspaceStore.getState().blocks['demo-note'];
    expect(after.x).toBe(before.x);
    expect(note.style.transform).toBe('');
    expect(useWorkspaceStore.getState().draggingBlockId).toBeNull();
    expect(useWorkspaceStore.getState().selectedIds.has('demo-note')).toBe(
      true,
    );
  });

  it('stops dragging when moves arrive without the button held', () => {
    useHoldTimers();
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

    fireEvent.pointerDown(header, { button: 0, pointerId: 1, clientX: 100 });
    hold();
    fireEvent.pointerMove(header, {
      altKey: true,
      buttons: 1,
      pointerId: 1,
      clientX: 120,
    });
    // The release was swallowed; the next move reports no buttons.
    fireEvent.pointerMove(header, { buttons: 0, pointerId: 1, clientX: 300 });
    fireEvent.pointerMove(header, { buttons: 0, pointerId: 1, clientX: 400 });

    expect(useWorkspaceStore.getState().draggingBlockId).toBeNull();
    expect(note.style.transform).toBe('');
    expect(useWorkspaceStore.getState().blocks['demo-note'].x).toBeCloseTo(
      before.x + 20,
    );
  });

  it('ignores a quick press on a resize handle', () => {
    useHoldTimers();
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
    const handle = within(note).getByRole('button', {
      name: 'Resize right edge',
    });

    fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientX: 100 });
    fireEvent.pointerMove(handle, { buttons: 1, pointerId: 2, clientX: 160 });
    fireEvent.pointerUp(handle, { pointerId: 2, clientX: 160 });

    expect(useWorkspaceStore.getState().blocks['demo-note']).toBe(before);
    expect(note.style.width).toBe(`${before.width}px`);
  });

  it('ends a canvas pan when moves arrive without the button held', async () => {
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const canvas = screen.getByRole('region', { name: 'Workspace canvas' });

    fireEvent.pointerDown(canvas, { button: 0, pointerId: 4, clientX: 100 });
    fireEvent.pointerMove(canvas, { buttons: 1, pointerId: 4, clientX: 130 });
    // Pause past the momentum window so the release doesn't coast.
    await act(() => new Promise((resolve) => setTimeout(resolve, 120)));
    fireEvent.pointerMove(canvas, { buttons: 0, pointerId: 4, clientX: 400 });

    await waitFor(() =>
      expect(useWorkspaceStore.getState().viewport.x).toBe(
        INITIAL_VIEWPORT.x + 30,
      ),
    );
    expect(canvas).toHaveAttribute('data-panning', 'false');
  });

  it('resizes selected cards from the keyboard', () => {
    useWorkspaceStore.getState().selectBlock('demo-link');
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const link = screen.getByRole('article', {
      name: 'Link block: Local-first software',
    });
    const before = useWorkspaceStore.getState().blocks['demo-link'].width;
    fireEvent.keyDown(
      within(link).getByRole('button', { name: 'Resize right edge' }),
      { key: 'ArrowRight', shiftKey: true },
    );

    expect(useWorkspaceStore.getState().blocks['demo-link'].width).toBe(
      before + 10,
    );
  });

  it('leaves wheel events with scrollable card content', () => {
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const canvas = screen.getByRole('region', {
      name: 'Workspace canvas',
    });
    const note = screen.getByRole('article', {
      name: 'Note block: Launch notes',
    });
    const scroller = note.querySelector('[data-card-scroll]') as HTMLElement;
    Object.defineProperties(scroller, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 300 },
    });
    const before = useWorkspaceStore.getState().viewport;
    const event = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 40,
    });

    scroller.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(useWorkspaceStore.getState().viewport).toBe(before);
    expect(canvas).toContainElement(scroller);

    Object.defineProperty(scroller, 'scrollTop', {
      configurable: true,
      value: 200,
    });
    const boundaryEvent = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 40,
    });
    scroller.dispatchEvent(boundaryEvent);

    expect(boundaryEvent.defaultPrevented).toBe(true);
    expect(useWorkspaceStore.getState().viewport.y).toBeLessThan(before.y);
  });

  it('does not start a drag from interactive header descendants', () => {
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const title = screen.getByRole('button', { name: 'Launch notes' });

    fireEvent.pointerDown(title, { button: 0, pointerId: 8 });

    expect(useWorkspaceStore.getState().draggingBlockId).toBeNull();
  });

  it('restores body selection when unmounted during a gesture', () => {
    document.body.style.userSelect = 'text';
    const view = render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const note = screen.getByRole('article', {
      name: 'Note block: Launch notes',
    });
    const header = note.querySelector('[data-card-header]') as HTMLElement;

    fireEvent.pointerDown(header, {
      button: 0,
      pointerId: 9,
      clientX: 100,
      clientY: 100,
    });
    expect(document.body.style.userSelect).toBe('none');

    view.unmount();

    expect(document.body.style.userSelect).toBe('text');
    expect(useWorkspaceStore.getState().draggingBlockId).toBeNull();
    document.body.style.userSelect = '';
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

  it('creates blocks with single-key shortcuts outside editors', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const countOf = (type: Block['type']) =>
      Object.values(useWorkspaceStore.getState().blocks).filter(
        (block) => block.type === type,
      ).length;
    const before = { code: countOf('code'), task: countOf('task') };

    screen.getByRole('region', { name: 'Workspace canvas' }).focus();
    await user.keyboard('c');
    expect(countOf('code')).toBe(before.code + 1);

    // The new block's title input now has focus, so letters are typed into it.
    const title = screen.getByRole('textbox', { name: 'Block title' });
    expect(title).toHaveFocus();
    await user.keyboard('t');
    expect(countOf('task')).toBe(before.task);
    expect(title).toHaveValue('t');
  });

  it('ignores browser-reserved Mod+Shift creation shortcuts', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const before = Object.keys(useWorkspaceStore.getState().blocks).length;

    screen.getByRole('region', { name: 'Workspace canvas' }).focus();
    await user.keyboard('{Control>}{Shift>}n{/Shift}{/Control}');

    expect(Object.keys(useWorkspaceStore.getState().blocks)).toHaveLength(
      before,
    );
  });

  it('names a new block before entering body editing', async () => {
    const user = userEvent.setup();
    const beforeIds = new Set(Object.keys(useWorkspaceStore.getState().blocks));

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'New note' }));
    const note = screen
      .getAllByRole('article', { name: /Note block:/ })
      .find(
        (element) =>
          !beforeIds.has(element.getAttribute('data-block-id') ?? ''),
      );
    if (!note) throw new Error('Expected a newly-created note');

    const title = within(note).getByRole('textbox', { name: 'Block title' });
    await user.type(title, 'Meeting notes');
    await user.keyboard('{Enter}');

    const id = note.getAttribute('data-block-id') as string;
    expect(useWorkspaceStore.getState().blocks[id].title).toBe('Meeting notes');
    expect(useWorkspaceStore.getState().editingBlockId).toBe(id);
    expect(useWorkspaceStore.getState().titleEditingBlockId).toBeNull();
  });

  it('cancels title edits without changing the stored title', async () => {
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
      within(note).getByRole('button', { name: 'Launch notes' }),
    );
    const title = within(note).getByRole('textbox', { name: 'Block title' });
    await user.clear(title);
    await user.type(title, 'Discarded title');
    await user.keyboard('{Escape}');

    expect(useWorkspaceStore.getState().blocks['demo-note'].title).toBe(
      'Launch notes',
    );
    expect(useWorkspaceStore.getState().titleEditingBlockId).toBeNull();
  });

  it('keeps title and body editing mutually exclusive', () => {
    const store = useWorkspaceStore.getState();

    store.setEditingBlockId('demo-note');
    store.setTitleEditingBlockId('demo-code');
    expect(useWorkspaceStore.getState()).toMatchObject({
      editingBlockId: null,
      titleEditingBlockId: 'demo-code',
    });

    store.setEditingBlockId('demo-note');
    expect(useWorkspaceStore.getState()).toMatchObject({
      editingBlockId: 'demo-note',
      titleEditingBlockId: null,
    });
  });

  it('creates a block from the toolbar', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const before = Object.keys(useWorkspaceStore.getState().blocks).length;

    await user.click(screen.getByRole('button', { name: 'New code' }));

    const state = useWorkspaceStore.getState();
    const newBlocks = Object.values(state.blocks).filter(
      (block) => block.type === 'code' && block.content.code === '',
    );

    expect(Object.keys(state.blocks)).toHaveLength(before + 1);
    expect(newBlocks).toHaveLength(1);
    expect(state.selectedIds.has(newBlocks[0].id)).toBe(true);
  });

  it('creates a link from a URL pasted on the canvas', () => {
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const canvas = screen.getByRole('region', {
      name: 'Workspace canvas',
    });
    fireEvent.paste(canvas, {
      clipboardData: {
        getData: (type: string) =>
          type === 'text/plain' ? 'https://example.com/reference' : '',
      },
    });

    const links = Object.values(useWorkspaceStore.getState().blocks).filter(
      (block) =>
        block.type === 'link' && block.content.url.includes('example.com'),
    );
    expect(links).toHaveLength(1);
    expect(useWorkspaceStore.getState().editingBlockId).toBe(links[0].id);
  });

  it('deletes a selected block, focuses the nearest card, and restores it', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    act(() => useWorkspaceStore.getState().selectBlock('demo-code'));
    await user.keyboard('{Delete}');
    expect(useWorkspaceStore.getState().blocks['demo-code']).toBeUndefined();
    // The link card's center is closest to the deleted code card's center.
    await waitFor(() => {
      expect(
        screen.getByRole('article', { name: /^Link block:/ }),
      ).toHaveFocus();
    });

    await user.keyboard('{Control>}z{/Control}');
    expect(useWorkspaceStore.getState().blocks['demo-code']).toBeDefined();
    await waitFor(() => {
      expect(
        screen.getByRole('article', { name: 'Code block: createBlock.ts' }),
      ).toHaveFocus();
    });
  });

  it('plays an exit animation before removing a deleted card', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    act(() => useWorkspaceStore.getState().selectBlock('demo-note'));
    await user.keyboard('{Delete}');

    expect(useWorkspaceStore.getState().blocks['demo-note']).toBeUndefined();
    expect(
      screen.getByRole('article', { name: 'Note block: Launch notes' }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.queryByRole('article', { name: 'Note block: Launch notes' }),
      ).not.toBeInTheDocument();
    });
  });

  it('moves the selected block with Alt and arrow keys', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const before = useWorkspaceStore.getState().blocks['demo-note'];
    act(() => useWorkspaceStore.getState().selectBlock('demo-note'));
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');

    const moved = useWorkspaceStore.getState().blocks['demo-note'];
    expect(moved.x).toBe(before.x + 1);
    expect(moved.y).toBe(before.y);
    expect(
      await screen.findByText(/Launch notes moved to/),
    ).toBeInTheDocument();
  });

  it('pans the focused canvas with arrow keys', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const canvas = screen.getByRole('region', {
      name: 'Workspace canvas',
    });
    canvas.focus();
    await user.keyboard('{ArrowRight}');

    expect(useWorkspaceStore.getState().viewport.x).toBe(
      INITIAL_VIEWPORT.x - 40,
    );
    expect(await screen.findByText('Canvas panned')).toBeInTheDocument();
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
    await user.click(within(note).getByRole('button', { name: 'Edit' }));
    const textarea = await within(note).findByRole('textbox');

    await user.type(textarea, 'typed words');
    fireEvent.blur(textarea);

    const content = useWorkspaceStore.getState().blocks['demo-note'].content;
    expect(content).toMatchObject({
      text: expect.stringContaining('typed words'),
    });
  });

  it('commits note edits while the editor remains focused', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const note = screen.getByRole('article', {
      name: 'Note block: Launch notes',
    });
    await user.click(within(note).getByRole('button', { name: 'Edit' }));
    const textarea = await within(note).findByRole('textbox', {
      name: 'Note content',
    });
    await user.type(textarea, ' durable draft');

    await waitFor(
      () => {
        expect(blockContent('demo-note', 'note').text).toContain(
          'durable draft',
        );
      },
      { timeout: 1_000 },
    );
    expect(textarea).toHaveFocus();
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
      within(code).getByRole('button', { name: /const\s*createBlock/ }),
    );
    const codeTextarea = await within(code).findByRole('textbox');

    await user.type(codeTextarea, ' // edited');
    fireEvent.pointerDown(
      screen.getByRole('region', { name: 'Workspace canvas' }),
      {
        button: 0,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
      },
    );
    fireEvent.pointerUp(
      screen.getByRole('region', { name: 'Workspace canvas' }),
      {
        pointerId: 1,
        clientX: 0,
        clientY: 0,
      },
    );

    expect(blockContent('demo-code', 'code').code).toContain('// edited');
  });

  it('highlights code while it is being typed', async () => {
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
      within(code).getByRole('button', { name: /const\s*createBlock/ }),
    );
    const codeTextarea = await within(code).findByRole('textbox');
    await user.type(codeTextarea, ' // edited');

    expect(codeTextarea).toHaveFocus();
    await waitFor(() => {
      expect(code.querySelector('.shiki span[style]')).not.toBeNull();
    });
    expect(code.querySelector('.shiki')?.textContent).toContain('// edited');
  });

  it('detects the language of a new code block while typing', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'New code' }));
    // Creation starts on the title; Enter moves on to the code itself.
    await user.keyboard('{Enter}');
    const textarea = await screen.findByRole('textbox', { name: 'Code' });
    const language = within(
      textarea.closest('article') as HTMLElement,
    ).getByRole('combobox', { name: 'Language' }) as HTMLSelectElement;
    expect(language.value).toBe('auto');

    await user.type(textarea, 'def hi(x):{Enter}    return x');

    expect(
      within(language).getByRole('option', { name: 'Auto · python' }),
    ).toBeInTheDocument();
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

    await user.click(within(link).getByRole('button', { name: 'Edit' }));

    const urlInput = await within(link).findByLabelText('URL');
    await user.type(urlInput, 'modified');

    const canvas = screen.getByRole('region', {
      name: 'Workspace canvas',
    });
    fireEvent.pointerDown(canvas, {
      button: 0,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
    });
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 0, clientY: 0 });

    await waitFor(() => {
      expect(blockContent('demo-link', 'link').url).toContain('modified');
    });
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
      within(task).getAllByRole('checkbox', { name: /Mark as/ })[0],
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

  it('adds a half-typed task when the field loses focus', async () => {
    const user = userEvent.setup();

    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const task = screen.getByRole('article', {
      name: 'Task block: Canvas prototype',
    });
    await user.type(
      within(task).getByPlaceholderText('Add a task…'),
      'Typed without Enter',
    );
    await user.tab();

    const items = blockContent('demo-task', 'task').items;
    expect(items.at(-1)?.text).toBe('Typed without Enter');
    expect(within(task).getByPlaceholderText('Add a task…')).toHaveValue('');
  });

  it('raises and selects a card when pressing its body', () => {
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    const note = screen.getByRole('article', {
      name: 'Note block: Launch notes',
    });
    const blocks = Object.values(useWorkspaceStore.getState().blocks);
    const topZ = Math.max(...blocks.map((block) => block.zIndex));
    expect(
      useWorkspaceStore.getState().blocks['demo-note'].zIndex,
    ).toBeLessThan(topZ);
    const pastHistory = useWorkspaceStore.getState().past.length;

    fireEvent.pointerDown(
      note.querySelector('[data-card-scroll]') as HTMLElement,
      { button: 0, pointerId: 1, clientX: 0, clientY: 0 },
    );

    const state = useWorkspaceStore.getState();
    expect(state.blocks['demo-note'].zIndex).toBe(topZ + 1);
    expect(state.selectedIds).toEqual(new Set(['demo-note']));
    // Lifting a card by pressing it is not an undo step.
    expect(state.past).toHaveLength(pastHistory);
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

    await user.click(within(newTask).getByRole('button', { name: 'Delete' }));

    expect(useWorkspaceStore.getState().blocks[newTaskId]).toBeUndefined();
    expect(Object.keys(useWorkspaceStore.getState().blocks)).toHaveLength(
      before,
    );
  });

  it('searches with Mod+K and jumps to the chosen card', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    act(() => {
      useWorkspaceStore.getState().setCanvasSize({ width: 1000, height: 800 });
      useWorkspaceStore.getState().setEditingBlockId('demo-note');
    });

    await user.keyboard('{Control>}k{/Control}');
    const input = await screen.findByRole('combobox', { name: 'Search cards' });
    await waitFor(() => expect(input).toHaveFocus());
    // Empty search lists every card.
    expect(screen.getAllByRole('option')).toHaveLength(4);

    await user.type(input, 'registry');
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('createBlock.ts');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', options[0].id);

    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    const state = useWorkspaceStore.getState();
    expect([...state.selectedIds]).toEqual(['demo-code']);
    expect(state.editingBlockId).toBeNull();
    expect(
      document.querySelector('[data-search-flash="demo-code"]'),
    ).toBeInTheDocument();
    // The code card's centre (765, 505) ends up in the middle of the canvas.
    await waitFor(() =>
      expect(useWorkspaceStore.getState().viewport).toEqual({
        x: 500 - 765,
        y: 400 - 505,
        zoom: 1,
      }),
    );
    expect(
      screen.getByRole('region', { name: 'Workspace canvas' }),
    ).toHaveFocus();
  });

  it('filters search results by type and moves through them', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Search cards' }));
    const input = await screen.findByRole('combobox', { name: 'Search cards' });
    const filters = screen.getByRole('group', { name: 'Filter by type' });
    expect(
      within(filters).getByRole('button', { name: /All/ }),
    ).toHaveAttribute('aria-pressed', 'true');

    // Tab moves to the next type: notes.
    await user.keyboard('{Tab}');
    expect(input).toHaveFocus();
    expect(
      within(filters).getByRole('button', { name: /Notes/ }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('option')).toHaveLength(1);

    await user.click(within(filters).getByRole('button', { name: /All/ }));
    expect(input).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getAllByRole('option')[2]).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(screen.getAllByRole('option')[3]).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await user.type(input, 'zebra');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText('No cards match “zebra”.')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(useWorkspaceStore.getState().selectedIds.size).toBe(0);
  });

  it('duplicates the selected card with Mod+D and selects the copy', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    act(() => useWorkspaceStore.getState().selectBlock('demo-note'));

    await user.keyboard('{Control>}d{/Control}');

    const state = useWorkspaceStore.getState();
    const copies = Object.values(state.blocks).filter(
      (block) => block.title === 'Launch notes',
    );
    expect(copies).toHaveLength(2);
    const copy = copies.find((block) => block.id !== 'demo-note')!;
    expect([...state.selectedIds]).toEqual([copy.id]);
    expect(copy).toMatchObject({ x: 204, y: 194 });
    expect(
      screen.getAllByRole('article', { name: 'Note block: Launch notes' }),
    ).toHaveLength(2);

    await user.keyboard('{Control>}z{/Control}');
    expect(Object.keys(useWorkspaceStore.getState().blocks)).toHaveLength(4);
  });

  it('restacks cards from the card menu and with Mod+[ / Mod+]', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const task = screen.getByRole('article', {
      name: 'Task block: Canvas prototype',
    });
    const zIndexOf = (id: string) =>
      useWorkspaceStore.getState().blocks[id].zIndex;

    await user.click(
      within(task).getByRole('button', { name: 'More actions' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: /Send to back/ }),
    );
    expect(zIndexOf('demo-task')).toBe(0);

    act(() => useWorkspaceStore.getState().selectBlock('demo-task'));
    screen.getByRole('region', { name: 'Workspace canvas' }).focus();
    await user.keyboard('{Control>}]{/Control}');
    // Above the highest of the others (3).
    expect(zIndexOf('demo-task')).toBe(4);
    await user.keyboard('{Control>}[[{/Control}');
    expect(zIndexOf('demo-task')).toBe(0);
  });

  it('duplicates a sticky from its menu', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'New sticky' }));
    const sticky = screen.getByRole('article', { name: /^Sticky block/ });

    await user.click(
      within(sticky).getByRole('button', { name: 'More actions' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: /Duplicate/ }),
    );

    expect(
      screen.getAllByRole('article', { name: /^Sticky block/ }),
    ).toHaveLength(2);
  });

  it('colours a card and edits its tags from the card menu', async () => {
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
      within(note).getByRole('button', { name: 'More actions' }),
    );
    await user.click(
      await screen.findByRole('menuitemradio', { name: 'Rose' }),
    );
    expect(useWorkspaceStore.getState().blocks['demo-note'].color).toBe('rose');
    // The menu stays open so colours can be compared.
    expect(screen.getByRole('menuitemradio', { name: 'Rose' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    await user.click(screen.getByRole('menuitem', { name: 'Edit tags' }));
    const input = within(note).getByRole('textbox', { name: 'Add tag' });
    await waitFor(() => expect(input).toHaveFocus());
    await user.type(input, '#Launch Day{Enter}copy,');
    expect(useWorkspaceStore.getState().blocks['demo-note'].tags).toEqual([
      'launch-day',
      'copy',
    ]);

    // Backspace in the empty input removes the last tag.
    await user.keyboard('{Backspace}');
    expect(useWorkspaceStore.getState().blocks['demo-note'].tags).toEqual([
      'launch-day',
    ]);

    await user.keyboard('{Escape}');
    expect(
      within(note).queryByRole('textbox', { name: 'Add tag' }),
    ).not.toBeInTheDocument();
    // Escape in the tag input leaves the card selected.
    expect(useWorkspaceStore.getState().selectedIds.has('demo-note')).toBe(
      true,
    );
    expect(
      within(note).getByRole('button', {
        name: 'Show cards tagged launch-day',
      }),
    ).toBeInTheDocument();
  });

  it('dims cards without the picked tag', async () => {
    const user = userEvent.setup();
    act(() => {
      useWorkspaceStore.getState().setBlockTags('demo-note', ['launch']);
      useWorkspaceStore
        .getState()
        .setBlockTags('demo-link', ['launch', 'read']);
    });
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const bar = screen.getByRole('group', { name: 'Filter by tag' });
    const article = (name: string) => screen.getByRole('article', { name });

    await user.click(within(bar).getByRole('button', { name: '#launch' }));

    expect(article('Note block: Launch notes')).not.toHaveClass('opacity-30');
    expect(article('Link block: Local-first software')).not.toHaveClass(
      'opacity-30',
    );
    expect(article('Code block: createBlock.ts')).toHaveClass('opacity-30');
    expect(article('Task block: Canvas prototype')).toHaveClass('opacity-30');

    // A tag on a card adds it to the filter. Any tag shows a card...
    await user.click(
      within(article('Link block: Local-first software')).getByRole('button', {
        name: 'Show cards tagged read',
      }),
    );
    expect(within(bar).getByRole('button', { name: '#read' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(article('Note block: Launch notes')).not.toHaveClass('opacity-30');

    // ...or a card needs all of them.
    await user.click(within(bar).getByRole('radio', { name: 'All' }));
    expect(article('Note block: Launch notes')).toHaveClass('opacity-30');
    expect(article('Link block: Local-first software')).not.toHaveClass(
      'opacity-30',
    );

    await user.click(within(bar).getByRole('button', { name: 'Clear' }));
    expect(article('Note block: Launch notes')).not.toHaveClass('opacity-30');
    expect(article('Code block: createBlock.ts')).not.toHaveClass('opacity-30');
  });

  it('renames a tag on every card from the tag bar, with undo', async () => {
    const user = userEvent.setup();
    act(() => {
      useWorkspaceStore.getState().setBlockTags('demo-note', ['launch']);
      useWorkspaceStore
        .getState()
        .setBlockTags('demo-link', ['launch', 'read']);
      useCanvasToolStore.getState().setTagFilters(['launch']);
    });
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    const bar = screen.getByRole('group', { name: 'Filter by tag' });

    await user.pointer({
      keys: '[MouseRight]',
      target: within(bar).getByRole('button', { name: /#launch/ }),
    });
    const input = within(bar).getByRole('textbox', { name: 'Rename #launch' });
    await user.clear(input);
    await user.type(input, 'Launch Day{Enter}');

    const { blocks } = useWorkspaceStore.getState();
    expect(blocks['demo-note'].tags).toEqual(['launch-day']);
    expect(blocks['demo-link'].tags).toEqual(['launch-day', 'read']);
    // The filter follows the new name.
    expect(useCanvasToolStore.getState().tagFilters).toEqual(['launch-day']);

    act(() => useWorkspaceStore.getState().undo());
    expect(useWorkspaceStore.getState().blocks['demo-link'].tags).toEqual([
      'launch',
      'read',
    ]);
  });

  it('has no colour choice for stickies, which have their own', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Workspace />
      </TooltipProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'New sticky' }));
    const sticky = screen.getByRole('article', { name: /^Sticky block/ });

    await user.click(
      within(sticky).getByRole('button', { name: 'More actions' }),
    );
    await screen.findByRole('menuitem', { name: 'Edit tags' });
    expect(
      screen.queryByRole('menuitemradio', { name: 'Rose' }),
    ).not.toBeInTheDocument();
  });
  describe('multi-select', () => {
    function renderWorkspace() {
      return render(
        <TooltipProvider>
          <Workspace />
        </TooltipProvider>,
      );
    }

    function card(name: RegExp) {
      return screen.getByRole('article', { name });
    }

    it('adds and removes cards with Shift-click', () => {
      renderWorkspace();
      const noteBody = card(/^Note block/).querySelector(
        '[data-card-scroll]',
      ) as HTMLElement;
      const codeHeader = card(/^Code block/).querySelector(
        '[data-card-header]',
      ) as HTMLElement;

      fireEvent.pointerDown(noteBody, { button: 0, pointerId: 1 });
      fireEvent.pointerDown(codeHeader, {
        button: 0,
        pointerId: 2,
        shiftKey: true,
      });
      expect(useWorkspaceStore.getState().selectedIds).toEqual(
        new Set(['demo-note', 'demo-code']),
      );
      expect(
        screen.getByRole('toolbar', { name: 'Selection actions' }),
      ).toHaveTextContent('2 selected');

      fireEvent.pointerDown(codeHeader, {
        button: 0,
        pointerId: 3,
        shiftKey: true,
      });
      expect(useWorkspaceStore.getState().selectedIds).toEqual(
        new Set(['demo-note']),
      );
    });

    it('drags every selected card together and commits once', () => {
      useHoldTimers();
      act(() =>
        useWorkspaceStore.getState().selectBlocks(['demo-note', 'demo-code']),
      );
      renderWorkspace();
      const note = card(/^Note block/);
      const code = card(/^Code block/);
      const header = note.querySelector('[data-card-header]') as HTMLElement;

      fireEvent.pointerDown(header, {
        button: 0,
        pointerId: 1,
        clientX: 100,
        clientY: 100,
      });
      hold();
      fireEvent.pointerMove(header, {
        altKey: true,
        buttons: 1,
        pointerId: 1,
        clientX: 150,
        clientY: 120,
      });
      expect(code.style.transform).toContain('translate3d(50px, 20px');
      fireEvent.pointerUp(header, { pointerId: 1, clientX: 150, clientY: 120 });

      const state = useWorkspaceStore.getState();
      expect(state.blocks['demo-note']).toMatchObject({ x: 230, y: 190 });
      expect(state.blocks['demo-code']).toMatchObject({ x: 610, y: 410 });
      expect(state.blocks['demo-link']).toMatchObject({ x: 940, y: 160 });
      expect(state.selectedIds.size).toBe(2);
      expect(code.style.transform).toBe('');
      expect(state.past).toHaveLength(1);
    });

    it('selects with a Shift-drag box on empty canvas', () => {
      renderWorkspace();
      const canvas = screen.getByRole('region', { name: 'Workspace canvas' });

      fireEvent.pointerDown(canvas, {
        button: 0,
        pointerId: 4,
        shiftKey: true,
        clientX: 150,
        clientY: 150,
      });
      fireEvent.pointerMove(canvas, {
        buttons: 1,
        pointerId: 4,
        clientX: 260,
        clientY: 600,
      });
      expect(canvas.querySelector('[data-marquee]')).toBeInTheDocument();
      expect(useWorkspaceStore.getState().selectedIds).toEqual(
        new Set(['demo-note', 'demo-task']),
      );
      // The view did not pan.
      expect(useWorkspaceStore.getState().viewport).toEqual(INITIAL_VIEWPORT);

      fireEvent.pointerUp(canvas, { pointerId: 4, clientX: 260, clientY: 600 });
      expect(canvas.querySelector('[data-marquee]')).toBeNull();
      expect(useWorkspaceStore.getState().selectedIds.size).toBe(2);
    });

    it('deletes a group in one step and undo brings it all back', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      act(() =>
        useWorkspaceStore.getState().selectBlocks(['demo-note', 'demo-code']),
      );

      await user.keyboard('{Delete}');
      let state = useWorkspaceStore.getState();
      expect(state.blocks['demo-note']).toBeUndefined();
      expect(state.blocks['demo-code']).toBeUndefined();
      expect(state.blocks['demo-link']).toBeDefined();

      await user.keyboard('{Control>}z{/Control}');
      state = useWorkspaceStore.getState();
      expect(state.blocks['demo-note']).toBeDefined();
      expect(state.blocks['demo-code']).toBeDefined();
      expect(state.selectedIds).toEqual(new Set(['demo-note', 'demo-code']));
    });

    it('selects all with Mod+A and acts on the group from the bar', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      screen.getByRole('region', { name: 'Workspace canvas' }).focus();

      await user.keyboard('{Control>}a{/Control}');
      expect(useWorkspaceStore.getState().selectedIds.size).toBe(4);
      const bar = screen.getByRole('toolbar', { name: 'Selection actions' });
      expect(bar).toHaveTextContent('4 selected');

      await user.click(within(bar).getByRole('button', { name: /Tidy/ }));
      expect(useWorkspaceStore.getState().blocks['demo-link']).toMatchObject({
        x: 192,
        y: 168,
      });

      await user.click(within(bar).getByRole('button', { name: /Duplicate/ }));
      let state = useWorkspaceStore.getState();
      expect(Object.keys(state.blocks)).toHaveLength(8);
      expect(state.selectedIds.size).toBe(4);
      expect([...state.selectedIds].some((id) => id.startsWith('demo-'))).toBe(
        false,
      );

      await user.click(within(bar).getByRole('button', { name: /Delete/ }));
      state = useWorkspaceStore.getState();
      expect(Object.keys(state.blocks)).toHaveLength(4);
      await waitFor(() =>
        expect(
          screen.queryByRole('toolbar', { name: 'Selection actions' }),
        ).not.toBeInTheDocument(),
      );
    });

    it('moves and restacks the whole group from the keyboard', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      act(() =>
        useWorkspaceStore.getState().selectBlocks(['demo-note', 'demo-link']),
      );

      await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
      let state = useWorkspaceStore.getState();
      expect(state.blocks['demo-note'].x).toBe(181);
      expect(state.blocks['demo-link'].x).toBe(941);
      expect(state.blocks['demo-code'].x).toBe(560);

      await user.keyboard('{Control>}]{/Control}');
      state = useWorkspaceStore.getState();
      expect(state.blocks['demo-note'].zIndex).toBe(3);
      expect(state.blocks['demo-link'].zIndex).toBe(4);
    });

    it('colours the group from the bar', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      act(() =>
        useWorkspaceStore.getState().selectBlocks(['demo-note', 'demo-code']),
      );
      const bar = screen.getByRole('toolbar', { name: 'Selection actions' });

      await user.click(within(bar).getByRole('button', { name: /Colour/ }));
      await user.click(
        await screen.findByRole('menuitemradio', { name: 'Blue' }),
      );
      const state = useWorkspaceStore.getState();
      expect(state.blocks['demo-note'].color).toBe('blue');
      expect(state.blocks['demo-code'].color).toBe('blue');
      expect(state.blocks['demo-link']).not.toHaveProperty('color');
    });
  });
  describe('folders', () => {
    function renderWorkspace() {
      return render(
        <TooltipProvider>
          <Workspace />
        </TooltipProvider>,
      );
    }

    async function makeFolder(user: ReturnType<typeof userEvent.setup>) {
      act(() =>
        useWorkspaceStore.getState().selectBlocks(['demo-note', 'demo-code']),
      );
      const bar = screen.getByRole('toolbar', { name: 'Selection actions' });
      await user.click(
        within(bar).getByRole('button', { name: /Move to folder/ }),
      );
      // With no folders yet, the name field is already open.
      const input = await screen.findByLabelText('Folder name');
      await user.clear(input);
      await user.type(input, 'Launch week{Enter}');
      return screen.findByRole('article', {
        name: 'Folder block: Launch week',
      });
    }

    it('is not offered in the toolbar', () => {
      renderWorkspace();
      expect(
        screen.queryByRole('button', { name: /New folder/ }),
      ).not.toBeInTheDocument();
    });

    it('moves a selection into a new folder card that lists the cards', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      const folder = await makeFolder(user);

      expect(
        within(folder).getByRole('list', { name: 'Cards in this folder' }),
      ).toHaveTextContent('Launch notes');
      expect(within(folder).getByLabelText('2 cards')).toHaveTextContent('2');
      await waitFor(() =>
        expect(
          screen.queryByRole('article', { name: /^Note block/ }),
        ).not.toBeInTheDocument(),
      );
      const state = useWorkspaceStore.getState();
      const folderId = [...state.selectedIds][0];
      expect(state.blocks[folderId].type).toBe('folder');

      // Undo puts the cards back.
      await user.keyboard('{Control>}z{/Control}');
      expect(
        await screen.findByRole('article', { name: /^Note block/ }),
      ).toBeInTheDocument();
    });

    it('starts another folder from the New folder row', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      await makeFolder(user);
      act(() =>
        useWorkspaceStore.getState().selectBlocks(['demo-link', 'demo-task']),
      );
      const bar = await screen.findByRole('toolbar', {
        name: 'Selection actions',
      });
      await user.click(
        within(bar).getByRole('button', { name: /Move to folder/ }),
      );

      // Existing folders are listed; the name field waits for New folder.
      const popup = await screen.findByRole('dialog', {
        name: 'Move 2 cards to',
      });
      expect(
        within(popup).getByRole('button', { name: 'Launch week' }),
      ).toBeInTheDocument();
      expect(
        within(popup).queryByLabelText('Folder name'),
      ).not.toBeInTheDocument();
      await user.click(
        within(popup).getByRole('button', { name: 'New folder' }),
      );
      const input = within(popup).getByLabelText('Folder name');
      await user.clear(input);
      await user.type(input, 'Reading');
      await user.click(
        within(popup).getByRole('button', { name: 'Create folder' }),
      );

      expect(
        await screen.findByRole('article', { name: 'Folder block: Reading' }),
      ).toBeInTheDocument();
    });

    it('opens a folder and takes a card back out', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      const folder = await makeFolder(user);

      await user.click(
        within(folder).getByRole('button', { name: 'Open folder' }),
      );
      const view = await screen.findByRole('dialog', { name: 'Launch week' });
      expect(within(view).getAllByRole('listitem')).toHaveLength(2);

      await user.click(
        within(view).getByRole('button', { name: 'Take out Launch notes' }),
      );
      // The open folder hides the canvas from assistive tech, so look the
      // card up directly.
      await waitFor(() =>
        expect(
          document.querySelector('[data-block-id="demo-note"]'),
        ).toBeInTheDocument(),
      );
      expect(
        useWorkspaceStore.getState().blocks['demo-note'],
      ).not.toHaveProperty('folderId');
      expect(within(view).getAllByRole('listitem')).toHaveLength(1);
    });

    it('moves one card to a new folder from its menu, ready to name', async () => {
      // Submenu items are picked with the keyboard: the submenu ignores the
      // pointer while it animates in, which jsdom never finishes.
      const user = userEvent.setup();
      renderWorkspace();
      const note = screen.getByRole('article', {
        name: 'Note block: Launch notes',
      });

      await user.click(
        within(note).getByRole('button', { name: 'More actions' }),
      );
      await user.click(
        await screen.findByRole('menuitem', { name: 'Move to folder' }),
      );
      const newFolder = await screen.findByRole('menuitem', {
        name: 'New folder',
      });
      act(() => newFolder.focus());
      await user.keyboard('{Enter}');

      const state = useWorkspaceStore.getState();
      const folderId = state.blocks['demo-note'].folderId!;
      expect(state.blocks[folderId]).toMatchObject({
        type: 'folder',
        title: 'New folder',
      });
      expect(state.titleEditingBlockId).toBe(folderId);

      // An existing folder is offered next time.
      act(() => {
        useWorkspaceStore.getState().setTitleEditingBlockId(null);
        useWorkspaceStore.getState().updateBlockTitle(folderId, 'Ideas');
      });
      const code = screen.getByRole('article', {
        name: 'Code block: createBlock.ts',
      });
      await user.click(
        within(code).getByRole('button', { name: 'More actions' }),
      );
      await user.click(
        await screen.findByRole('menuitem', { name: 'Move to folder' }),
      );
      const ideas = await screen.findByRole('menuitem', { name: 'Ideas' });
      act(() => ideas.focus());
      await user.keyboard('{Enter}');
      expect(useWorkspaceStore.getState().blocks['demo-code'].folderId).toBe(
        folderId,
      );
    });

    it('reorders cards in an open folder with Alt+arrow keys', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      const folder = await makeFolder(user);
      await user.click(
        within(folder).getByRole('button', { name: 'Open folder' }),
      );
      const view = await screen.findByRole('dialog', { name: 'Launch week' });
      const names = () =>
        within(view)
          .getAllByRole('listitem')
          .map((item) => item.getAttribute('aria-label'));
      expect(names()).toEqual(['Launch notes', 'createBlock.ts']);

      within(view).getAllByRole('listitem')[0].focus();
      await user.keyboard('{Alt>}{ArrowRight}{/Alt}');

      expect(names()).toEqual(['createBlock.ts', 'Launch notes']);
      await waitFor(() =>
        expect(document.activeElement).toHaveAttribute(
          'aria-label',
          'Launch notes',
        ),
      );
      // Already last: nothing moves.
      await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
      expect(names()).toEqual(['createBlock.ts', 'Launch notes']);
    });

    it('ungroups a folder from the open view', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      const folder = await makeFolder(user);

      await user.dblClick(
        folder.querySelector('[data-folder-body]') as HTMLElement,
      );
      const view = await screen.findByRole('dialog', { name: 'Launch week' });
      await user.click(within(view).getByRole('button', { name: /Ungroup/ }));

      const state = useWorkspaceStore.getState();
      expect(Object.values(state.blocks).some((b) => b.type === 'folder')).toBe(
        false,
      );
      expect(state.selectedIds).toEqual(new Set(['demo-note', 'demo-code']));
    });

    it('asks before deleting a folder with cards, and can keep them', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      await makeFolder(user);

      await user.keyboard('{Delete}');
      const dialog = await screen.findByRole('alertdialog', {
        name: 'Delete “Launch week”?',
      });
      expect(dialog).toHaveTextContent('It holds 2 cards.');
      await user.click(
        within(dialog).getByRole('button', { name: 'Keep the cards' }),
      );

      const state = useWorkspaceStore.getState();
      expect(Object.values(state.blocks).some((b) => b.type === 'folder')).toBe(
        false,
      );
      expect(state.blocks['demo-note']).toBeDefined();
      expect(state.blocks['demo-note']).not.toHaveProperty('folderId');
    });

    it('can delete a folder with everything in it', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      const folder = await makeFolder(user);

      await user.click(within(folder).getByRole('button', { name: 'Delete' }));
      const dialog = await screen.findByRole('alertdialog');
      await user.click(
        within(dialog).getByRole('button', { name: 'Delete everything' }),
      );

      const state = useWorkspaceStore.getState();
      expect(Object.keys(state.blocks).sort()).toEqual([
        'demo-link',
        'demo-task',
      ]);
    });

    it('opens the folder when search jumps to a card inside it', async () => {
      const user = userEvent.setup();
      renderWorkspace();
      await makeFolder(user);

      await user.keyboard('{Control>}k{/Control}');
      await user.type(await screen.findByRole('combobox'), 'createBlock');
      expect(await screen.findByText('in Launch week')).toBeInTheDocument();
      await user.keyboard('{Enter}');
      expect(
        await screen.findByRole('dialog', { name: 'Launch week' }),
      ).toBeInTheDocument();
    });
  });
});
