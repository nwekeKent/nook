// The single list of code languages. Kept free of Shiki imports so editors
// can read it without pulling the highlighter into the main bundle;
// `shiki-setup.ts` is typed against it so the two can't drift apart.
export const CODE_LANGUAGES = [
  'typescript',
  'javascript',
  'python',
  'go',
  'sql',
  'css',
  'html',
  'bash',
  'json',
  'rust',
  'java',
  'c',
  'cpp',
  'ruby',
  'php',
  'yaml',
  'markdown',
  'tsx',
  'jsx',
] as const;

// Stored as a block's language to detect it from the code instead of fixing it.
export const AUTO_LANGUAGE = 'auto';

export type CodeLanguage = (typeof CODE_LANGUAGES)[number];

export function isCodeLanguage(value: string): value is CodeLanguage {
  return (CODE_LANGUAGES as readonly string[]).includes(value);
}
