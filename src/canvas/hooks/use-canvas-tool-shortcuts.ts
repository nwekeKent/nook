import { useEffect } from 'react';

import { useCanvasToolStore } from '@/stores/canvas-tool-store';

// Typing, menus and dialogs keep their keys. Space also stays with any control
// it would press.
const TYPING_SELECTOR =
  'input,textarea,select,[contenteditable="true"],[role="menu"],[role="dialog"]';
const PRESSABLE_SELECTOR = 'button,a,[role="button"],[role="checkbox"]';

function targetMatches(target: EventTarget | null, selector: string) {
  return target instanceof Element && Boolean(target.closest(selector));
}

// V picks the select tool, H the hand, and holding Space borrows the hand.
export function useCanvasToolShortcuts() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (targetMatches(event.target, TYPING_SELECTOR)) return;
      const store = useCanvasToolStore.getState();

      if (event.code === 'Space') {
        if (targetMatches(event.target, PRESSABLE_SELECTOR)) return;
        // Also stops the page scrolling while Space is held.
        event.preventDefault();
        store.setSpaceHeld(true);
        return;
      }

      if (event.shiftKey || event.repeat) return;
      const key = event.key.toLowerCase();
      if (key === 'v') {
        event.preventDefault();
        store.setTool('select');
      } else if (key === 'h') {
        event.preventDefault();
        store.setTool('hand');
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        useCanvasToolStore.getState().setSpaceHeld(false);
      }
    };

    // A release in another window never arrives here.
    const releaseSpace = () =>
      useCanvasToolStore.getState().setSpaceHeld(false);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', releaseSpace);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', releaseSpace);
      releaseSpace();
    };
  }, []);
}
