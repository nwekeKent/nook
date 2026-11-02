// Browsers may evict IndexedDB under storage pressure unless the origin has
// been granted persistent storage. Requests are best-effort and silent.

import { db, type NookDatabase } from './database';

export type StorageInfo = {
  dataBytes: number | null;
  persisted: boolean;
};

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    const storage = navigator.storage;
    if (!storage?.persist) return false;
    if (await storage.persisted()) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}

// The browser's own usage estimate also counts the offline app cache, so the
// size shown to the user is that of the stored blocks and settings instead.
export async function getWorkspaceDataSize(
  database: NookDatabase = db,
): Promise<number | null> {
  try {
    const [blocks, settings] = await Promise.all([
      database.blocks.toArray(),
      database.settings.toArray(),
    ]);
    return new TextEncoder().encode(JSON.stringify({ blocks, settings }))
      .length;
  } catch {
    return null;
  }
}

export async function getStorageInfo(): Promise<StorageInfo | null> {
  try {
    const [dataBytes, persisted] = await Promise.all([
      getWorkspaceDataSize(),
      navigator.storage?.persisted?.() ?? false,
    ]);
    return { dataBytes, persisted };
  } catch {
    return null;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
