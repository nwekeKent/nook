// Browsers may evict IndexedDB under storage pressure unless the origin has
// been granted persistent storage. Requests are best-effort and silent.

export type StorageInfo = {
  usage: number | null;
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

export async function getStorageInfo(): Promise<StorageInfo | null> {
  try {
    const storage = navigator.storage;
    if (!storage?.estimate) return null;
    const [estimate, persisted] = await Promise.all([
      storage.estimate(),
      storage.persisted?.() ?? false,
    ]);
    return { usage: estimate.usage ?? null, persisted };
  } catch {
    return null;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
