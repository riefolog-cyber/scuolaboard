// dead-code.mjs — audit di codice morto per ScuolaBoard (sola lettura).
//
// Uso: npm run deadcode   (o: node scripts/dead-code.mjs)
//
// Versione Node dello storico script bash: oltre ai 7 scan euristici, separa
// chiaramente i simboli usati in PRODUZIONE da quelli usati SOLO nei test, e
// aggiunge il controllo di `export type`/`interface`, token CSS `--sb-*`/`--c-*`
// e `@keyframes` inutilizzati in `src/styles.css`.
//
// Heuristica, non AST: è una lista di sospetti da leggere, non un verdetto.
//
//   USO: node scripts/dead-code.mjs [radice]     (default: radice del progetto)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const E2E = path.join(ROOT, 'e2e');
const TS = ['.ts', '.tsx'];

function walk(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, exts));
    else if (!exts || exts.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

const SRC_TS = walk(SRC, TS);
const ALL_SRC = walk(SRC, null);
const E2E_FILES = walk(E2E, ['.js', '.ts', '.tsx']);
const INDEX_HTML = path.join(ROOT, 'index.html');
const NON_TEST = SRC_TS.filter((f) => !/\.(test|spec)\./.test(f));
const TEST_FILES = [...SRC_TS.filter((f) => /\.(test|spec)\./.test(f)), ...E2E_FILES];

const cache = new Map();
const read = (p) => {
  if (!cache.has(p)) cache.set(p, fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');
  return cache.get(p);
};
const filesWith = (re, files) => files.filter((f) => re.test(read(f)));
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const isBoundary = (name) => '(^|[^.\\w$])' + name + '(?![\\w$])';

function section(titolo) {
  console.log('\n=== ' + titolo + ' ===');
}
function report(lines, vuoto) {
  console.log(lines.length ? lines.join('\n') : '  ' + vuoto);
}

// ── 1) window.* senza consumer in produzione ────────────────────────────────
section('1) Registrazioni window.* senza consumer in produzione');
{
  const simboli = new Set();
  for (const f of NON_TEST) {
    let m;
    const re = /window\.([A-Za-z_][A-Za-z0-9_]*)\s*=/g;
    while ((m = re.exec(read(f)))) simboli.add(m[1]);
  }
  const out = [];
  for (const s of simboli) {
    const def = filesWith(new RegExp('window\\.' + s + '\\s*='), NON_TEST)[0];
    if (!def) continue;
    if (filesWith(new RegExp('\\b' + s + '\\b'), NON_TEST).filter((f) => f !== def).length === 0) {
      const soloTest = filesWith(new RegExp('\\b' + s + '\\b'), TEST_FILES).length > 0;
      out.push('  window.' + s + ' (definita in ' + rel(def) + ')' + (soloTest ? '  [solo test]' : ''));
    }
  }
  report(out, 'nessuna');
}

// ── 2) SB.* senza consumer in produzione ────────────────────────────────────
section('2) Registrazioni SB.* senza consumer in produzione');
{
  const simboli = new Set();
  for (const f of NON_TEST) {
    let m;
    const re = /SB\.([A-Za-z_][A-Za-z0-9_]*)\s*=/g;
    while ((m = re.exec(read(f)))) simboli.add(m[1]);
  }
  const out = [];
  for (const s of simboli) {
    const def = filesWith(new RegExp('SB\\.' + s + '\\s*='), NON_TEST)[0];
    if (!def) continue;
    if (filesWith(new RegExp('\\b' + s + '\\b'), NON_TEST).filter((f) => f !== def).length === 0) {
      const soloTest = filesWith(new RegExp('\\b' + s + '\\b'), TEST_FILES).length > 0;
      out.push('  SB.' + s + ' (definita in ' + rel(def) + ')' + (soloTest ? '  [solo test]' : ''));
    }
  }
  report(out, 'nessuna');
}

// ── 3) Classi CSS, token --sb-*/--c-* e @keyframes inutilizzati ─────────────
section('3) Classi CSS, token e @keyframes definiti ma mai usati in produzione');
{
  const SKIP = /^(png|jpg|jpeg|gif|svg|webp|woff|woff2|ttf|eot|css|js|map|ico)$/;
  const css = read(path.join(SRC, 'styles.css'));
  const target = [...NON_TEST, INDEX_HTML];
  const targetAllCss = [...target, path.join(SRC, 'styles.css')];

  const classi = new Set();
  let m;
  const reCls = /\.([a-zA-Z_][a-zA-Z0-9_-]*)/g;
  while ((m = reCls.exec(css))) if (!SKIP.test(m[1])) classi.add(m[1]);
  const classiOut = [];
  for (const c of classi) {
    if (filesWith(new RegExp('\\b' + c + '\\b'), target).length === 0) classiOut.push('  .' + c);
  }
  report(classiOut, 'nessuna classe inutilizzata');
  console.log('  [classi totali in styles.css: ' + classi.size + ']');

  const tokens = new Set([...css.matchAll(/(--(?:sb|c)-[a-zA-Z0-9_-]+)\s*:/g)].map((x) => x[1]));
  const tokOut = [];
  for (const t of tokens) {
    const re = new RegExp('var\\(\\s*' + t + '(\\s*[,)])');
    if (filesWith(re, targetAllCss).length === 0) tokOut.push('  ' + t);
  }
  report(tokOut, 'nessun token --sb-*/--c-* inutilizzato');

  const kf = new Set([...css.matchAll(/@keyframes\s+([a-zA-Z_][a-zA-Z0-9_-]*)/g)].map((x) => x[1]));
  const kfOut = [];
  for (const k of kf) {
    const re = new RegExp('\\b' + k + '\\b');
    const usi = (css.match(new RegExp('\\b' + k + '\\b', 'g')) || []).length;
    if (usi <= 1 && filesWith(re, target).length === 0) kfOut.push('  @keyframes ' + k);
  }
  report(kfOut, 'nessun @keyframes inutilizzato');
}

// ── 4) Export (inclusi type/interface) non usati in produzione ──────────────
section('4) Export (valori, type, interface) non usati in produzione');
{
  const morti = [];
  const soloTest = [];
  for (const f of NON_TEST) {
    const src = read(f);
    const simboli = new Set();
    let m;
    let re = /export\s+(?:async\s+)?(?:function|const|var|let|class|type|interface)\s+([A-Za-z_][A-Za-z0-9_]*)/g;
    while ((m = re.exec(src))) simboli.add(m[1]);
    re = /export\s*\{([^}]+)\}/g;
    while ((m = re.exec(src))) {
      m[1]
        .split(',')
        .map((s) => s.trim().split(/\s+as\s+/).pop().replace(/^type\s+/, '').trim())
        .filter(Boolean)
        .forEach((s) => simboli.add(s));
    }
    for (const s of simboli) {
      const usatoLocale = (src.match(new RegExp('(^|[^.\\w$])' + s + '\\b', 'g')) || []).length > 1;
      const usatoProd = filesWith(new RegExp(isBoundary(s)), NON_TEST).some((o) => o !== f);
      if (usatoLocale || usatoProd) continue;
      const usatoTest = filesWith(new RegExp(isBoundary(s)), TEST_FILES).length > 0;
      const riga = '  ' + s + ' | ' + rel(f);
      if (usatoTest) soloTest.push(riga + '  [solo test]');
      else morti.push(riga);
    }
  }
  report(morti, 'nessuno completamente morto');
  if (soloTest.length) {
    console.log('  -- usati solo nei test (' + soloTest.length + '):');
    console.log(soloTest.join('\n'));
  }
}

// ── 5) Import dichiarati e mai usati ────────────────────────────────────────
section('5) Import dichiarati ma mai citati nel corpo del file');
{
  const out = [];
  const sospetti = [];
  for (const f of NON_TEST) {
    const src = read(f);
    let m;
    const re = /import\s+(?:type\s+)?\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g;
    while ((m = re.exec(src))) {
      const da = m[2];
      const corpo = src.replace(/import\s+(?:type\s+)?\{[^}]+\}\s*from\s*['"][^'"]+['"];?/g, '');
      for (const grezzo of m[1].split(',')) {
        const s = grezzo
          .trim()
          .split(/\s+as\s+/)
          .pop()
          .replace(/^type\s+/, '')
          .trim();
        if (!s) continue;
        if (!new RegExp(isBoundary(s)).test(corpo)) {
          const riga = '  ' + s + ' | ' + rel(f) + '  (da ' + da + ')';
          if (s === 'Fragment' && da === 'react') sospetti.push(riga + '   [nota: runtime automatico]');
          else out.push(riga);
        }
      }
    }
  }
  report(out, 'nessuno');
  report(sospetti, 'nessun sospetto');
}

// ── 6) File senza simboli usati in produzione (possibili orfani) ────────────
section('6) File senza simboli usati in produzione (possibili orfani / solo test)');
{
  const out = [];
  for (const f of NON_TEST) {
    if (f.endsWith('.d.ts') || path.basename(f) === 'main.tsx') continue;
    const src = read(f);
    const simboli = new Set();
    let m;
    let re = /export\s+(?:async\s+)?(?:function|const|var|let|class|type|interface)\s+([A-Za-z_][A-Za-z0-9_]*)/g;
    while ((m = re.exec(src))) simboli.add(m[1]);
    re = /export\s*\{([^}]+)\}/g;
    while ((m = re.exec(src))) {
      m[1]
        .split(',')
        .map((s) => s.trim().split(/\s+as\s+/).pop().replace(/^type\s+/, '').trim())
        .filter(Boolean)
        .forEach((s) => simboli.add(s));
    }
    const base = path.basename(f).replace(/\.tsx?$/, '');
    const perNomeProd = filesWith(new RegExp(base), NON_TEST).some((o) => o !== f);
    const perSimboloProd = [...simboli].some((s) => filesWith(new RegExp(isBoundary(s)), NON_TEST).some((o) => o !== f));
    if (!perNomeProd && !perSimboloProd) {
      const usatoTest = filesWith(new RegExp(base), TEST_FILES).length > 0;
      out.push('  ' + rel(f) + (usatoTest ? '  [solo test]' : '  [orfano]'));
    }
  }
  report(out, 'nessuno');
}

// ── 7) Funzioni mai chiamate in locale e mai citate in produzione ───────────
section('7) Function mai chiamate in locale e mai citate in produzione');
{
  const out = [];
  for (const f of NON_TEST) {
    const src = read(f);
    let m;
    const re = /^\s*(export\s+)?(?:async\s+)?function\s+([A-Za-z_][A-Za-z0-9_]*)/gm;
    while ((m = re.exec(src))) {
      const nome = m[2];
      if (nome === 'function') continue;
      const chiamate = (src.match(new RegExp('(^|[^.\\w$])' + nome + '\\s*\\(', 'g')) || []).length;
      const altrove = filesWith(new RegExp(isBoundary(nome)), NON_TEST).some((o) => o !== f);
      if (chiamate === 0 && !altrove) {
        const soloTest = filesWith(new RegExp(isBoundary(nome)), TEST_FILES).length > 0;
        out.push('  ' + nome + ' | ' + rel(f) + (m[1] ? '  (export)' : '') + (soloTest ? '  [solo test]' : ''));
      }
    }
  }
  report(out, 'nessuna');
  console.log('\n[file non-test analizzati: ' + NON_TEST.length + ']');
}

console.log('\nScan completato. Le voci elencate sono SOSPETTI da leggere, non sentenze.');
