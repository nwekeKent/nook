import {
  createHighlighterCore,
  type HighlighterCore,
  type LanguageRegistration,
} from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import githubDark from 'shiki/themes/github-dark.mjs';
import bash from 'shiki/langs/bash.mjs';
import css from 'shiki/langs/css.mjs';
import go from 'shiki/langs/go.mjs';
import html from 'shiki/langs/html.mjs';
import javascript from 'shiki/langs/javascript.mjs';
import json from 'shiki/langs/json.mjs';
import python from 'shiki/langs/python.mjs';
import sql from 'shiki/langs/sql.mjs';
import typescript from 'shiki/langs/typescript.mjs';

import type { CodeLanguage } from './languages';

// The common languages ship with the highlighter; the rest load on first use
// so they stay out of the highlighter chunk until a block needs them.
const EAGER_LANGUAGES = {
  bash,
  css,
  go,
  html,
  javascript,
  json,
  python,
  sql,
  typescript,
};

type LanguageModule = { default: LanguageRegistration[] };

const LAZY_LANGUAGES: Record<
  Exclude<CodeLanguage, keyof typeof EAGER_LANGUAGES>,
  () => Promise<LanguageModule>
> = {
  c: () => import('shiki/langs/c.mjs'),
  cpp: () => import('shiki/langs/cpp.mjs'),
  java: () => import('shiki/langs/java.mjs'),
  jsx: () => import('shiki/langs/jsx.mjs'),
  markdown: () => import('shiki/langs/markdown.mjs'),
  php: () => import('shiki/langs/php.mjs'),
  ruby: () => import('shiki/langs/ruby.mjs'),
  rust: () => import('shiki/langs/rust.mjs'),
  tsx: () => import('shiki/langs/tsx.mjs'),
  yaml: () => import('shiki/langs/yaml.mjs'),
};

let highlighterPromise: Promise<HighlighterCore> | null = null;

export function createCoreHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [githubDark],
      langs: Object.values(EAGER_LANGUAGES),
      engine: createJavaScriptRegexEngine(),
    }).catch((error) => {
      highlighterPromise = null;
      throw error;
    });
  }
  return highlighterPromise;
}

export async function loadCodeLanguage(
  highlighter: HighlighterCore,
  language: CodeLanguage,
) {
  if (language in EAGER_LANGUAGES) return;
  if (highlighter.getLoadedLanguages().includes(language)) return;
  const load = LAZY_LANGUAGES[language as keyof typeof LAZY_LANGUAGES];
  await highlighter.loadLanguage((await load()).default);
}
