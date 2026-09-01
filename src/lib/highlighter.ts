const THEME = 'github-dark';

let highlighterPromise: Promise<
  Awaited<ReturnType<typeof import('./shiki-setup').createCoreHighlighter>>
> | null = null;

export async function highlightCode(code: string, language: string) {
  try {
    if (!highlighterPromise) {
      highlighterPromise = import('./shiki-setup').then((setup) =>
        setup.createCoreHighlighter(),
      );
    }
    const highlighter = await highlighterPromise;
    const { LANGUAGES } = await import('./shiki-setup');
    const lang = LANGUAGES.includes(language) ? language : 'text';
    return highlighter.codeToHtml(code, { lang, theme: THEME });
  } catch {
    // A rejected initialization must not poison later attempts.
    highlighterPromise = null;
    return `<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`;
  }
}

export function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
