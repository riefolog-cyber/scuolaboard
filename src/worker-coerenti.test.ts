// worker-coerenti.test.ts — verifica statica delle regole di sicurezza in worker cloudflare.txt
import { describe, it, expect } from 'vitest';
import workerRaw from '../worker cloudflare.txt?raw';

describe('Cloudflare Worker (worker cloudflare.txt)', () => {
  it('non espone Access-Control-Allow-Origin con fallback su allowedOrigin per origini non autorizzate', () => {
    expect(workerRaw).not.toContain('? origin : allowedOrigin');
    expect(workerRaw).toContain("headers['Access-Control-Allow-Origin'] = orig;");
  });

  it('rifiuta le richieste preflight OPTIONS provenienti da origini non autorizzate con 403', () => {
    expect(workerRaw).toMatch(/if\s*\(request\.method === 'OPTIONS'\)[\s\S]*?if\s*\(!isAllowedOrigin\)[\s\S]*?status:\s*403/);
  });

  it('espone allowedOrigins nel 403 solo con ?debug=1', () => {
    expect(workerRaw).toContain('if (debugOrigin) {');
    expect(workerRaw).toContain('body403.allowedOrigins = allowedOrigins;');
  });

  it('sanifica options.level (allowlist) e options.subject (rimozione controlli/angolo + limite 60) nel prompt quiz', () => {
    expect(workerRaw).toContain("const LEVEL_ALLOWLIST = ['facile', 'medio', 'difficile', 'base', 'intermedio', 'avanzato'];");
    expect(workerRaw).toContain('Livello: ${safeLevel}. Materia: ${safeSubject}.');
    expect(workerRaw).not.toContain('options.level ||');
    expect(workerRaw).not.toContain('options.subject ||');
  });

  it('mantiene verifica firma RS256 JWKS Firebase e controllo ruolo docente', () => {
    expect(workerRaw).toContain("header.alg !== 'RS256'");
    expect(workerRaw).toContain('FIREBASE_JWKS_URL');
    expect(workerRaw).toContain('checkIsProf(uid, request, env)');
  });
});
