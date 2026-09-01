import type { ComponentType } from 'react';
import type { Icon } from '@phosphor-icons/react/dist/lib/types';
import { CheckSquareIcon } from '@phosphor-icons/react/dist/csr/CheckSquare';
import { CodeIcon } from '@phosphor-icons/react/dist/csr/Code';
import { LinkSimpleIcon } from '@phosphor-icons/react/dist/csr/LinkSimple';
import { NotePencilIcon } from '@phosphor-icons/react/dist/csr/NotePencil';

import { CodeBlockBody } from '@/blocks/code/code-block-body';
import { LinkBlockBody } from '@/blocks/link/link-block-body';
import { NoteBlockBody } from '@/blocks/note/note-block-body';
import { TaskBlockBody } from '@/blocks/task/task-block-body';
import type {
  BlockBodyProps,
  BlockType,
  CodeContent,
  LinkContent,
  NoteContent,
  TaskContent,
} from '@/blocks/types';

type BlockFactoryArgs = {
  id: string;
  x: number;
  y: number;
  zIndex: number;
};

export type BlockDefinition<TType extends BlockType, TContent> = {
  label: string;
  description: string;
  icon: Icon;
  body: ComponentType<BlockBodyProps>;
  defaultSize: { width: number; height: number };
  minSize: { width: number; height: number };
  createBlock: (args: BlockFactoryArgs) => {
    id: string;
    type: TType;
    x: number;
    y: number;
    zIndex: number;
    width: number;
    height: number;
    createdAt: number;
    updatedAt: number;
    content: TContent;
  };
};

export const blockRegistry: {
  note: BlockDefinition<'note', NoteContent>;
  code: BlockDefinition<'code', CodeContent>;
  link: BlockDefinition<'link', LinkContent>;
  task: BlockDefinition<'task', TaskContent>;
} = {
  note: {
    label: 'Note',
    description: 'Capture a thought or explanation',
    icon: NotePencilIcon,
    body: NoteBlockBody,
    defaultSize: { width: 320, height: 190 },
    minSize: { width: 220, height: 120 },
    createBlock: ({ id, x, y, zIndex }) => {
      const timestamp = Date.now();
      return {
        id,
        type: 'note',
        x,
        y,
        zIndex,
        width: 320,
        height: 190,
        createdAt: timestamp,
        updatedAt: timestamp,
        content: { text: '' },
      };
    },
  },
  code: {
    label: 'Code',
    description: 'Save a highlighted snippet',
    icon: CodeIcon,
    body: CodeBlockBody,
    defaultSize: { width: 410, height: 230 },
    minSize: { width: 280, height: 160 },
    createBlock: ({ id, x, y, zIndex }) => {
      const timestamp = Date.now();
      return {
        id,
        type: 'code',
        x,
        y,
        zIndex,
        width: 410,
        height: 230,
        createdAt: timestamp,
        updatedAt: timestamp,
        content: { language: 'typescript', code: '' },
      };
    },
  },
  link: {
    label: 'Link',
    description: 'Keep a useful reference nearby',
    icon: LinkSimpleIcon,
    body: LinkBlockBody,
    defaultSize: { width: 300, height: 130 },
    minSize: { width: 240, height: 120 },
    createBlock: ({ id, x, y, zIndex }) => {
      const timestamp = Date.now();
      return {
        id,
        type: 'link',
        x,
        y,
        zIndex,
        width: 300,
        height: 130,
        createdAt: timestamp,
        updatedAt: timestamp,
        content: { url: '' },
      };
    },
  },
  task: {
    label: 'Task',
    description: 'Track a short checklist',
    icon: CheckSquareIcon,
    body: TaskBlockBody,
    defaultSize: { width: 290, height: 200 },
    minSize: { width: 220, height: 140 },
    createBlock: ({ id, x, y, zIndex }) => {
      const timestamp = Date.now();
      return {
        id,
        type: 'task',
        x,
        y,
        zIndex,
        width: 290,
        height: 200,
        createdAt: timestamp,
        updatedAt: timestamp,
        content: { items: [] },
      };
    },
  },
};
