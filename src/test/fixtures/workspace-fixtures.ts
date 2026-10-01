import type { Block, BlockType } from '@/blocks/types';

const FIXTURE_TIMESTAMP = Date.UTC(2026, 0, 1);

export const representativeBlocks: Block[] = [
  {
    id: 'demo-note',
    type: 'note',
    x: 180,
    y: 170,
    width: 320,
    height: 190,
    zIndex: 1,
    createdAt: FIXTURE_TIMESTAMP,
    updatedAt: FIXTURE_TIMESTAMP,
    title: 'Launch notes',
    content: {
      text: 'Keep the workspace quiet. Everything should be close enough to reach, but never compete with the work itself.',
    },
  },
  {
    id: 'demo-link',
    type: 'link',
    x: 940,
    y: 160,
    width: 300,
    height: 130,
    zIndex: 2,
    createdAt: FIXTURE_TIMESTAMP,
    updatedAt: FIXTURE_TIMESTAMP,
    title: 'Local-first software',
    content: {
      url: 'https://www.inkandswitch.com/local-first/',
      pageTitle: 'You own your data, in spite of the cloud',
    },
  },
  {
    id: 'demo-code',
    type: 'code',
    x: 560,
    y: 390,
    width: 410,
    height: 230,
    zIndex: 3,
    createdAt: FIXTURE_TIMESTAMP,
    updatedAt: FIXTURE_TIMESTAMP,
    title: 'createBlock.ts',
    content: {
      language: 'typescript',
      code: [
        'const createBlock = (type) => {',
        '  return registry[type].create({',
        '    id: crypto.randomUUID(),',
        '    position: viewport.center,',
        '  });',
        '};',
      ].join('\n'),
    },
  },
  {
    id: 'demo-task',
    type: 'task',
    x: 210,
    y: 570,
    width: 290,
    height: 200,
    zIndex: 4,
    createdAt: FIXTURE_TIMESTAMP,
    updatedAt: FIXTURE_TIMESTAMP,
    title: 'Canvas prototype',
    content: {
      items: [
        { id: 'task-1', text: 'Set the visual direction', done: true },
        { id: 'task-2', text: 'Build the canvas shell', done: true },
        { id: 'task-3', text: 'Test the first note flow', done: false },
      ],
    },
  },
];

export type ScaleFixtureSize = 100 | 250 | 500;

const fixtureTypes: BlockType[] = ['note', 'code', 'link', 'task'];

export function createWorkspaceFixture(count: ScaleFixtureSize): Block[] {
  return Array.from({ length: count }, (_, index) => {
    const type = fixtureTypes[index % fixtureTypes.length];
    const base = {
      id: `scale-${type}-${index + 1}`,
      x: (index % 10) * 440,
      y: Math.floor(index / 10) * 260,
      zIndex: index + 1,
      createdAt: FIXTURE_TIMESTAMP + index,
      updatedAt: FIXTURE_TIMESTAMP + index,
      title: `${type[0].toUpperCase()}${type.slice(1)} ${index + 1}`,
    };

    if (type === 'note') {
      return {
        ...base,
        type,
        width: 320,
        height: 190,
        content: {
          text: `Fixture note ${index + 1}\n\nA short idea for profiling.`,
        },
      };
    }
    if (type === 'code') {
      return {
        ...base,
        type,
        width: 410,
        height: 230,
        content: {
          language: 'typescript',
          code: `const fixture${index + 1} = { ready: true };`,
        },
      };
    }
    if (type === 'link') {
      return {
        ...base,
        type,
        width: 300,
        height: 130,
        content: {
          url: `https://example.com/reference/${index + 1}`,
          pageTitle: `Reference ${index + 1}`,
        },
      };
    }
    return {
      ...base,
      type,
      width: 290,
      height: 200,
      content: {
        items: [
          {
            id: `scale-task-item-${index + 1}`,
            text: `Review fixture ${index + 1}`,
            done: index % 8 === 3,
          },
        ],
      },
    };
  });
}
