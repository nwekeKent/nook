import { useShallow } from 'zustand/react/shallow';

import { useWorkspaceStore } from '@/stores/workspace-store';

// Every folder, most recently changed first, with how many cards it holds.
export function useFolderList() {
  // Flat [id, name, count, ...] so the shallow compare sees plain values.
  const flat = useWorkspaceStore(
    useShallow((state) =>
      Object.values(state.blocks)
        .filter((block) => block.type === 'folder')
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .flatMap((folder) => [
          folder.id,
          folder.title ?? 'Untitled folder',
          Object.values(state.blocks).filter(
            (block) => block.folderId === folder.id,
          ).length,
        ]),
    ),
  );
  const folders: { id: string; title: string; inside: number }[] = [];
  for (let index = 0; index < flat.length; index += 3) {
    folders.push({
      id: flat[index] as string,
      title: flat[index + 1] as string,
      inside: flat[index + 2] as number,
    });
  }
  return folders;
}
