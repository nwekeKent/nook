import type { Block, CardColor } from '@/blocks/types';

export const CARD_COLORS = [
  'rose',
  'orange',
  'green',
  'blue',
  'purple',
] as const satisfies readonly CardColor[];

// Pastel in both themes, like the note, link and task tints.
export const cardPalette: Record<
  CardColor,
  { label: string; card: string; header: string; border: string }
> = {
  rose: {
    label: 'Rose',
    card: '#fdeceb',
    header: '#fadcd9',
    border: '#f2c7c3',
  },
  orange: {
    label: 'Orange',
    card: '#fdeedd',
    header: '#fbdfc4',
    border: '#f1cfae',
  },
  green: {
    label: 'Green',
    card: '#e8f4e4',
    header: '#d6ebcf',
    border: '#c3dfba',
  },
  blue: {
    label: 'Blue',
    card: '#e4f0fa',
    header: '#d2e5f5',
    border: '#bcd6ee',
  },
  purple: {
    label: 'Purple',
    card: '#efe9fa',
    header: '#e2d8f5',
    border: '#d0c3ec',
  },
};

export const MAX_TAGS = 8;
export const MAX_TAG_LENGTH = 24;

// "#Launch Day " → "launch-day". Returns '' for nothing usable.
export function normalizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}_-]/gu, '')
    .slice(0, MAX_TAG_LENGTH);
}

// Adds a tag unless it is empty, already there, or the card is full.
export function addTag(tags: readonly string[], raw: string): string[] {
  const tag = normalizeTag(raw);
  if (!tag || tags.includes(tag) || tags.length >= MAX_TAGS) return [...tags];
  return [...tags, tag];
}

// Every tag in use, most used first, then alphabetical.
export function tagsInUse(blocks: readonly Pick<Block, 'tags'>[]): string[] {
  const counts = new Map<string, number>();
  for (const block of blocks) {
    for (const tag of block.tags ?? []) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);
}

// Whether a card shows under the tag filter. No filter shows everything.
export function matchesTags(
  tags: readonly string[] | undefined,
  filters: readonly string[],
  match: 'any' | 'all',
): boolean {
  if (filters.length === 0) return true;
  const own = tags ?? [];
  return match === 'all'
    ? filters.every((tag) => own.includes(tag))
    : filters.some((tag) => own.includes(tag));
}

export function isCardColor(value: unknown): value is CardColor {
  return (CARD_COLORS as readonly unknown[]).includes(value);
}

export function isTagList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_TAGS &&
    value.every(
      (tag) =>
        typeof tag === 'string' && normalizeTag(tag) === tag && tag !== '',
    ) &&
    new Set(value).size === value.length
  );
}
