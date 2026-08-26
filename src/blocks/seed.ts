import type { Block } from './types';

export const demoBlocks: Block[] = [
  {
    id: 'demo-note',
    type: 'note',
    x: 180,
    y: 170,
    width: 320,
    height: 190,
    zIndex: 1,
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
