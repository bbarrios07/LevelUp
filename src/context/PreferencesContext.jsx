import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';

const PreferencesContext = createContext(null);
const DEFAULT_PREFERENCES = Object.freeze({ theme: 'light', fontScale: 1 });
const STORAGE_PREFIX = 'levelup.preferences.v1';
const MIN_FONT_SCALE = 0.9;
const MAX_FONT_SCALE = 1.5;

function getIdentityKey(user) {
  if (!user) return 'guest';
  const identity = user.id ?? user.email ?? user.correo ?? user.nombre ?? 'account';
  return String(identity).trim().toLowerCase() || 'account';
}

function sanitizePreferences(value) {
  const theme = value?.theme === 'dark' ? 'dark' : 'light';
  const candidate = Number(value?.fontScale);
  const fontScale = Number.isFinite(candidate)
    ? Math.min(MAX_FONT_SCALE, Math.max(MIN_FONT_SCALE, Math.round(candidate * 10) / 10))
    : DEFAULT_PREFERENCES.fontScale;
  return { theme, fontScale };
}

export function PreferencesProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const identityKey = useMemo(() => getIdentityKey(user), [user]);
  const storageKey = `${STORAGE_PREFIX}:${encodeURIComponent(identityKey)}`;
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [loadedKey, setLoadedKey] = useState(null);

  // Cada cuenta tiene una clave separada. Al cambiar de usuario se cargan sus
  // preferencias sin reutilizar las de la sesión anterior.
  useEffect(() => {
    if (authLoading) return;

    let storedPreferences = DEFAULT_PREFERENCES;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) storedPreferences = sanitizePreferences(JSON.parse(stored));
    } catch {
      storedPreferences = DEFAULT_PREFERENCES;
    }

    setPreferences(storedPreferences);
    setLoadedKey(storageKey);
  }, [authLoading, storageKey]);

  useEffect(() => {
    if (authLoading || loadedKey !== storageKey) return;

    const safePreferences = sanitizePreferences(preferences);
    const root = document.documentElement;
    root.dataset.levelupTheme = safePreferences.theme;
    root.dataset.levelupFontScale = String(safePreferences.fontScale);
    root.style.setProperty('--levelup-font-scale', String(safePreferences.fontScale));

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(safePreferences));
      window.localStorage.setItem(`${STORAGE_PREFIX}:last-user`, identityKey);
    } catch {
      // La página conserva el ajuste activo durante la sesión aunque el
      // navegador bloquee el almacenamiento local.
    }
  }, [authLoading, loadedKey, storageKey, preferences]);

  const setTheme = useCallback((theme) => {
    setPreferences((current) => ({ ...current, theme: theme === 'dark' ? 'dark' : 'light' }));
  }, []);

  const setFontScale = useCallback((value) => {
    const candidate = Number(value);
    const fontScale = Number.isFinite(candidate)
      ? Math.min(MAX_FONT_SCALE, Math.max(MIN_FONT_SCALE, Math.round(candidate * 10) / 10))
      : DEFAULT_PREFERENCES.fontScale;
    setPreferences((current) => ({ ...current, fontScale }));
  }, []);

  const resetPreferences = useCallback(() => setPreferences({ ...DEFAULT_PREFERENCES }), []);

  const value = useMemo(() => ({
    preferences,
    setTheme,
    setFontScale,
    resetPreferences,
    minFontScale: MIN_FONT_SCALE,
    maxFontScale: MAX_FONT_SCALE,
  }), [preferences, setTheme, setFontScale, resetPreferences]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('usePreferences debe utilizarse dentro de PreferencesProvider.');
  return context;
}
