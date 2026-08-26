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
import type { BlockBodyProps, BlockType } from '@/blocks/types';

export type BlockDefinition = {
  label: string;
  icon: Icon;
  body: ComponentType<BlockBodyProps>;
  defaultSize: { width: number; height: number };
};

export const blockRegistry: Record<BlockType, BlockDefinition> = {
  note: {
    label: 'Note',
    icon: NotePencilIcon,
    body: NoteBlockBody,
    defaultSize: { width: 320, height: 190 },
  },
  code: {
    label: 'Code',
    icon: CodeIcon,
    body: CodeBlockBody,
    defaultSize: { width: 410, height: 230 },
  },
  link: {
    label: 'Link',
    icon: LinkSimpleIcon,
    body: LinkBlockBody,
    defaultSize: { width: 300, height: 130 },
  },
  task: {
    label: 'Task',
    icon: CheckSquareIcon,
    body: TaskBlockBody,
    defaultSize: { width: 290, height: 200 },
  },
};
