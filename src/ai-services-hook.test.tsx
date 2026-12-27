// @ts-nocheck — test del hook useAI (src/ai-services.ts): i flussi UI che
// usano le chiamate AI (runAI, runCardAI, runCardQ, aiGenerateQuiz,
// aiRigenDomanda, aiConfirmaQuiz, riassuntiCommentiRun, aiAnalisiSondaggio).
// Il modulo cattura window.SB.* ALL'IMPORT → setup in beforeAll con import
// dinamico. Il throttle AI_THROTTLE_MS (5s) è a livello di modulo: Date.now
// viene mockato con valori strettamente crescenti (ogni lettura +10s) così
// le chiamate successive dello stesso test non vengono bloccate.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { render, waitFor, act } from '@testing-library/react';
import React from 'react';

const USER = { role: 'prof' };
let apiRef: any = null;
let useAI: any = null;
let fakeNow = 1000000;
let dbUpdateMock: any;
let dbSetMock: any;

function AIProbe({ u }: any) {
  const ai = useAI(u);
  apiRef = ai;
  return null;
}

function makeSb() {
  // I mock di db vengono creati UNA volta: collection()/doc() restituiscono
  // oggetti nuovi a ogni chiamata, quindi i vi.fn() vanno condivisi per poter
  // fare asserzioni dal test.
  dbUpdateMock = vi.fn().mockResolvedValue({});
  dbSetMock = vi.fn().mockResolvedValue({});
  window.SB = {
    db: {
      collection: (name: string) => ({
        get: () => Promise.resolve({ forEach: () => {} }),
        doc: (id: string) => ({
          update: dbUpdateMock,
          set: dbSetMock,
        }),
      }),
    },
    escapeForPrompt: (s: any) => String(s ?? ''),
    showToast: vi.fn(),
    user: { role: 'prof' },
    auth: { currentUser: { getIdToken: vi.fn().mockResolvedValue('fake-token') } },
    LS: {
      aiCache: { get: () => null, set: vi.fn(), rm: vi.fn() },
      aiCacheAt: { get: () => null, set: vi.fn(), rm: vi.fn() },
    },
  };
  window.db = window.SB.db;
}

function mockJson(data: any) {
  window.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    clone: () => ({ json: async () => ({}) }),
    json: async () => ({ success: true, data: { content: JSON.stringify(data) } }),
  });
}

function mockText(text: string) {
  window.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    clone: () => ({ json: async () => ({}) }),
    json: async () => ({ success: true, data: { content: text } }),
  });
}

function mockErr(status: number, body: any) {
  window.fetch = vi.fn().mockResolvedValue({
    ok: false,
    status,
    clone: () => ({ json: async () => body }),
    json: async () => body,
  });
}

function mkCard(id: string, over: any = {}) {
  return Object.assign({ id, titolo: 'T', testo: 'x', commenti: [], classi: ['1A'], tipo: 'nota', likes: 0 }, over);
}

beforeAll(async () => {
  makeSb();
  const mod: any = await import('./ai-services.ts');
  useAI = mod.useAI;
});

beforeEach(() => {
  fakeNow += 60000;
  // Ogni lettura di Date.now() avanza di 10s: il throttle (5s) non blocca
  // mai le chiamate successive dello stesso test.
  vi.spyOn(Date, 'now').mockImplementation(() => {
    fakeNow += 10000;
    return fakeNow;
  });
  // fetch fresco per ogni test: senza, i mock dei test precedenti accumulano
  // chiamate e mockResolvedValueOnce vengono consumati da altri test.
  window.fetch = vi.fn();
  dbUpdateMock.mockClear();
  dbSetMock.mockClear();
  render(React.createElement(AIProbe, { u: USER }));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useAI — flussi di analisi', () => {
  it('runAI (tutte le card) → aiResult con riepilogo', async () => {
    mockJson({ riepilogo: 'Riepilogo OK', dibattito: 'Dibattito', punti_chiave: ['p1'] });
    await act(async () => {
      apiRef.runAI([mkCard('c1'), mkCard('c2')]);
    });
    await waitFor(() => expect(apiRef.aiResult && apiRef.aiResult.riepilogo).toBe('Riepilogo OK'));
    expect(apiRef.aiRunning).toBe(false);
  });

  it('runAI: nessuna card → errore e toast', async () => {
    act(() => {
      apiRef.runAI([]);
    });
    await waitFor(() => expect(apiRef.aiErr).toContain('Nessuna card trovata'));
    expect(window.SB.showToast).toHaveBeenCalledWith('Nessuna card trovata per l\'analisi.', 'warn');
  });

  it('runAI: errore server → messaggio amichevole (503)', async () => {
    mockErr(503, { error: 'Servizio momentaneamente non disponibile' });
    await act(async () => {
      apiRef.runAI([mkCard('c1')]);
    });
    await waitFor(() => expect(apiRef.aiErr).toContain('non disponibile'));
  });

  it('runAI: suddivisa per classe → un risultato per classe', async () => {
    act(() => {
      apiRef.setAiTarget('suddivisa');
    });
    await waitFor(() => expect(apiRef.aiTarget).toBe('suddivisa'));
    window.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        clone: () => ({ json: async () => ({}) }),
        json: async () => ({ success: true, data: { content: JSON.stringify({ riepilogo: '1A' }) } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        clone: () => ({ json: async () => ({}) }),
        json: async () => ({ success: true, data: { content: JSON.stringify({ riepilogo: '1B' }) } }),
      });
    await act(async () => {
      apiRef.runAI([mkCard('c1', { classi: ['1A'] }), mkCard('c2', { classi: ['1B'] })]);
    });
    await waitFor(() => expect(apiRef.aiResult && apiRef.aiResult['1A']).toBeTruthy());
    expect(apiRef.aiResult['1B'].riepilogo).toBe('1B');
  });

  it('runAI: suddivisa con sole card per TUTTE → una sezione per classe dell\'istituto', async () => {
    act(() => {
      apiRef.setAiTarget('suddivisa');
    });
    await waitFor(() => expect(apiRef.aiTarget).toBe('suddivisa'));
    mockJson({ riepilogo: 'ok' });
    // L'universo non può venire dalle sole card: nessuna nomina le classi.
    await act(async () => {
      apiRef.runAI([mkCard('c1', { classi: ['TUTTE'] })], ['1A', '1B']);
    });
    await waitFor(() => expect(apiRef.aiResult && apiRef.aiResult['1A']).toBeTruthy());
    expect(Object.keys(apiRef.aiResult).sort()).toEqual(['1A', '1B']);
    expect(apiRef.aiResult['1B'].riepilogo).toBe('ok');
  });

  // Una classe fallita non si porta via le altre: l'analisi costa una chiamata
  // AI (e 5s di throttle) per classe, e prima un 429 alla terza classe buttava
  // le prime due. Il pannello mostra le sezioni riuscite accanto all'errore,
  // che dichiara esplicitamente l'analisi parziale.
  it('runAI: suddivisa interrotta a metà → le classi già analizzate restano', async () => {
    act(() => {
      apiRef.setAiTarget('suddivisa');
    });
    await waitFor(() => expect(apiRef.aiTarget).toBe('suddivisa'));
    window.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        clone: () => ({ json: async () => ({}) }),
        json: async () => ({ success: true, data: { content: JSON.stringify({ riepilogo: '1A' }) } }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        clone: () => ({ json: async () => ({ error: 'Servizio momentaneamente non disponibile' }) }),
        json: async () => ({ error: 'Servizio momentaneamente non disponibile' }),
      });
    await act(async () => {
      apiRef.runAI([mkCard('c1', { classi: ['1A'] }), mkCard('c2', { classi: ['1B'] })], ['1A', '1B']);
    });
    await waitFor(() => expect(apiRef.aiErr).toContain('non disponibile'));
    expect(apiRef.aiErr).toContain('parziale');
    expect(apiRef.aiResult['1A'].riepilogo).toBe('1A');
    expect(apiRef.aiResult['1B']).toBeUndefined();
    expect(apiRef.aiRunning).toBe(false);
  });
});

describe('useAI — card AI e domande libere', () => {
  it('runCardAI: successo → salva su db e chiama refreshCallback', async () => {
    mockJson({ sintesi: 'S', dinamica: 'D', spunto: 'P', domande_stimolo: ['q1'] });
    const refresh = vi.fn();
    const card = mkCard('c1', { commenti: [{ id: 'cm1', autore: 'Luca', testo: 'ciao' }] });
    await act(async () => {
      apiRef.runCardAI(card, [card], refresh);
    });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(dbUpdateMock).toHaveBeenCalled();
    expect(dbSetMock).toHaveBeenCalled(); // _aiSave su ai_results
  });

  it('runCardAI: errore → cardAiErr impostato', async () => {
    mockErr(500, { error: 'boom' });
    const card = mkCard('c1');
    await act(async () => {
      apiRef.runCardAI(card, [card], null);
    });
    await waitFor(() => expect(apiRef.cardAiErr).toBeTruthy());
    expect(apiRef.cardAiErr).toContain('boom');
  });

  it('runCardQ: aggiunge la domanda alla lista dell aiMap', async () => {
    mockText('risposta chiara');
    act(() => {
      apiRef.setCardQ('Che cos\'è X?');
    });
    // setCardQ non aggiorna apiRef in modo sincrono: serve un re-render
    await waitFor(() => expect(apiRef.cardQ).toBe('Che cos\'è X?'));
    const showCard = mkCard('c1');
    await act(async () => {
      apiRef.runCardQ(showCard);
    });
    await waitFor(() => expect(apiRef.aiMap['c1'] && apiRef.aiMap['c1'].domande).toHaveLength(1));
    expect(apiRef.aiMap['c1'].domande[0].q).toBe('Che cos\'è X?');
    expect(apiRef.aiMap['c1'].domande[0].risposta).toBe('risposta chiara');
  });
});

describe('useAI — quiz generato', () => {
  it('aiGenerateQuiz: anteprima con le domande', async () => {
    mockJson({ domande: [{ testo: 'q1' }, { testo: 'q2' }] });
    act(() => {
      apiRef.setAqg((p: any) => ({ ...p, testo: 'testo lezione', numDom: 2, tipo: 'multipla' }));
    });
    await waitFor(() => expect(apiRef.aqg.testo).toBe('testo lezione'));
    await act(async () => {
      apiRef.aiGenerateQuiz();
    });
    await waitFor(() => expect(apiRef.aqg.anteprima).toHaveLength(2));
    expect(apiRef.aqg.anteprima[0].testo).toBe('q1');
  });

  it('aiGenerateQuiz: risposta senza domande → errore', async () => {
    mockJson({ domande: [] });
    act(() => {
      apiRef.setAqg((p: any) => ({ ...p, testo: 'testo', numDom: 2, tipo: 'multipla' }));
    });
    await waitFor(() => expect(apiRef.aqg.testo).toBe('testo'));
    await act(async () => {
      apiRef.aiGenerateQuiz();
    });
    await waitFor(() => expect(apiRef.aqg.err).toContain('non ha generato'));
  });

  it('aiRigenDomanda: sostituisce la domanda e resetta regenIdx', async () => {
    mockJson({ domande: [{ testo: 'nuova' }] });
    act(() => {
      apiRef.setAqg((p: any) => ({ ...p, testo: 'testo', tipo: 'multipla', anteprima: [{ testo: 'vecchia' }] }));
    });
    await waitFor(() => expect(apiRef.aqg.anteprima).toHaveLength(1));
    await act(async () => {
      apiRef.aiRigenDomanda(0);
    });
    await waitFor(() => expect(apiRef.aqg.anteprima[0].testo).toBe('nuova'));
    expect(apiRef.aqg.regenIdx).toBeNull();
  });

  it('aiConfirmaQuiz: importa le domande nel form e resetta lo stato', async () => {
    act(() => {
      apiRef.setAqg((p: any) => ({ ...p, anteprima: [{ testo: 'q1' }] }));
    });
    await waitFor(() => expect(apiRef.aqg.anteprima).toHaveLength(1));
    const setForm = vi.fn();
    act(() => {
      apiRef.aiConfirmaQuiz(setForm);
    });
    const updater = setForm.mock.calls[0][0];
    const next = updater({ quizDomande: [] });
    expect(next.tipo).toBe('quiz');
    expect(next.quizDomande).toHaveLength(1);
    expect(apiRef.showAiQuizGen).toBe(false);
    await waitFor(() => expect(apiRef.aqg.anteprima).toBeNull());
  });

  // Obbligo di trasparenza (AGENTS.md regola 3): ogni contenuto generato dall'IA
  // deve essere contrassegnato, e la PrivacyModal lo promette agli studenti. Prima di
  // questo flag i quiz generati con l'IA erano indistinguibili da quelli scritti a
  // mano, e il badge esisteva solo dove era stato incollato (AIPanel). Il test congela
  // il punto in cui il marchio viene messo: se qualcuno lo sposta nella UI, si rompe.
  it('aiConfirmaQuiz: le domande importate vengono marcate come generate dall IA', async () => {
    act(() => {
      apiRef.setAqg((p: any) => ({ ...p, anteprima: [{ testo: 'q1' }, { testo: 'q2' }] }));
    });
    await waitFor(() => expect(apiRef.aqg.anteprima).toHaveLength(2));
    const setForm = vi.fn();
    act(() => {
      apiRef.aiConfirmaQuiz(setForm);
    });
    const next = setForm.mock.calls[0][0]({ quizDomande: [] });
    expect(next.quizDomande.map((d: any) => d.ai)).toEqual([true, true]);
    // Le domande scritte a mano che erano già nel quiz restano SENZA marchio:
    // dichiarare IA il contenuto del docente sarebbe falso.
    const conManuali = setForm.mock.calls[0][0]({ quizDomande: [{ testo: 'mia', ai: undefined }] });
    expect(conManuali.quizDomande[0].ai).toBeUndefined();
    expect(conManuali.quizDomande[1].ai).toBe(true);
  });

  // Il docente importa il quiz e la modale si chiude: se il numero di domande
  // scartate si scopre solo dopo, non lo scopre più nessuno. Prima il conteggio
  // veniva letto da `aqg.scartate` dentro `aiConfirmaQuiz` (cioè dal render
  // precedente, sempre vuoto) e finiva in `aqg.avviso`, un campo che nessun
  // componente mostrava: il messaggio non è mai comparso.
  it('aiGenerateQuiz: gli scarti sono noti SUBITO, prima della conferma', async () => {
    mockJson({
      domande: [
        { testo: 'buona', opzioni: ['a', 'b'], corretta: '0' },
        { testo: 'rotta', opzioni: ['a'] },
      ],
    });
    act(() => {
      apiRef.setAqg((p: any) => ({ ...p, testo: 'testo', numDom: 2, tipo: 'multipla' }));
    });
    await waitFor(() => expect(apiRef.aqg.testo).toBe('testo'));
    await act(async () => {
      apiRef.aiGenerateQuiz();
    });
    await waitFor(() => expect(apiRef.aqg.anteprima).toHaveLength(2));
    // L'anteprima mostra TUTTO quello che l'IA ha scritto (anche ciò che non si
    // potrà importare): scartare qui significherebbe decidere al posto del docente.
    expect(apiRef.aqg.anteprima.map((d: any) => d.testo)).toEqual(['buona', 'rotta']);
    await waitFor(() => expect(apiRef.aqg.scartate).toHaveLength(1));
    expect(apiRef.aqg.scartate[0].motivo).toContain('una sola opzione');
  });

  it('aiConfirmaQuiz: importa solo le domande utilizzabili e azzera gli scarti', async () => {
    act(() => {
      apiRef.setAqg((p: any) => ({
        ...p,
        anteprima: [
          { testo: 'buona', opzioni: ['a', 'b'], corretta: '0' },
          { testo: 'rotta', opzioni: ['a'] },
        ],
        scartate: [{ indice: 2, motivo: 'ha una sola opzione: serve almeno 2 per una multipla' }],
      }));
    });
    await waitFor(() => expect(apiRef.aqg.anteprima).toHaveLength(2));
    const setForm = vi.fn();
    act(() => {
      apiRef.aiConfirmaQuiz(setForm);
    });
    const next = setForm.mock.calls[0][0]({ quizDomande: [] });
    expect(next.quizDomande).toHaveLength(1);
    // Lo stato si azzera: la generazione successiva non eredita gli scarti di
    // questa (prima restava `scartate` del giro precedente e non veniva mai pulito).
    await waitFor(() => expect(apiRef.aqg.scartate).toEqual([]));
  });
});

describe('useAI — sommario e sondaggio', () => {
  it('riassuntiCommentiRun: meno di 2 commenti → messaggio senza chiamata AI', async () => {
    act(() => {
      apiRef.riassuntiCommentiRun({ id: 'c1', commenti: [{ id: 'cm1' }] });
    });
    await waitFor(() => expect(apiRef.sommarioResult['c1']).toContain('Commenti insufficienti'));
    expect(window.fetch).not.toHaveBeenCalled();
  });

  it('riassuntiCommentiRun: 2+ commenti → riassunto (pseudonimizzato) e PERSISTITO con nCommenti', async () => {
    mockText('riassunto della discussione');
    await act(async () => {
      apiRef.riassuntiCommentiRun({
        id: 'c1',
        commenti: [
          { id: 'cm1', autore: 'Luca', testo: 'a' },
          { id: 'cm2', autore: 'Anna', testo: 'b' },
        ],
      });
    });
    await waitFor(() => expect(apiRef.sommarioResult['c1']).toContain('riassunto'));
    // Persistenza in ai_results/{c1}.sommario con merge (stesso doc di analisi)
    await waitFor(() => expect(dbSetMock).toHaveBeenCalled());
    const arg = dbSetMock.mock.calls.find((c) => c[0] && c[0].sommario)[0];
    expect(arg.sommario.testo).toBe('riassunto della discussione');
    expect(arg.sommario.nCommenti).toBe(2);
    const opts = dbSetMock.mock.calls.find((c) => c[0] && c[0].sommario)[1];
    expect(opts && opts.merge).toBe(true);
  });

  it('riassuntiCommentiRun: cache valida (stesso nCommenti) → NESSUNA chiamata AI', async () => {
    // Cache persistita già caricata in aiMap (es. reload: aiLoad la rilegge)
    act(() => {
      apiRef.setAiMap({ c1: { sommario: { testo: 'riassunto già fatto', nCommenti: 2 } } });
    });
    await waitFor(() => expect(apiRef.aiMap['c1']).toBeTruthy());
    window.fetch = vi.fn(); // se venisse chiamata, fallirebbe il test

    act(() => {
      apiRef.riassuntiCommentiRun({
        id: 'c1',
        commenti: [
          { id: 'cm1', autore: 'Luca', testo: 'a' },
          { id: 'cm2', autore: 'Anna', testo: 'b' },
        ],
      });
    });
    await waitFor(() => expect(apiRef.sommarioResult['c1']).toContain('riassunto già fatto'));
    expect(window.fetch).not.toHaveBeenCalled(); // nessun costo AI
    expect(dbSetMock).not.toHaveBeenCalled(); // e nessuna riscrittura
  });

  it('riassuntiCommentiRun: cache con nCommenti diverso → ricontatta l AI (discussione cambiata)', async () => {
    act(() => {
      apiRef.setAiMap({ c1: { sommario: { testo: 'vecchio', nCommenti: 1 } } });
    });
    await waitFor(() => expect(apiRef.aiMap['c1']).toBeTruthy());
    mockText('riassunto aggiornato');

    await act(async () => {
      apiRef.riassuntiCommentiRun({
        id: 'c1',
        commenti: [
          { id: 'cm1', autore: 'Luca', testo: 'a' },
          { id: 'cm2', autore: 'Anna', testo: 'b' },
        ],
      });
    });
    await waitFor(() => expect(apiRef.sommarioResult['c1']).toContain('riassunto aggiornato'));
    expect(window.fetch).toHaveBeenCalled(); // 2 commenti ≠ cache(1) → rigenera
  });

  it('aiAnalisiSondaggio: nessun voto → messaggio', async () => {
    act(() => {
      apiRef.aiAnalisiSondaggio({ id: 'c1', opzioni: [{ voti: [] }] });
    });
    await waitFor(() => expect(apiRef.sondaggioAiResult['c1']).toContain('Nessun voto'));
  });

  it('aiAnalisiSondaggio: con voti → analisi', async () => {
    mockText('analisi sondaggio');
    await act(async () => {
      apiRef.aiAnalisiSondaggio({ id: 'c1', titolo: 'S', opzioni: [{ testo: 'A', voti: ['x', 'y'] }] });
    });
    await waitFor(() => expect(apiRef.sondaggioAiResult['c1']).toContain('analisi'));
  });
});

// Il mascheramento delle PII strutturate sta in chiamaAI, l'unico punto che fa
// fetch verso il Worker: se qualcuno lo sposta o lo toglie, questo test cade.
// Copre anche i flussi che NON passano da pseudonimizeComments (es. la
// valutazione delle risposte aperte), che è il motivo per cui non sta nei
// singoli call-site.
describe('useAI — PII strutturate (choke point chiamaAI)', () => {
  it('il prompt inviato contiene segnaposto, non email/CF; la risposta torna con i valori veri', async () => {
    mockText('Il riassunto cita [EMAIL_1] e [CF_1]');
    await act(async () => {
      apiRef.riassuntiCommentiRun({
        id: 'c1',
        commenti: [
          { id: 'cm1', autore: 'Luca', testo: 'scrivetemi a mario.rossi@example.it' },
          { id: 'cm2', autore: 'Anna', testo: 'il mio CF è RSSMRA85H12F205Y' },
        ],
      });
    });
    await waitFor(() => expect(apiRef.sommarioResult['c1']).toContain('mario.rossi@example.it'));
    // Al docente i valori veri tornano, al modello no.
    expect(apiRef.sommarioResult['c1']).toContain('RSSMRA85H12F205Y');

    const inviato = JSON.parse(window.fetch.mock.calls[0][1].body).content;
    expect(inviato).toContain('[EMAIL_1]');
    expect(inviato).toContain('[CF_1]');
    expect(inviato).not.toContain('mario.rossi@example.it');
    expect(inviato).not.toContain('RSSMRA85H12F205Y');
  });
});
