import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { applyTheme, resolveTheme, useThemeStore } from './theme-store';

type Listener = () => void;

function mockMatchMedia(initialDark: boolean) {
  let dark = initialDark;
  const listeners = new Set<Listener>();
  window.matchMedia = vi.fn().mockImplementation(() => ({
    get matches() {
      return dark;
    },
    addEventListener: (_: string, listener: Listener) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) =>
      listeners.delete(listener),
  }));
  return {
    listeners,
    setDark(value: boolean) {
      dark = value;
      listeners.forEach((listener) => listener());
    },
  };
}

describe('theme store', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
    document.head.innerHTML =
      '<meta name="theme-color" content="#f6f6f4" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0f1110" media="(prefers-color-scheme: dark)">';
    useThemeStore.setState({ preference: 'system' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves system preference from matchMedia', () => {
    mockMatchMedia(true);
    expect(resolveTheme('system')).toBe('dark');
    expect(resolveTheme('light')).toBe('light');
  });

  it('persists the preference and toggles the dark class', () => {
    mockMatchMedia(false);
    const cleanup = applyTheme();
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    useThemeStore.getState().setPreference('dark');

    expect(localStorage.getItem('nook-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe('dark');
    const metas = document.querySelectorAll('meta[name="theme-color"]');
    expect(metas).toHaveLength(1);
    expect((metas[0] as HTMLMetaElement).content).toBe('#0f1110');
    cleanup();
  });

  it('follows OS changes only while on system', () => {
    const media = mockMatchMedia(false);
    const cleanup = applyTheme();
    expect(media.listeners.size).toBe(1);

    media.setDark(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    useThemeStore.getState().setPreference('light');
    expect(media.listeners.size).toBe(0);
    media.setDark(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    cleanup();
  });
});
