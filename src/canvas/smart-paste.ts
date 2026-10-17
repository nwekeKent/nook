import type { BlockContent, BlockType } from '@/blocks/types';
import { normalizeHttpUrl } from '@/blocks/link/url';
import type { CodeLanguage } from '@/lib/languages';

export type SmartPasteResult = {
  type: BlockType;
  content: BlockContent;
};

const codeSignals =
  /(^|\n)\s*(const|let|var|function|func|interface|class|import|export|def|package|SELECT|INSERT|UPDATE|CREATE)\b|^\s*#!|^\s*from [\w.]+ import |^\s*<[a-z!][\w-]*|[{};]\s*$/m;

export function classifyPastedText(value: string): SmartPasteResult | null {
  const text = value.trim();
  if (!text) return null;

  const normalizedUrl = normalizeHttpUrl(text);
  if (normalizedUrl.url && looksLikeLink(text, normalizedUrl.url)) {
    return {
      type: 'link',
      content: { url: normalizedUrl.url },
    };
  }

  if (text.includes('\n') && codeSignals.test(text)) {
    return {
      type: 'code',
      content: {
        language: inferLanguage(text),
        code: value,
      },
    };
  }

  return { type: 'note', content: { text: value } };
}

// A bare word like "hello" normalizes to https://hello/, so pasted text only
// becomes a link with an explicit scheme or a dotted host such as example.com.
function looksLikeLink(text: string, url: string) {
  if (/\s/.test(text)) return false;
  if (/^https?:\/\//i.test(text)) return true;
  return /\.[a-z]{2,}$/i.test(new URL(url).hostname);
}

// Ordered from most to least specific: each check only runs when the more
// distinctive languages above it have been ruled out.
const languageRules: Array<[CodeLanguage, RegExp]> = [
  ['html', /^\s*<(!doctype\b|[a-z][\w-]*[\s>/])/i],
  [
    'bash',
    /^#!.*\b(ba|z)?sh\b|^\s*\$ \S|^\s*(npm|pnpm|yarn|git|cd|sudo|brew|curl) /m,
  ],
  ['go', /\bpackage \w+\s*$|\bfunc (\(\w+ \*?\w+\) )?\w+\(|\w+ := /m],
  [
    'sql',
    /^\s*(SELECT\b[\s\S]*\bFROM|INSERT INTO|UPDATE \w+ SET|DELETE FROM|CREATE (TABLE|INDEX|VIEW)|ALTER TABLE|WITH \w+ AS)\b/im,
  ],
  [
    'python',
    /^\s*def \w+\(.*\)\s*(->.*)?:\s*$|^\s*from [\w.]+ import \w|^\s*import [\w.]+(, [\w.]+)*\s*$|^\s*(elif|except)\b.*:\s*$|^\s*class \w+(\(.*\))?:\s*$/m,
  ],
  [
    'typescript',
    /\b(interface|enum|implements|readonly|namespace)\s+\w|\btype \w+(<.*>)? = |\w\??: (string|number|boolean|unknown|any|void|never)\b|\bas const\b|<\w+(, \w+)*>\(/,
  ],
  [
    'css',
    /^\s*(@media|@import|[.#]?[\w-]+(\s*[,>+~]?\s*[.#]?[\w-]+)*)\s*\{[^}]*:[^}]*\}?/m,
  ],
  ['javascript', /\b(const|let|var|function|class|import|export|return)\b|=>/],
];

function inferLanguage(code: string): CodeLanguage {
  const trimmed = code.trim();
  if (/^[[{]/.test(trimmed)) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // Not JSON; an object literal or block falls through to the rules.
    }
  }
  return (
    languageRules.find(([, pattern]) => pattern.test(code))?.[0] ?? 'typescript'
  );
}
