import { isCardColor, isTagList } from '@/blocks/card-meta';
import { STICKY_COLORS } from '@/blocks/sticky/sticky-colors';
import type { Block, BlockType } from '@/blocks/types';
import type { Viewport } from '@/canvas/viewport-types';

export const BACKUP_FORMAT = 'nook-workspace';
// 2 added card colours and tags, and 3 added folders (a `folder` block type
// and `folderId` on cards). Older backups still restore: they simply have
// none of these.
export const BACKUP_VERSION = 3;
const SUPPORTED_BACKUP_VERSIONS: readonly number[] = [1, 2, BACKUP_VERSION];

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
  'folder',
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
  if (type === 'folder') return content.kind === 'folder';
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
    (value.color === undefined || isCardColor(value.color)) &&
    (value.tags === undefined || isTagList(value.tags)) &&
    (value.folderId === undefined ||
      (typeof value.folderId === 'string' && value.folderId.length > 0)) &&
    isValidContent(value.type as BlockType, value.content)
  );
}

// A card can only sit in a folder that exists, and folders don't nest. A
// card pointing anywhere else goes back on the canvas.
export function withValidFolders(blocks: Block[]): Block[] {
  const folderIds = new Set(
    blocks.filter((block) => block.type === 'folder').map((block) => block.id),
  );
  return blocks.map((block) => {
    if (
      block.folderId === undefined ||
      (block.type !== 'folder' && folderIds.has(block.folderId))
    ) {
      return block;
    }
    const rest = { ...block };
    delete rest.folderId;
    return rest;
  });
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
    typeof value.version !== 'number' ||
    !SUPPORTED_BACKUP_VERSIONS.includes(value.version) ||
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

  // Older versions are a subset of this one, so they upgrade as they are.
  return {
    ...value,
    version: BACKUP_VERSION,
    blocks: withValidFolders(value.blocks),
  } as WorkspaceBackup;
}
