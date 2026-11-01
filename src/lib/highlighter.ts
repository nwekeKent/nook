import { AUTO_LANGUAGE, isCodeLanguage, type CodeLanguage } from './languages';
import { detectLanguage } from './detect-language';

const THEME = 'github-dark';

type CoreHighlighter = Awaited<
  ReturnType<typeof import('./shiki-setup').createCoreHighlighter>
>;

let setupPromise: Promise<typeof import('./shiki-setup')> | null = null;
// Set once the highlighter has loaded, so callers can highlight synchronously.
let loadedHighlighter: CoreHighlighter | null = null;

// Past this size a highlight on every keystroke would be noticeable.
export const HIGHLIGHT_LIMIT = 20_000;

// A block either fixes its language or asks for it to be detected from the code.
export function resolveLanguage(
  language: string,
  code: string,
): CodeLanguage | 'text' {
  if (language === AUTO_LANGUAGE) return detectLanguage(code) ?? 'text';
  return isCodeLanguage(language) ? language : 'text';
}

// Loads the highlighter and, for less common languages, its grammar. Resolves
// when `highlightSync` can handle the language; rejects if loading fails.
export async function prepareHighlighter(language: CodeLanguage | 'text') {
  try {
    setupPromise ??= import('./shiki-setup');
    const setup = await setupPromise;
    const highlighter = await setup.createCoreHighlighter();
    if (language !== 'text')
      await setup.loadCodeLanguage(highlighter, language);
    loadedHighlighter = highlighter;
  } catch (error) {
    // A rejected initialization must not poison later attempts.
    setupPromise = null;
    throw error;
  }
}

// Returns null until `prepareHighlighter` has finished for this language, so
// callers fall back to escaped plain text in the meantime.
export function highlightSync(
  code: string,
  language: CodeLanguage | 'text',
): string | null {
  if (!loadedHighlighter || code.length > HIGHLIGHT_LIMIT) return null;
  if (
    language !== 'text' &&
    !loadedHighlighter.getLoadedLanguages().includes(language)
  ) {
    return null;
  }
  return loadedHighlighter.codeToHtml(code, { lang: language, theme: THEME });
}

export function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
