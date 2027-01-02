// utils/theme.ts · ScuolaBoard · logica pura del tema chiaro/scuro e degli accenti.
// Condivisa da useTheme.ts (toggle + persistenza), AppLayout.tsx (accenti) e
// app-bootstrap.ts (applicazione pre-paint per evitare flash). Funzioni pure e
// testabili: ricevono storage/matchMedia come parametri opzionali.
export const THEME_KEY = 'sb_theme';
export const THEME_LIGHT = 'light';
export const THEME_DARK = 'dark';
export const ACCENT_KEY = 'sb_accento_v4';
export const DEFAULT_ACCENT = 'atelier';

export type Theme = 'light' | 'dark';

export interface ThemeAccentPalette {
  rgb: string;
  solid: string;
  grad: string;
}

// Tavolozza «Atelier Editoriale»: ogni accento ha un colore solido AA (≥4.5:1 con #fff).
export const ACCENTI_TEMA: Record<string, ThemeAccentPalette> = {
  atelier: { rgb: '96, 165, 250', solid: '#2563eb', grad: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)' },
  indaco: { rgb: '129, 140, 248', solid: '#4f46e5', grad: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' },
  smeraldo: { rgb: '45, 212, 191', solid: '#0f766e', grad: 'linear-gradient(135deg, #0f766e 0%, #059669 100%)' },
  terracotta: { rgb: '251, 146, 60', solid: '#c2410c', grad: 'linear-gradient(135deg, #c2410c 0%, #d97706 100%)' },
  ametista: { rgb: '167, 139, 250', solid: '#6d28d9', grad: 'linear-gradient(135deg, #6d28d9 0%, #4f46e5 100%)' },
  rubino: { rgb: '251, 113, 133', solid: '#be123c', grad: 'linear-gradient(135deg, #be123c 0%, #e11d48 100%)' },
};

export interface ThemeEnv {
  localStorage?: Pick<Storage, 'getItem'>;
  matchMedia?: (_query: string) => { matches: boolean };
}

// Preferenza salvata → preferenza di sistema → default scuro.
export function getInitialTheme(env?: ThemeEnv): Theme {
  try {
    var storage =
      env && env.localStorage ? env.localStorage : typeof localStorage !== 'undefined' ? localStorage : null;
    var saved = storage ? storage.getItem(THEME_KEY) : null;
    if (saved === THEME_LIGHT || saved === THEME_DARK) return saved;
  } catch (e) {}
  try {
    var mq =
      env && env.matchMedia
        ? env.matchMedia('(prefers-color-scheme: light)')
        : typeof window !== 'undefined' && window.matchMedia
          ? window.matchMedia('(prefers-color-scheme: light)')
          : null;
    if (mq && mq.matches) return THEME_LIGHT;
  } catch (e) {}
  return THEME_DARK;
}

// Legge l'accento salvato (v4), con migrazione morbida da sb_accento_v3.
export function getInitialAccent(env?: ThemeEnv): string {
  try {
    var storage =
      env && env.localStorage ? env.localStorage : typeof localStorage !== 'undefined' ? localStorage : null;
    if (!storage) return DEFAULT_ACCENT;
    var saved = storage.getItem(ACCENT_KEY);
    if (saved && saved in ACCENTI_TEMA) return saved;
    var legacy = storage.getItem('sb_accento_v3');
    if (legacy === 'bauhaus') return DEFAULT_ACCENT;
    if (legacy && legacy in ACCENTI_TEMA) return legacy;
  } catch (e) {}
  return DEFAULT_ACCENT;
}

// Applica data-theme su <html> e <body> + colorScheme nativo del browser.
// Ogni accesso al DOM è protetto: un errore non deve mai bloccare l'avvio.
export function applyTheme(theme: Theme): void {
  try {
    var root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    try {
      if (document.body) document.body.setAttribute('data-theme', theme);
    } catch (e) {}
  } catch (e) {}
}

// Applica le custom property dell'accento scelto (rimuove gli override per il default).
export function applyAccent(accento: string): void {
  try {
    if (typeof document === 'undefined') return;
    var root = document.documentElement;
    if (accento && accento !== DEFAULT_ACCENT && ACCENTI_TEMA[accento]) {
      var pal = ACCENTI_TEMA[accento];
      root.style.setProperty('--c-primary-rgb', pal.rgb);
      root.style.setProperty('--sb-accent-solid', pal.solid);
      root.style.setProperty('--sb-accent-grad', pal.grad);
      root.style.setProperty('--sb-primary-solid', pal.solid);
    } else {
      root.style.removeProperty('--c-primary-rgb');
      root.style.removeProperty('--sb-accent-solid');
      root.style.removeProperty('--sb-accent-grad');
      root.style.removeProperty('--sb-primary-solid');
    }
  } catch (e) {}
}

export function nextTheme(theme: Theme): Theme {
  return theme === THEME_DARK ? THEME_LIGHT : THEME_DARK;
}
