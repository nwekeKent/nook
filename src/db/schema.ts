import { STICKY_COLORS } from '@/blocks/sticky/sticky-colors';
import type { Block, BlockType } from '@/blocks/types';
import type { Viewport } from '@/canvas/viewport-types';

export const BACKUP_FORMAT = 'nook-workspace';
export const BACKUP_VERSION = 1;

export type SettingKey = 'initialized' | 'backupVersion' | 'viewport';

export type SettingRecord = {
  key: SettingKey;
  value: boolean | number | Viewport;
};

export type WorkspaceBackup = {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  viewport: Viewport;
  blocks: Block[];
};

const blockTypes = new Set<BlockType>([
  'note',
  'code',
  'link',
  'task',
  'sticky',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isViewport(value: unknown): value is Viewport {
  return (
    isRecord(value) &&
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    isFiniteNumber(value.zoom) &&
    value.zoom >= 0.25 &&
    value.zoom <= 2
  );
}

function isValidContent(type: BlockType, content: unknown): boolean {
  if (!isRecord(content)) return false;

  if (type === 'note') return typeof content.text === 'string';
  if (type === 'sticky') {
    return (
      typeof content.text === 'string' &&
      (STICKY_COLORS as readonly unknown[]).includes(content.color)
    );
  }
  if (type === 'code') {
    return (
      typeof content.language === 'string' && typeof content.code === 'string'
    );
  }
  if (type === 'link') {
    return (
      typeof content.url === 'string' &&
      (content.pageTitle === undefined ||
        typeof content.pageTitle === 'string') &&
      (content.favicon === undefined || typeof content.favicon === 'string')
    );
  }

  return (
    Array.isArray(content.items) &&
    content.items.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === 'string' &&
        typeof item.text === 'string' &&
        typeof item.done === 'boolean',
    )
  );
}

export function isBlock(value: unknown): value is Block {
  if (!isRecord(value) || typeof value.type !== 'string') return false;
  if (!blockTypes.has(value.type as BlockType)) return false;

  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    isFiniteNumber(value.width) &&
    value.width > 0 &&
    isFiniteNumber(value.height) &&
    value.height > 0 &&
    isFiniteNumber(value.zIndex) &&
    isFiniteNumber(value.createdAt) &&
    isFiniteNumber(value.updatedAt) &&
    (value.title === undefined || typeof value.title === 'string') &&
    isValidContent(value.type as BlockType, value.content)
  );
}

export function createBackup(
  blocks: Record<string, Block>,
  viewport: Viewport,
): WorkspaceBackup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    viewport: structuredClone(viewport),
    blocks: structuredClone(Object.values(blocks)),
  };
}

export function parseBackup(value: unknown): WorkspaceBackup {
  if (
    !isRecord(value) ||
    value.format !== BACKUP_FORMAT ||
    value.version !== BACKUP_VERSION ||
    typeof value.exportedAt !== 'string' ||
    Number.isNaN(Date.parse(value.exportedAt)) ||
    !isViewport(value.viewport) ||
    !Array.isArray(value.blocks) ||
    !value.blocks.every(isBlock)
  ) {
    throw new Error('This is not a valid Nook backup.');
  }

  const ids = new Set(value.blocks.map((block) => block.id));
  if (ids.size !== value.blocks.length) {
    throw new Error('The backup contains duplicate block IDs.');
  }

  return value as WorkspaceBackup;
}
