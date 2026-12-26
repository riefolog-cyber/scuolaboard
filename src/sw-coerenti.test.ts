// sw-coerenti.test.ts — verifica statica delle correzioni di affidabilità su public/sw.js
import { describe, it, expect } from 'vitest';
import swRaw from '../public/sw.js?raw';

describe('Service Worker (public/sw.js)', () => {
  it('esclude il file meta controllando url.pathname senza il prefisso ./', () => {
    expect(swRaw).toContain("var META_NAME = '__sb_cache_meta__';");
    expect(swRaw).toContain('url.pathname.indexOf(META_NAME) >= 0');
    expect(swRaw).not.toContain('url.pathname.indexOf(META_URL)');
  });

  it('protegge le scritture in cache (c.put) con .catch() contro quota piena', () => {
    const putMatches = swRaw.match(/return c\.put\(/g) || [];
    expect(putMatches.length).toBe(3); // meta install + navigate + asset
    const catchMatches = swRaw.match(/\.catch\(function \(\) \{\}\);/g) || [];
    expect(catchMatches.length).toBeGreaterThanOrEqual(2);
  });

  it('non restituisce undefined da respondWith quando un asset manca in cache e la rete è giù', () => {
    expect(swRaw).toContain('if (cached) return cached;');
    expect(swRaw).toContain('Response.error()');
  });

  it('dichiara una versione cache valida scuolaboard-v<N> con N >= 5', () => {
    const match = swRaw.match(/var CACHE = 'scuolaboard-v(\d+)';/);
    expect(match).toBeTruthy();
    expect(Number(match?.[1])).toBeGreaterThanOrEqual(5);
  });
});
