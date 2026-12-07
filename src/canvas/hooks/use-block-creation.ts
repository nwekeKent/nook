import { useCallback } from 'react';

import { blockRegistry } from '@/blocks/block-registry';
import type { Block, BlockContent, BlockType } from '@/blocks/types';
import { screenToWorld } from '@/canvas/geometry';
import type { Point } from '@/canvas/viewport-types';
import { isOnCanvas } from '@/stores/slices/blocks-slice';
import { useWorkspaceStore } from '@/stores/workspace-store';

type CreateBlockOptions = {
  content?: BlockContent;
  edit?: 'title' | 'body' | 'none';
  screenPoint?: Point;
};

const COLLISION_OFFSET = 24;
const MAX_PLACEMENT_ATTEMPTS = 12;

export function useBlockCreation() {
  const createBlock = useCallback(
    (type: BlockType, options: CreateBlockOptions = {}) => {
      const store = useWorkspaceStore.getState();
      const { viewport, canvasSize } = store;
      const definition = blockRegistry[type];

      const worldCenter = screenToWorld(
        options.screenPoint ?? {
          x: canvasSize.width / 2,
          y: canvasSize.height / 2,
        },
        viewport,
      );

      let x = worldCenter.x - definition.defaultSize.width / 2;
      let y = worldCenter.y - definition.defaultSize.height / 2;
      for (let attempt = 0; attempt < MAX_PLACEMENT_ATTEMPTS; attempt += 1) {
        const overlaps = Object.values(store.blocks).some(
          (candidate) =>
            isOnCanvas(candidate) &&
            x < candidate.x + candidate.width &&
            x + definition.defaultSize.width > candidate.x &&
            y < candidate.y + candidate.height &&
            y + definition.defaultSize.height > candidate.y,
        );
        if (!overlaps) break;
        x += COLLISION_OFFSET;
        y += COLLISION_OFFSET;
      }

      const maxZIndex = Object.values(store.blocks).reduce(
        (max, block) => Math.max(max, block.zIndex),
        0,
      );

      const created = definition.createBlock({
        id: crypto.randomUUID(),
        x,
        y,
        zIndex: maxZIndex + 1,
      });
      const block = (
        options.content ? { ...created, content: options.content } : created
      ) as Block;

      store.addBlock(block);
      store.selectBlock(block.id);
      const edit = options.edit ?? definition.createEdit ?? 'title';
      if (edit === 'body') store.setEditingBlockId(block.id);
      else if (edit === 'title') store.setTitleEditingBlockId(block.id);

      return block.id;
    },
    [],
  );

  return { createBlock };
}
