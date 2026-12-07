import type { IconSvgElement } from '@hugeicons/react';
import type { ReactNode } from 'react';

export type BlockType = 'note' | 'code' | 'link' | 'task' | 'sticky' | 'folder';

export type NoteContent = {
  text: string;
};

export type CodeContent = {
  language: string;
  code: string;
};

export type LinkContent = {
  url: string;
  pageTitle?: string;
  favicon?: string;
};

export type TaskItem = {
  id: string;
  text: string;
  done: boolean;
};

export type TaskContent = {
  items: TaskItem[];
};

export type StickyColor = 'yellow' | 'pink' | 'green' | 'blue' | 'purple';

export type StickyContent = {
  text: string;
  color: StickyColor;
};

// A folder holds other cards, which point at it with `folderId`. Its name is
// the card title, so its content only marks what it is.
export type FolderContent = { kind: 'folder' };

// A colour the user picks for their own grouping. No colour keeps the
// type's own tint.
export type CardColor = 'rose' | 'orange' | 'green' | 'blue' | 'purple';

type BlockBase<TType extends BlockType, TContent> = {
  id: string;
  type: TType;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  createdAt: number;
  updatedAt: number;
  title?: string;
  color?: CardColor;
  // Lowercase, without the leading #.
  tags?: string[];
  // The folder card this card is inside. Cards in a folder are off the canvas.
  folderId?: string;
  content: TContent;
};

export type NoteBlockData = BlockBase<'note', NoteContent>;
export type CodeBlockData = BlockBase<'code', CodeContent>;
export type LinkBlockData = BlockBase<'link', LinkContent>;
export type TaskBlockData = BlockBase<'task', TaskContent>;
export type StickyBlockData = BlockBase<'sticky', StickyContent>;
export type FolderBlockData = BlockBase<'folder', FolderContent>;

export type Block =
  | NoteBlockData
  | CodeBlockData
  | LinkBlockData
  | TaskBlockData
  | StickyBlockData
  | FolderBlockData;

export type BlockContent =
  | NoteContent
  | CodeContent
  | LinkContent
  | TaskContent
  | StickyContent
  | FolderContent;

export type BlockContentByType = {
  note: NoteContent;
  code: CodeContent;
  link: LinkContent;
  task: TaskContent;
  sticky: StickyContent;
  folder: FolderContent;
};

// A card inside a folder, as the folder card lists it.
export type FolderItem = {
  id: string;
  title: string;
  icon: IconSvgElement;
  accent: { fg: string; soft: string };
  // The card's own surface colours, so its chip looks like it.
  surface: Record<`--${string}`, string>;
};

export type BlockBodyRuntime = {
  editing: boolean;
  startEditing: () => void;
  stopEditing: () => void;
  getBlock: () => Block | undefined;
  commitContent: <TType extends BlockType>(
    type: TType,
    content: BlockContentByType[TType],
  ) => void;
  resizeHeight: (height: number) => void;
  // Only for folder cards: what is inside, and opening it.
  folder?: { items: FolderItem[]; open: () => void };
};

export type BlockBodyProps = {
  block: Block;
  autoFocus?: boolean;
  runtime: BlockBodyRuntime;
  children?: ReactNode;
};
