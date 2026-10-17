import { create } from 'zustand';

export type ThemePreference = 'light' | 'dark' | 'system';

export const THEME_STORAGE_KEY = 'nook-theme';

const THEME_COLORS = { light: '#f6f6f4', dark: '#0f1110' } as const;
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Storage can be unavailable (private mode); fall back to system.
  }
  return 'system';
}

type ThemeState = {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

export const useThemeStore = create<ThemeState>((set) => ({
  preference: readPreference(),
  setPreference: (preference) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // Ignore persistence failures; the preference still applies this session.
    }
    set({ preference });
  },
}));

export function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference !== 'system') return preference;
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

function applyResolved(theme: 'light' | 'dark') {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
  // The media-qualified metas serve the OS preference before JS runs; once the
  // user picks a theme we replace them with one meta that always wins.
  document
    .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
    .forEach((meta, index) => {
      if (index === 0) {
        meta.removeAttribute('media');
        meta.content = THEME_COLORS[theme];
      } else {
        meta.remove();
      }
    });
}

/**
 * Applies the stored preference to the document and keeps it in sync with the
 * store and (only while on `system`) the OS color scheme. Returns a cleanup.
 */
export function applyTheme(): () => void {
  const media = window.matchMedia(DARK_QUERY);
  const sync = () =>
    applyResolved(resolveTheme(useThemeStore.getState().preference));
  const handleMediaChange = () => {
    if (useThemeStore.getState().preference === 'system') sync();
  };

  let listening = false;
  const updateListener = () => {
    const wantsListener = useThemeStore.getState().preference === 'system';
    if (wantsListener && !listening)
      media.addEventListener('change', handleMediaChange);
    if (!wantsListener && listening)
      media.removeEventListener('change', handleMediaChange);
    listening = wantsListener;
  };

  sync();
  updateListener();
  const unsubscribe = useThemeStore.subscribe(() => {
    sync();
    updateListener();
  });

  return () => {
    unsubscribe();
    if (listening) media.removeEventListener('change', handleMediaChange);
  };
}
