import {
  addTag,
  isTagList,
  MAX_TAGS,
  normalizeTag,
  tagsInUse,
} from './card-meta';

describe('normalizeTag', () => {
  it('lowercases, drops the #, and turns spaces into dashes', () => {
    expect(normalizeTag('  #Launch Day ')).toBe('launch-day');
    expect(normalizeTag('##Ünïcode_ok')).toBe('ünïcode_ok');
    expect(normalizeTag('a/b, c!')).toBe('ab-c');
    expect(normalizeTag('   ')).toBe('');
    expect(normalizeTag('x'.repeat(40))).toHaveLength(24);
  });
});

describe('addTag', () => {
  it('adds new tags and ignores empty, duplicate, or overflowing ones', () => {
    expect(addTag(['launch'], 'Copy')).toEqual(['launch', 'copy']);
    expect(addTag(['launch'], '#LAUNCH')).toEqual(['launch']);
    expect(addTag(['launch'], ' # ')).toEqual(['launch']);
    const full = Array.from({ length: MAX_TAGS }, (_, index) => `t${index}`);
    expect(addTag(full, 'more')).toEqual(full);
  });
});

describe('tagsInUse', () => {
  it('lists tags by how many cards use them, then alphabetically', () => {
    expect(
      tagsInUse([
        { tags: ['later', 'launch'] },
        { tags: ['launch', 'design'] },
        {},
      ]),
    ).toEqual(['launch', 'design', 'later']);
  });
});

describe('isTagList', () => {
  it('accepts only normalised, unique tags', () => {
    expect(isTagList(['launch', 'copy-pass'])).toBe(true);
    expect(isTagList([])).toBe(true);
    expect(isTagList(['Launch'])).toBe(false);
    expect(isTagList(['a', 'a'])).toBe(false);
    expect(isTagList('launch')).toBe(false);
  });
});
