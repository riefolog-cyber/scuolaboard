// @ts-nocheck — legge rules firestore.txt dal filesystem, come gli altri test di coerenza.
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { CAMPI_IMMAGINE } from './immagini-card-servizio.ts';

const RULES_PATH = path.resolve(__dirname, '../rules firestore.txt');
const RULES = fs.readFileSync(RULES_PATH, 'utf8');

function bloccoImmagini(): string {
  var m = RULES.match(/match\s+\/immagini\/\{imgId\}\s*\{([\s\S]*?)\n\s*\}/);
  return m ? m[1] : '';
}

function campiHasOnly(testo: string): string[] {
  var m = testo.match(/hasOnly\(\[([^\]]+)\]\)/);
  if (!m) return [];
  return m[1]
    .split(',')
    .map(function (s) {
      return s.trim().replace(/^['"]|['"]$/g, '');
    })
    .filter(Boolean);
}

describe('coerenza immagini sottocollezione ↔ Firestore Rules', function () {
  it('esiste match /immagini/{imgId} dentro match /cards/{cardId}', function () {
    expect(bloccoImmagini()).toBeTruthy();
  });

  it('create e update sono regole separate (mai combine su create dove resource è null)', function () {
    var b = bloccoImmagini();
    expect(b).toMatch(/allow\s+create:/);
    expect(b).toMatch(/allow\s+update:/);
    expect(b).not.toMatch(/allow\s+create\s*,\s*update:/);
  });

  it('CAMPI_IMMAGINE coincide con hasOnly() delle rules', function () {
    var b = bloccoImmagini();
    var mCreate = b.match(/allow\s+create:[\s\S]*?hasOnly\(\[([^\]]+)\]\)/);
    var mUpdate = b.match(/allow\s+update:[\s\S]*?hasOnly\(\[([^\]]+)\]\)/);
    expect(mCreate, 'hasOnly in allow create').toBeTruthy();
    expect(mUpdate, 'hasOnly in allow update').toBeTruthy();
    var attesa = CAMPI_IMMAGINE.slice().sort();
    expect(campiHasOnly(mCreate![0]).sort()).toEqual(attesa);
    expect(campiHasOnly(mUpdate![0]).sort()).toEqual(attesa);
  });

  it('richiede prefisso data:image/ e accesso in lettura legato alla visibilità della card', function () {
    var b = bloccoImmagini();
    expect(b).toContain("^data:image/.*");
    expect(b).toContain('visibile == true');
    expect(b).toContain('allow delete: if isProf();');
  });
});
