import { useCallback } from 'react';

import { blockRegistry } from '@/blocks/block-registry';
import type { BlockType } from '@/blocks/types';
import { screenToWorld } from '@/canvas/geometry';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function useBlockCreation() {
  const createBlock = useCallback((type: BlockType) => {
    const store = useWorkspaceStore.getState();
    const { viewport, canvasSize } = store;
    const definition = blockRegistry[type];

    const worldCenter = screenToWorld(
      { x: canvasSize.width / 2, y: canvasSize.height / 2 },
      viewport,
    );

    const x = worldCenter.x - definition.defaultSize.width / 2;
    const y = worldCenter.y - definition.defaultSize.height / 2;

    const maxZIndex = Object.values(store.blocks).reduce(
      (max, block) => Math.max(max, block.zIndex),
      0,
    );

    const block = definition.createBlock({
      id: crypto.randomUUID(),
      x,
      y,
      zIndex: maxZIndex + 1,
    });

    store.addBlock(block);
    store.selectBlock(block.id);
    store.setTitleEditingBlockId(block.id);

    return block.id;
  }, []);

  return { createBlock };
}
