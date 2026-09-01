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
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) {
      return { url: null, error: 'Enter a valid HTTP or HTTPS URL.' };
    }
    return { url: parsed.href, error: null };
  } catch {
    return { url: null, error: 'Enter a valid HTTP or HTTPS URL.' };
  }
}
