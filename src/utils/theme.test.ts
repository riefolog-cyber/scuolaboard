// utils/theme.test.ts — logica pura del tema chiaro/scuro (utils/theme.ts).
// Copre: risoluzione preferenza (salvata → sistema → default), applicazione
// data-theme su html/body + colorScheme, e toggle. Nessuna dipendenza da
// jsdom: getInitialTheme accetta storage/matchMedia come parametri.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  THEME_KEY,
  ACCENT_KEY,
  DEFAULT_ACCENT,
  getInitialTheme,
  applyTheme,
  nextTheme,
  getInitialAccent,
  applyAccent,
  type Theme,
} from './theme.ts';

function fakeStorage(initial: Record<string, string>): Pick<Storage, 'getItem'> {
  return { getItem: (k: string) => (k in initial ? initial[k] : null) };
}

function fakeMatchMedia(matches: boolean) {
  return () => ({ matches: matches });
}

describe('getInitialTheme', () => {
  it('usa la preferenza salvata in localStorage', () => {
    expect(getInitialTheme({ localStorage: fakeStorage({ [THEME_KEY]: 'light' }) })).toBe('light');
    expect(getInitialTheme({ localStorage: fakeStorage({ [THEME_KEY]: 'dark' }) })).toBe('dark');
  });

  it('ignora valori non validi in localStorage e ripiega sul sistema', () => {
    expect(
      getInitialTheme({ localStorage: fakeStorage({ [THEME_KEY]: 'blue' }), matchMedia: fakeMatchMedia(true) })
    ).toBe('light');
  });

  it('senza preferenza salvata usa prefers-color-scheme', () => {
    expect(getInitialTheme({ localStorage: fakeStorage({}), matchMedia: fakeMatchMedia(true) })).toBe('light');
    expect(getInitialTheme({ localStorage: fakeStorage({}), matchMedia: fakeMatchMedia(false) })).toBe('dark');
  });

  it('default scuro senza storage né matchMedia', () => {
    // jsdom 31+ implementa window.matchMedia nativamente: azzeriamo temporaneamente
    // i globali per esercitare il vero fallback default scuro.
    vi.stubGlobal('localStorage', undefined);
    vi.stubGlobal('matchMedia', undefined);
    try {
      expect(getInitialTheme()).toBe('dark');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('non crasha se localStorage/matcMedia lanciano (privacy mode)', () => {
    const throwing = {
      getItem: () => {
        throw new Error('denied');
      },
    };
    expect(getInitialTheme({ localStorage: throwing, matchMedia: fakeMatchMedia(true) })).toBe('light');
  });
});

describe('applyTheme', () => {
  beforeEach(() => {
    // jsdom: <html> e <body> esistono sempre
    document.documentElement.removeAttribute('data-theme');
    document.body.removeAttribute('data-theme');
  });
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.body.removeAttribute('data-theme');
  });

  it('applica data-theme su html e body + colorScheme', () => {
    applyTheme('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.body.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    applyTheme('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.body.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
  });
});

describe('nextTheme', () => {
  it('alterna dark ↔ light', () => {
    expect(nextTheme('dark' as Theme)).toBe('light');
    expect(nextTheme('light' as Theme)).toBe('dark');
  });
});

describe('getInitialAccent', () => {
  it('restituisce atelier di default senza valori salvati', () => {
    expect(getInitialAccent({ localStorage: fakeStorage({}) })).toBe(DEFAULT_ACCENT);
  });

  it('usa il valore salvato in sb_accento_v4 se valido', () => {
    expect(getInitialAccent({ localStorage: fakeStorage({ [ACCENT_KEY]: 'smeraldo' }) })).toBe('smeraldo');
    expect(getInitialAccent({ localStorage: fakeStorage({ [ACCENT_KEY]: 'rubino' }) })).toBe('rubino');
  });

  it('migra il vecchio bauhaus salvato in sb_accento_v3 ad atelier', () => {
    expect(getInitialAccent({ localStorage: fakeStorage({ sb_accento_v3: 'bauhaus' }) })).toBe('atelier');
    expect(getInitialAccent({ localStorage: fakeStorage({ sb_accento_v3: 'indaco' }) })).toBe('indaco');
  });

  it('ignora valori sconosciuti e ripiega su atelier', () => {
    expect(getInitialAccent({ localStorage: fakeStorage({ [ACCENT_KEY]: 'neon-che-non-esiste' }) })).toBe('atelier');
  });

  it('non crasha se localStorage lancia (privacy mode)', () => {
    const throwing = {
      getItem: () => {
        throw new Error('denied');
      },
    };
    expect(getInitialAccent({ localStorage: throwing })).toBe('atelier');
  });
});

describe('applyAccent', () => {
  afterEach(() => {
    applyAccent(DEFAULT_ACCENT);
  });

  it('imposta le custom property dell’accento e le rimuove per default/sconosciuto', () => {
    const s = document.documentElement.style;
    applyAccent('terracotta');
    expect(s.getPropertyValue('--sb-accent-solid')).toBe('#c2410c');
    expect(s.getPropertyValue('--sb-primary-solid')).toBe('#c2410c');
    expect(s.getPropertyValue('--c-primary-rgb')).toBe('251, 146, 60');
    applyAccent('inesistente');
    expect(s.getPropertyValue('--sb-accent-solid')).toBe('');
    expect(s.getPropertyValue('--sb-primary-solid')).toBe('');
    expect(s.getPropertyValue('--c-primary-rgb')).toBe('');
  });
});
