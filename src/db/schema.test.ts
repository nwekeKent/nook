import { representativeBlocks as demoBlocks } from '@/test/fixtures/workspace-fixtures';
import { INITIAL_VIEWPORT } from '@/canvas/viewport-constants';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  createBackup,
  parseBackup,
} from './schema';

describe('workspace backups', () => {
  it('exports and parses the current version', () => {
    const blocks = Object.fromEntries(
      demoBlocks.map((block) => [block.id, block]),
    );
    const backup = createBackup(blocks, INITIAL_VIEWPORT);

    expect(backup).toMatchObject({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      viewport: INITIAL_VIEWPORT,
      blocks: demoBlocks,
    });
    expect(parseBackup(JSON.parse(JSON.stringify(backup)))).toEqual(backup);
  });

  it('rejects unsupported, malformed, and duplicate data', () => {
    expect(() => parseBackup({ format: BACKUP_FORMAT, version: 99 })).toThrow(
      'valid Nook backup',
    );

    const backup = createBackup(
      { [demoBlocks[0].id]: demoBlocks[0] },
      INITIAL_VIEWPORT,
    );
    expect(() =>
      parseBackup({ ...backup, blocks: [{ ...demoBlocks[0], width: -1 }] }),
    ).toThrow('valid Nook backup');
    expect(() =>
      parseBackup({ ...backup, blocks: [demoBlocks[0], demoBlocks[0]] }),
    ).toThrow('duplicate block IDs');
  });

  it('round-trips stickies and rejects an unknown sticky colour', () => {
    const sticky = {
      id: 'sticky-1',
      type: 'sticky' as const,
      x: 0,
      y: 0,
      width: 200,
      height: 200,
      zIndex: 1,
      createdAt: 1,
      updatedAt: 1,
      content: { text: 'Ask Sam', color: 'pink' as const },
    };
    const backup = createBackup({ [sticky.id]: sticky }, INITIAL_VIEWPORT);

    expect(parseBackup(JSON.parse(JSON.stringify(backup))).blocks).toEqual([
      sticky,
    ]);
    expect(() =>
      parseBackup({
        ...backup,
        blocks: [{ ...sticky, content: { text: '', color: 'orange' } }],
      }),
    ).toThrow('valid Nook backup');
  });

  it('round-trips card colours and tags', () => {
    const note = { ...demoBlocks[0], color: 'rose' as const, tags: ['launch'] };
    const backup = createBackup({ [note.id]: note }, INITIAL_VIEWPORT);

    expect(backup.version).toBe(2);
    expect(parseBackup(JSON.parse(JSON.stringify(backup))).blocks).toEqual([
      note,
    ]);
  });

  it('restores version 1 backups as the current version', () => {
    const backup = createBackup(
      { [demoBlocks[0].id]: demoBlocks[0] },
      INITIAL_VIEWPORT,
    );

    const parsed = parseBackup({ ...backup, version: 1 });

    expect(parsed.version).toBe(BACKUP_VERSION);
    expect(parsed.blocks).toEqual([demoBlocks[0]]);
  });

  it('rejects unknown colours and malformed tags', () => {
    const backup = createBackup(
      { [demoBlocks[0].id]: demoBlocks[0] },
      INITIAL_VIEWPORT,
    );
    const withBlock = (changes: Record<string, unknown>) => ({
      ...backup,
      blocks: [{ ...demoBlocks[0], ...changes }],
    });

    expect(() => parseBackup(withBlock({ color: 'teal' }))).toThrow(
      'valid Nook backup',
    );
    for (const tags of [['Launch'], ['#launch'], ['a', 'a'], [''], 'launch']) {
      expect(() => parseBackup(withBlock({ tags }))).toThrow(
        'valid Nook backup',
      );
    }
  });
});
