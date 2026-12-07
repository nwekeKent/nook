import type { ComponentType } from 'react';
import type { IconSvgElement } from '@hugeicons/react';
import {
  CodeXmlIcon,
  Link03Icon,
  NotebookIcon,
  AddToListIcon,
  StickyNote01Icon,
  Folder01Icon,
} from '@hugeicons/core-free-icons';

import { CodeBlockBody } from '@/blocks/code/code-block-body';
import { FolderBlockBody } from '@/blocks/folder/folder-block-body';
import { LinkBlockBody } from '@/blocks/link/link-block-body';
import { NoteBlockBody } from '@/blocks/note/note-block-body';
import { StickyBlockBody } from '@/blocks/sticky/sticky-block-body';
import { TaskBlockBody } from '@/blocks/task/task-block-body';
import type {
  BlockBodyProps,
  BlockType,
  CodeContent,
  FolderContent,
  LinkContent,
  NoteContent,
  StickyContent,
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
  icon: IconSvgElement;
  accent: { fg: string; soft: string };
  // Per-card overrides of the theme tokens, so each type gets its own tint.
  surface: Record<`--${string}`, string>;
  body: ComponentType<BlockBodyProps>;
  // What a new card focuses first. Cards without a title start in the body.
  createEdit?: 'title' | 'body';
  // Folders are made from a selection, not from the toolbar.
  creatable?: false;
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

// The note, link and task cards stay pastel in both themes, so their text,
// borders and accents are pinned to the light theme's values.
export const pastelInk = {
  '--card-foreground': '#1b1e1a',
  '--foreground': '#1b1e1a',
  '--muted': '#eef0eb',
  '--muted-foreground': '#5d645b',
  '--accent': '#eef0eb',
  '--accent-foreground': '#1b1e1a',
  '--border': '#e2e5df',
  '--input': '#e2e5df',
  '--destructive': '#b3372f',
  '--type-note': '#8a5a00',
  '--type-note-soft': '#fbf1dc',
  '--type-link': '#1f6f8b',
  '--type-link-soft': '#e1f1f6',
  '--primary': '#2f6f5e',
  '--primary-foreground': '#ffffff',
  '--type-task': '#2f6f5e',
  '--type-task-soft': '#e6f1ed',
} as const;

export const blockRegistry: {
  note: BlockDefinition<'note', NoteContent>;
  code: BlockDefinition<'code', CodeContent>;
  link: BlockDefinition<'link', LinkContent>;
  task: BlockDefinition<'task', TaskContent>;
  sticky: BlockDefinition<'sticky', StickyContent>;
  folder: BlockDefinition<'folder', FolderContent>;
} = {
  note: {
    label: 'Note',
    description: 'Capture a thought or explanation',
    icon: NotebookIcon,
    accent: { fg: 'var(--type-note)', soft: 'var(--type-note-soft)' },
    surface: {
      '--card': 'var(--type-note-card)',
      '--card-header': 'var(--type-note-card-header)',
      '--card-border': 'var(--type-note-card-border)',
      ...pastelInk,
    },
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
    icon: CodeXmlIcon,
    accent: { fg: 'var(--type-code)', soft: 'var(--type-code-soft)' },
    surface: {
      '--card': 'var(--code)',
      '--card-header': 'color-mix(in srgb, var(--code), white 6%)',
      '--card-border': 'color-mix(in srgb, var(--code), white 12%)',
      '--card-foreground': 'var(--code-foreground)',
      '--foreground': 'var(--code-foreground)',
      '--destructive': '#f08a82',
      '--muted-foreground':
        'color-mix(in srgb, var(--code-foreground), transparent 30%)',
      '--accent': 'color-mix(in srgb, var(--code), white 12%)',
      '--accent-foreground': 'var(--code-foreground)',
      // A dark chip, so the icon sits in the header like the pastel cards' do.
      '--type-code': '#8fa8ec',
      '--type-code-soft': 'color-mix(in srgb, var(--code), white 10%)',
    },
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
        content: { language: 'auto', code: '' },
      };
    },
  },
  link: {
    label: 'Link',
    description: 'Keep a useful reference nearby',
    icon: Link03Icon,
    accent: { fg: 'var(--type-link)', soft: 'var(--type-link-soft)' },
    surface: {
      '--card': 'var(--type-link-card)',
      '--card-header': 'var(--type-link-card-header)',
      '--card-border': 'var(--type-link-card-border)',
      ...pastelInk,
    },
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
    icon: AddToListIcon,
    accent: { fg: 'var(--type-task)', soft: 'var(--type-task-soft)' },
    surface: {
      '--card': 'var(--type-task-card)',
      '--card-header': 'var(--type-task-card-header)',
      '--card-border': 'var(--type-task-card-border)',
      ...pastelInk,
    },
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
  sticky: {
    label: 'Sticky',
    description: 'Jot down a quick scrap',
    icon: StickyNote01Icon,
    accent: { fg: '#8a6d00', soft: '#fbe38e' },
    surface: {},
    body: StickyBlockBody,
    createEdit: 'body',
    defaultSize: { width: 200, height: 200 },
    minSize: { width: 140, height: 120 },
    createBlock: ({ id, x, y, zIndex }) => {
      const timestamp = Date.now();
      return {
        id,
        type: 'sticky',
        x,
        y,
        zIndex,
        width: 200,
        height: 200,
        createdAt: timestamp,
        updatedAt: timestamp,
        content: { text: '', color: 'yellow' },
      };
    },
  },
  folder: {
    label: 'Folder',
    description: 'Hold a group of cards',
    icon: Folder01Icon,
    accent: { fg: 'var(--type-folder)', soft: 'var(--type-folder-soft)' },
    surface: {
      '--card': '#f4f2ec',
      '--card-header': '#ebe7dd',
      '--card-border': '#ddd8cb',
      ...pastelInk,
      '--type-folder': '#6b5d3e',
      '--type-folder-soft': '#e6e0d1',
    },
    body: FolderBlockBody,
    creatable: false,
    defaultSize: { width: 280, height: 220 },
    minSize: { width: 220, height: 140 },
    createBlock: ({ id, x, y, zIndex }) => {
      const timestamp = Date.now();
      return {
        id,
        type: 'folder',
        x,
        y,
        zIndex,
        width: 280,
        height: 220,
        createdAt: timestamp,
        updatedAt: timestamp,
        content: { kind: 'folder' },
      };
    },
  },
};

// The types the toolbar, empty state and shortcuts can create.
export const creatableBlockTypes = (
  Object.keys(blockRegistry) as BlockType[]
).filter((type) => blockRegistry[type].creatable !== false);
