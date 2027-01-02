// useTheme.ts — tema chiaro/scuro con persistenza localStorage e sync live di sistema.
// La logica pura (risoluzione preferenza + applicazione) vive in
// utils/theme.ts, condivisa con app-bootstrap.ts (pre-paint, anti-flash).
import { useState, useEffect, useCallback } from 'react';
import {
  THEME_KEY,
  THEME_LIGHT,
  THEME_DARK,
  getInitialTheme,
  applyTheme,
  nextTheme,
  type Theme,
} from '../utils/theme.ts';

function hasManualTheme(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    var saved = localStorage.getItem(THEME_KEY);
    return saved === THEME_LIGHT || saved === THEME_DARK;
  } catch (e) {
    return false;
  }
}

function saveTheme(t: Theme): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(THEME_KEY, t);
  } catch (e) {}
}

export function useTheme() {
  var [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(
    function () {
      applyTheme(theme);
    },
    [theme]
  );

  // Segue il cambio di tema del sistema operativo SOLO se l'utente non ha
  // impostato una preferenza manuale con il toggle.
  useEffect(function () {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    var mq = window.matchMedia('(prefers-color-scheme: light)');
    function onChange(e: MediaQueryListEvent) {
      if (hasManualTheme()) return;
      setTheme(e.matches ? THEME_LIGHT : THEME_DARK);
    }
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return function () {
        mq.removeEventListener('change', onChange);
      };
    }
    return undefined;
  }, []);

  var setManualTheme = useCallback(function (value: Theme | ((_prev: Theme) => Theme)) {
    setTheme(function (prev: Theme) {
      var next = typeof value === 'function' ? value(prev) : value;
      saveTheme(next);
      return next;
    });
  }, []);

  var toggleTheme = useCallback(function () {
    setTheme(function (prev: Theme) {
      var next = nextTheme(prev);
      saveTheme(next);
      return next;
    });
  }, []);

  var isLight = theme === THEME_LIGHT;

  return { theme: theme, isLight: isLight, toggleTheme: toggleTheme, setTheme: setManualTheme };
}

export default useTheme;
