import type { Block } from '@/blocks/types';
import { representativeBlocks } from '@/test/fixtures/workspace-fixtures';

import {
  blockDisplayTitle,
  countByType,
  describeDistance,
  searchBlocks,
  viewportFocusing,
} from './search';

const blocks = structuredClone(representativeBlocks);
const canvas = { width: 1000, height: 800 };
const atOrigin = { x: 0, y: 0, zoom: 1 };

function withChanges(block: Block, changes: Partial<Block>) {
  return { ...block, ...changes } as Block;
}

describe('searchBlocks', () => {
  it('lists every card, newest edit first, for an empty query', () => {
    const [note, link, ...rest] = blocks;
    const results = searchBlocks(
      [note, withChanges(link, { updatedAt: note.updatedAt + 1 }), ...rest],
      '  ',
    );

    expect(results).toHaveLength(blocks.length);
    expect(results[0].block.id).toBe('demo-link');
  });

  it('forgives a typo or two, ranking near misses after exact matches', () => {
    // A swapped pair, a missing letter, and a misspelt start of a word.
    for (const query of ['regsitry', 'registy', 'craete', 'regis']) {
      expect(searchBlocks(blocks, query)[0]?.block.id).toBe('demo-code');
    }
    const [result] = searchBlocks(blocks, 'regsitry');
    expect(result.highlights).toEqual(['registry']);
    // Words under four letters have to match exactly.
    expect(searchBlocks(blocks, 'tso')).toEqual([]);
    expect(searchBlocks(blocks, 'regs')).not.toEqual([]);

    const exact = withChanges(blocks[0], {
      id: 'exact',
      title: 'Registry',
      updatedAt: 0,
    });
    const near = withChanges(blocks[0], {
      id: 'near',
      title: 'Regstry',
      updatedAt: Date.now() * 2,
    });
    expect(
      searchBlocks([near, exact], 'registry').map(({ block }) => block.id),
    ).toEqual(['exact', 'near']);
  });

  it('finds words in titles and content, in any case and order', () => {
    expect(
      searchBlocks(blocks, 'REGISTRY create').map(({ block }) => block.id),
    ).toEqual(['demo-code']);
    expect(
      searchBlocks(blocks, 'first note').map(({ block }) => block.id),
    ).toEqual(['demo-task']);
    expect(searchBlocks(blocks, 'inkandswitch')[0].block.id).toBe('demo-link');
    expect(searchBlocks(blocks, 'nothing like this')).toEqual([]);
  });

  it('ranks title matches above content matches', () => {
    const results = searchBlocks(
      [
        withChanges(blocks[0], {
          id: 'body-match',
          title: 'Other',
          updatedAt: 10,
        }),
        withChanges(blocks[0], { id: 'title-match', title: 'Quiet room' }),
      ],
      'quiet',
    );

    expect(results.map(({ block }) => block.id)).toEqual([
      'title-match',
      'body-match',
    ]);
  });

  it('cuts long content down to the part that matched', () => {
    const [result] = searchBlocks(blocks, 'compete');

    expect(result.snippet.startsWith('…')).toBe(true);
    expect(result.snippet).toContain('compete');
    expect(result.snippet.length).toBeLessThanOrEqual(92);
  });

  it('counts results by type', () => {
    expect(countByType(searchBlocks(blocks, ''))).toEqual({
      note: 1,
      link: 1,
      code: 1,
      task: 1,
    });
  });
});

describe('blockDisplayTitle', () => {
  it('falls back to the first words, then the type', () => {
    const note = withChanges(blocks[0], {
      title: '  ',
      content: { text: '\nFirst line\nsecond' },
    });
    const empty = withChanges(blocks[0], { title: '', content: { text: '' } });
    const link = withChanges(blocks[1], {
      title: undefined,
      content: { url: 'https://www.example.com/a' },
    });

    expect(blockDisplayTitle(note)).toBe('First line');
    expect(blockDisplayTitle(empty)).toBe('Untitled note');
    expect(blockDisplayTitle(link)).toBe('example.com');
  });
});

describe('describeDistance', () => {
  const card = { width: 200, height: 100 };

  it('says when a card is on screen', () => {
    expect(
      describeDistance({ ...card, x: 100, y: 100 }, atOrigin, canvas),
    ).toBe('In view');
  });

  it('counts screens in the main directions', () => {
    expect(
      describeDistance({ ...card, x: 2900, y: 350 }, atOrigin, canvas),
    ).toBe('3 screens right');
    expect(
      describeDistance({ ...card, x: 400, y: -1250 }, atOrigin, canvas),
    ).toBe('2 screens up');
    expect(
      describeDistance({ ...card, x: 1400, y: 1200 }, atOrigin, canvas),
    ).toBe('1 screen down and right');
  });
});

describe('viewportFocusing', () => {
  const rect = { x: 1000, y: 500, width: 200, height: 100 };

  it('centres the card and keeps a readable zoom', () => {
    expect(viewportFocusing(rect, canvas, atOrigin, 96)).toEqual({
      x: 500 - 1100,
      y: 400 - 550,
      zoom: 1,
    });
    expect(
      viewportFocusing(rect, canvas, { ...atOrigin, zoom: 1.5 }, 96).zoom,
    ).toBe(1.5);
    // Zoomed far out, it comes back to 100%.
    expect(
      viewportFocusing(rect, canvas, { ...atOrigin, zoom: 0.3 }, 96).zoom,
    ).toBe(1);
  });

  it('zooms out to fit a card bigger than the screen', () => {
    const big = { x: 0, y: 0, width: 1616, height: 400 };

    expect(viewportFocusing(big, canvas, atOrigin, 96).zoom).toBe(0.5);
  });
});
