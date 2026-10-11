export type NormalizedHttpUrl =
  | { url: string; error: null }
  | { url: null; error: string };

export function normalizeHttpUrl(value: string): NormalizedHttpUrl {
  const trimmed = value.trim();
  if (!trimmed) return { url: '', error: null };

  const candidate = /^[a-z][a-z\d+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    // Chromium percent-encodes spaces in hosts instead of rejecting them, so
    // "Remember to call back" would otherwise parse as a URL.
    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      !parsed.hostname ||
      /[\s%]/.test(parsed.hostname)
    ) {
      return { url: null, error: 'Enter a valid HTTP or HTTPS URL.' };
    }
    return { url: parsed.href, error: null };
  } catch {
    return { url: null, error: 'Enter a valid HTTP or HTTPS URL.' };
  }
}
