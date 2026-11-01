import type { CodeLanguage } from '@/lib/languages';

// Only the start of a large paste is needed to recognise a language.
const SAMPLE_LIMIT = 20_000;

const jsxLike =
  /(return|=>)\s*\(?\s*<[A-Za-z]|<[A-Za-z][\w.]*(\s[^<>]*)?\/>|<\/[A-Za-z][\w.]*>/;
const jsLike = /\b(const|let|var|function|import|export|return)\b|=>/;
const tsLike =
  /\b(interface|enum|implements|readonly|namespace)\s+\w|\btype \w+(<.*>)? = |\w\??: (string|number|boolean|unknown|any|void|never)\b|\bas const\b|<\w+(, \w+)*>\(/;

function matches(pattern: RegExp) {
  return (code: string) => pattern.test(code);
}

function looksLikeMarkdown(code: string) {
  if (/^```/m.test(code)) return true;
  return (
    /^#{1,6} \S/m.test(code) &&
    /^\s*([-*] |\d+\. )\S|\[[^\]\n]+\]\([^)\n]+\)|\*\*[^*\n]+\*\*/m.test(code)
  );
}

function looksLikeYaml(code: string) {
  if (/[{};=()]/.test(code)) return false;
  return (code.match(/^[\w.-]+:(\s|$)/gm)?.length ?? 0) >= 2;
}

// Ordered from most to least specific: each check only runs when the more
// distinctive languages above it have been ruled out.
const languageRules: Array<[CodeLanguage, (code: string) => boolean]> = [
  ['php', matches(/^\s*<\?php/)],
  ['html', matches(/^\s*<(!doctype\b|[a-z][\w-]*[\s>/])/i)],
  [
    'bash',
    matches(
      /^#!.*\b(ba|z)?sh\b|^\s*\$ \S|^\s*(npm|pnpm|yarn|git|cd|sudo|brew|curl) /m,
    ),
  ],
  ['markdown', looksLikeMarkdown],
  ['go', matches(/\bpackage \w+\s*$|\bfunc (\(\w+ \*?\w+\) )?\w+\(|\w+ := /m)],
  [
    'sql',
    matches(
      /^\s*(SELECT\b[\s\S]*\bFROM|INSERT INTO|UPDATE \w+ SET|DELETE FROM|CREATE (TABLE|INDEX|VIEW)|ALTER TABLE|WITH \w+ AS)\b/im,
    ),
  ],
  [
    'python',
    matches(
      /^\s*def \w+\(.*\)\s*(->.*)?:\s*$|^\s*from [\w.]+ import \w|^\s*import [\w.]+(, [\w.]+)*\s*$|^\s*(elif|except)\b.*:\s*$|^\s*class \w+(\(.*\))?:\s*$/m,
    ),
  ],
  [
    'rust',
    matches(
      /\bfn \w+\s*(<[^>]*>)?\(|\blet mut\b|\buse \w+(::\w+)+|\bpub (fn|struct|enum|trait)\b|\bimpl\b[^\n]*\{|\bprintln!\(/,
    ),
  ],
  [
    'java',
    matches(
      /\bpublic (static )?(final )?(class|interface|enum|void)\b|\bSystem\.out\.print|^\s*import java\./m,
    ),
  ],
  [
    'cpp',
    matches(
      /#include <(iostream|vector|string|map|memory|algorithm)>|\bstd::|\btemplate\s*<|\bcout\b/,
    ),
  ],
  [
    'c',
    matches(
      /^\s*#include\s*[<"][\w./]+[>"]|\bint main\s*\(|\bprintf\(|\bmalloc\(/m,
    ),
  ],
  [
    'ruby',
    matches(
      /^\s*def \w+[?!]?(\([^)]*\))?\s*$|^\s*(end|elsif)\s*$|\bputs\b|\battr_(reader|accessor)\b|^\s*require ['"]|\bdo \|\w+\|/m,
    ),
  ],
  ['tsx', (code) => jsxLike.test(code) && tsLike.test(code)],
  ['jsx', (code) => jsxLike.test(code) && jsLike.test(code)],
  ['typescript', matches(tsLike)],
  [
    'css',
    matches(
      /^\s*(@media|@import|[.#]?[\w-]+(\s*[,>+~]?\s*[.#]?[\w-]+)*)\s*\{[^}]*:[^}]*\}?/m,
    ),
  ],
  ['yaml', looksLikeYaml],
  ['javascript', matches(jsLike)],
];

// Returns null when nothing matches, so callers can show plain text instead of
// guessing from a half-typed line.
export function detectLanguage(code: string): CodeLanguage | null {
  const sample = code.slice(0, SAMPLE_LIMIT);
  const trimmed = sample.trim();
  if (!trimmed) return null;

  if (/^[[{]/.test(trimmed)) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // Not JSON; an object literal or block falls through to the rules.
    }
  }
  return languageRules.find(([, test]) => test(sample))?.[0] ?? null;
}
