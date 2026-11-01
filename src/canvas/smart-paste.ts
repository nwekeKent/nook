import type { BlockContent, BlockType } from '@/blocks/types';
import { normalizeHttpUrl } from '@/blocks/link/url';
import { detectLanguage } from '@/lib/detect-language';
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

function inferLanguage(code: string): CodeLanguage {
  return detectLanguage(code) ?? 'typescript';
}
