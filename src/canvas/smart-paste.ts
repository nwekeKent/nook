import type { BlockContent, BlockType } from '@/blocks/types';
import { normalizeHttpUrl } from '@/blocks/link/url';

export type SmartPasteResult = {
  type: BlockType;
  content: BlockContent;
};

const codeSignals =
  /(^|\n)\s*(const|let|var|function|class|import|export|def|package|SELECT|INSERT|UPDATE|CREATE)\b|[{};]\s*$/m;

export function classifyPastedText(value: string): SmartPasteResult | null {
  const text = value.trim();
  if (!text) return null;

  const normalizedUrl = normalizeHttpUrl(text);
  if (normalizedUrl.url && !normalizedUrl.error && !text.includes('\n')) {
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

function inferLanguage(code: string) {
  if (/\b(def|import .* from|print\()/.test(code)) return 'python';
  if (/\b(package main|func main)\b/.test(code)) return 'go';
  if (/\b(SELECT|INSERT|UPDATE|CREATE TABLE)\b/i.test(code)) return 'sql';
  if (/^\s*[.#\w-]+\s*\{[^}]*\}/m.test(code)) return 'css';
  if (/^\s*</m.test(code)) return 'html';
  if (/^\s*[{$[]/.test(code)) return 'json';
  return 'typescript';
}
