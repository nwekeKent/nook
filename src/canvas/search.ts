import { blockRegistry } from '@/blocks/block-registry';
import type { Block, BlockType } from '@/blocks/types';
import {
  clampZoom,
  fitBounds,
  rectIntersectsViewport,
  worldToScreen,
} from '@/canvas/geometry';
import { MAX_ZOOM } from '@/canvas/viewport-constants';
import type { Viewport } from '@/canvas/viewport-types';

export type SearchResult = {
  block: Block;
  title: string;
  snippet: string;
  // The text to highlight: the query's words, plus any near misses they
  // matched ("lanch" finds "launch").
  highlights: string[];
};

type Rect = { x: number; y: number; width: number; height: number };
type Size = { width: number; height: number };

const SNIPPET_LENGTH = 90;
const SNIPPET_LEAD = 24;

function firstLine(text: string) {
  return text.trim().split('\n')[0]?.trim() ?? '';
}

function collapse(text: string) {
  return text.replace(/\s+/g, ' ').trim();
}

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

// Everything a card can be found by, besides its title.
export function blockBodyText(block: Block): string {
  const tags = block.tags?.map((tag) => `#${tag}`).join(' ');
  const text = contentText(block);
  return tags ? `${text}\n${tags}` : text;
}

function contentText(block: Block): string {
  switch (block.type) {
    case 'note':
    case 'sticky':
      return block.content.text;
    case 'code':
      return block.content.code;
    case 'link':
      return [block.content.pageTitle, block.content.url]
        .filter(Boolean)
        .join(' ');
    case 'task':
      return block.content.items.map((item) => item.text).join(' · ');
    case 'folder':
      return '';
  }
}

// The name a card goes by in results: its title, else its first words.
export function blockDisplayTitle(block: Block): string {
  const title = block.title?.trim();
  if (title) return title;
  const fallback =
    block.type === 'link'
      ? block.content.pageTitle ||
        (block.content.url && hostname(block.content.url))
      : block.type === 'task'
        ? block.content.items.find((item) => item.text.trim())?.text
        : firstLine(contentText(block));
  return (
    fallback?.trim() ||
    `Untitled ${blockRegistry[block.type].label.toLowerCase()}`
  );
}

export function queryTerms(query: string) {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

function snippetFor(body: string, terms: string[]) {
  const text = collapse(body);
  if (text.length <= SNIPPET_LENGTH) return text;
  const lower = text.toLowerCase();
  const hit = terms
    .map((term) => lower.indexOf(term))
    .filter((index) => index >= 0)
    .sort((a, b) => a - b)[0];
  const start = hit === undefined ? 0 : Math.max(0, hit - SNIPPET_LEAD);
  const end = Math.min(text.length, start + SNIPPET_LENGTH);
  return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
}

function score(title: string, query: string, terms: string[]) {
  const lower = title.toLowerCase();
  if (lower.startsWith(query)) return 4;
  if (lower.includes(query)) return 3;
  if (terms.every((term) => lower.includes(term))) return 2;
  return 1;
}

// Edits (insert, delete, swap two neighbours, replace) between two words,
// giving up once it passes max.
function editDistance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let previousRow: number[] = [];
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const twoBack = previousRow;
    previousRow = row;
    row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(
        previousRow[j] + 1,
        row[j - 1] + 1,
        previousRow[j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, twoBack[j - 2] + 1);
      }
      row[j] = value;
      best = Math.min(best, value);
    }
    if (best > max) return max + 1;
  }
  return row[b.length];
}

// How many typos a word of this length may have: none under four letters,
// one up to seven, then two.
function allowedTypos(term: string) {
  if (term.length < 4) return 0;
  return term.length < 8 ? 1 : 2;
}

// A word in the text that the term is a near miss of, either the whole word
// or its start (so a misspelt prefix still finds the word).
function nearMiss(term: string, words: string[]) {
  const max = allowedTypos(term);
  if (max === 0) return undefined;
  return words.find(
    (word) =>
      editDistance(term, word, max) <= max ||
      (word.length > term.length &&
        editDistance(term, word.slice(0, term.length), max) <= max),
  );
}

// Every word of the query must appear in the title or content, or a word
// close to it must (one typo for short words, two for long ones). Title
// matches rank first, near misses last, then the most recently edited cards.
// An empty query lists the most recently edited cards.
export function searchBlocks(blocks: Block[], query: string): SearchResult[] {
  const terms = queryTerms(query);
  const phrase = terms.join(' ');

  return blocks
    .map((block) => {
      const title = blockDisplayTitle(block);
      const body = blockBodyText(block);
      const haystack = `${title}\n${body}`.toLowerCase();
      let words: string[] | undefined;
      let fuzzy = false;
      const highlights: string[] = [];
      for (const term of terms) {
        if (haystack.includes(term)) {
          highlights.push(term);
          continue;
        }
        words ??= haystack.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
        const word = nearMiss(term, words);
        if (!word) return null;
        fuzzy = true;
        highlights.push(word);
      }
      return {
        result: {
          block,
          title,
          snippet: snippetFor(body, highlights),
          highlights,
        },
        rank: terms.length ? (fuzzy ? 0.5 : score(title, phrase, terms)) : 0,
      };
    })
    .filter((entry) => entry !== null)
    .sort(
      (a, b) =>
        b.rank - a.rank || b.result.block.updatedAt - a.result.block.updatedAt,
    )
    .map((entry) => entry.result);
}

export function countByType(results: SearchResult[]) {
  const counts: Partial<Record<BlockType, number>> = {};
  for (const { block } of results) {
    counts[block.type] = (counts[block.type] ?? 0) + 1;
  }
  return counts;
}

// Where a card is relative to the screen, e.g. "2 screens right".
export function describeDistance(
  rect: Rect,
  viewport: Viewport,
  canvas: Size,
): string {
  if (canvas.width === 0 || canvas.height === 0) return '';
  if (rectIntersectsViewport(rect, viewport, canvas)) return 'In view';

  const centre = worldToScreen(
    { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
    viewport,
  );
  const dx = (centre.x - canvas.width / 2) / canvas.width;
  const dy = (centre.y - canvas.height / 2) / canvas.height;
  const vertical = dy > 0 ? 'down' : 'up';
  const horizontal = dx > 0 ? 'right' : 'left';
  const directions = [
    Math.abs(dy) >= 0.5 ? vertical : null,
    Math.abs(dx) >= 0.5 ? horizontal : null,
  ].filter(Boolean);
  if (directions.length === 0) {
    directions.push(Math.abs(dx) > Math.abs(dy) ? horizontal : vertical);
  }
  const screens = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy))));
  return `${screens} ${screens === 1 ? 'screen' : 'screens'} ${directions.join(' and ')}`;
}

// Centres a card. Keeps the current zoom unless the card would be too small
// to read (raised to 100%) or would not fit on screen (zoomed out to fit).
export function viewportFocusing(
  rect: Rect,
  canvas: Size,
  current: Viewport,
  padding: number,
): Viewport {
  const fitZoom = fitBounds(rect, canvas, padding, MAX_ZOOM).zoom;
  const zoom = clampZoom(Math.min(fitZoom, Math.max(current.zoom, 1)));
  return {
    x: canvas.width / 2 - (rect.x + rect.width / 2) * zoom,
    y: canvas.height / 2 - (rect.y + rect.height / 2) * zoom,
    zoom,
  };
}
