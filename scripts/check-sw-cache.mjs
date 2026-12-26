// check-sw-cache.mjs · Verifica e bump controllato della versione cache in public/sw.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const swPath = path.resolve(__dirname, '..', 'public', 'sw.js');
const shouldBump = process.argv.includes('--bump');

let content = fs.readFileSync(swPath, 'utf8');
const match = content.match(/var CACHE = 'scuolaboard-v(\d+)';/);

if (!match) {
  console.error('[check-sw] ERRORE: dichiarazione "var CACHE = \'scuolaboard-v<N>\';" non trovata in public/sw.js');
  process.exit(1);
}

const currentVersion = Number(match[1]);
if (!Number.isInteger(currentVersion) || currentVersion < 1) {
  console.error('[check-sw] ERRORE: versione cache non valida:', match[1]);
  process.exit(1);
}

if (shouldBump) {
  const nextVersion = currentVersion + 1;
  content = content.replace(match[0], `var CACHE = 'scuolaboard-v${nextVersion}';`);
  fs.writeFileSync(swPath, content, 'utf8');
  console.log(`[check-sw] Cache SW aggiornata: scuolaboard-v${currentVersion} -> scuolaboard-v${nextVersion}`);
}

const errori = [];
if (!content.includes("var META_NAME = '__sb_cache_meta__';")) {
  errori.push('META_NAME mancante o alterato');
}
if (!content.includes('url.pathname.indexOf(META_NAME) >= 0')) {
  errori.push('controllo url.pathname su META_NAME mancante');
}
if (content.includes('url.pathname.indexOf(META_URL)')) {
  errori.push('controllo url.pathname usa ancora META_URL con prefisso ./');
}
const putCount = (content.match(/return c\.put\(/g) || []).length;
if (putCount < 3) {
  errori.push(`attesi almeno 3 return c.put(, trovati ${putCount}`);
}
const catchCount = (content.match(/\.catch\(function \(\) \{\}\);/g) || []).length;
if (catchCount < 2) {
  errori.push(`attesi almeno 2 .catch(function () {}); per c.put, trovati ${catchCount}`);
}
if (!content.includes('if (cached) return cached;') || !content.includes('Response.error()')) {
  errori.push('fallback offline Response.error() mancante');
}

if (errori.length > 0) {
  console.error('[check-sw] Verifica FALLITA:');
  for (const err of errori) console.error('  -', err);
  process.exit(1);
}

const activeVersion = shouldBump ? currentVersion + 1 : currentVersion;
console.log(`[check-sw] OK — public/sw.js valido (CACHE=scuolaboard-v${activeVersion})`);
