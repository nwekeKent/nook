import type { ComponentType } from 'react';
import type { IconSvgElement } from '@hugeicons/react';
import {
  CodeIcon,
  Link01Icon,
  NoteEditIcon,
  SquareCheckIcon,
} from '@hugeicons/core-free-icons';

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
  icon: IconSvgElement;
  accent: { fg: string; soft: string };
  // Per-card overrides of the theme tokens, so each type gets its own tint.
  surface: Record<`--${string}`, string>;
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
    icon: NoteEditIcon,
    accent: { fg: 'var(--type-note)', soft: 'var(--type-note-soft)' },
    surface: {
      '--card': 'var(--type-note-card)',
      '--card-header': 'var(--type-note-card-header)',
      '--card-border': 'var(--type-note-card-border)',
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
    icon: CodeIcon,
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
        content: { language: 'typescript', code: '' },
      };
    },
  },
  link: {
    label: 'Link',
    description: 'Keep a useful reference nearby',
    icon: Link01Icon,
    accent: { fg: 'var(--type-link)', soft: 'var(--type-link-soft)' },
    surface: {
      '--card': 'var(--type-link-card)',
      '--card-header': 'var(--type-link-card-header)',
      '--card-border': 'var(--type-link-card-border)',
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
    icon: SquareCheckIcon,
    accent: { fg: 'var(--type-task)', soft: 'var(--type-task-soft)' },
    surface: {
      '--card': 'var(--type-task-card)',
      '--card-header': 'var(--type-task-card-header)',
      '--card-border': 'var(--type-task-card-border)',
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
};
