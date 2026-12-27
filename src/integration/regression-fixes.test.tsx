// @ts-nocheck — regression: bottone ✏️ (editCard) e notifiche (segna letto singolo)
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { renderApp } from './harness';
import { PROF, PROF_DOC, mkCard, modalRoot, setupTestEnv, teardownTestEnv } from './fixtures';

beforeEach(setupTestEnv);
afterEach(teardownTestEnv);

const notif = {
  id: 'n1',
  tipo: 'nuova_card',
  cardId: 'c1',
  titolo: 'Nuova card',
  msg: 'Mario ha pubblicato',
  createdAt: new Date().toISOString(),
  letta: false,
};

describe('regression: editCard dal CardItem', () => {
  it('il prof clicca ✏️ sulla card e si apre la modale di modifica', async () => {
    const seed = { users: { prof1: PROF_DOC }, cards: { c1: mkCard('c1', { titolo: 'Card da modificare' }) } };
    await renderApp({ seed, user: PROF });

    fireEvent.click(await screen.findByText('Card da modificare', {}));
    // La ✏️ sta nel menu "⋯" della card (la fila di azioni a riposo resta corta):
    // la modale di modifica deve aprirsi anche con la CardDetail aperta.
    fireEvent.click(screen.getByRole('button', { name: 'Altre azioni' }));
    const edit = await screen.findByRole('button', { name: 'Modifica card' }, {});
    fireEvent.click(edit);

    expect(await screen.findByText('✏️ Modifica card', {})).toBeTruthy();
  });

  // Il toast di successo usciva PRIMA della promessa di scrittura e la modale si
  // chiudeva comunque: con le Rules che negano la scrittura l'utente leggeva
  // "Card aggiornata ✓" e le modifiche sparivano. È la ragione per cui il divieto di
  // modifica allo studente (che le Rules negavano) non si è mai visto.
  it('se Firestore nega la scrittura, NON dice "aggiornata" e lascia la modale aperta', async () => {
    const seed = { users: { prof1: PROF_DOC }, cards: { c1: mkCard('c1', { titolo: 'Card negata' }) } };
    const { db } = await renderApp({ seed, user: PROF });

    fireEvent.click(await screen.findByText('Card negata', {}));
    fireEvent.click(screen.getByRole('button', { name: 'Altre azioni' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Modifica card' }, {}));
    await screen.findByText('✏️ Modifica card', {});

    db._failWrites('cards');
    fireEvent.click(screen.getByRole('button', { name: /Salva/ }));

    // L'errore lo segnala fbErrTxt (la rete di sicurezza in fbSave): qui conta che
    // il messaggio di SUCCESSO non compaia e che il documento non sia cambiato.
    await waitFor(() => expect(db._get('cards', 'c1').titolo).toBe('Card negata'));
    expect(screen.queryByText(/Card aggiornata/)).toBeNull();
  });

  // Stessa cosa sulla COPIA IN ALTRO ANNO. Il percorso di modifica aveva già il
  // test, quello della copia no: ed è così che il `.catch` mancante è rimasto
  // invisibile. `fbSave` (app-utils.tsx) mostra il toast d'errore e poi restituisce
  // la promise ORIGINALE, ancora rifiutata: un chiamante che fa solo `.then()`
  // lascia una promise derivata senza gestore, cioè un unhandled rejection.
  //
  // ⚠️ Qui la copertura è l'exit code di `vitest run`, non un'asserzione: unhandled
  // rejection ⇒ codice 1 anche con tutti i test verdi (è così che la CI è rimasta
  // rossa per un commit intero). In locale il verde sui test lo nasconde: se
  // questo test passa ma `npx vitest run` esce 1, la promisesono gestita.
  it('se Firestore nega la copia in altro anno, NON dice "copiata" e non genera rejection', async () => {
    const seed = { users: { prof1: PROF_DOC }, cards: { c1: mkCard('c1', { titolo: 'Card origine' }) } };
    const { db } = await renderApp({ seed, user: PROF });

    fireEvent.click(await screen.findByText('Card origine', {}));
    fireEvent.click(screen.getByRole('button', { name: 'Altre azioni' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Copia in altro anno' }, {}));
    const modale = (await screen.findByText('Copia in altro anno', {})).closest(
      '[style*="z-index: 500"]'
    ) as HTMLElement;
    fireEvent.change(modale.querySelector('select') as HTMLSelectElement, { target: { value: '2027/2028' } });

    db._failWrites('cards');
    fireEvent.click(screen.getByRole('button', { name: /^Copia$/ }));

    // Il messaggio di SUCCESSO non deve comparire e nessuna card deve essere stata
    // scritta: con la scrittura negata l'errore lo segnala fbSave (toast rosso).
    await waitFor(() => expect(screen.queryByText(/Card copiata nell'anno/)).toBeNull());
    expect(db._all('cards').filter((c: any) => c.annoScolastico === '2027/2028').length).toBe(0);
  });

  // Il caso più grave della stessa classe: il COMMENTO dello studente.
  // Prima il toast "Commento inviato ✓" e l'azzeramento del campo erano due righe
  // SINCRONE dopo la catena delle promise: partivano insieme al click e dicevano
  // "inviato" anche quando le Rules negavano la scrittura. Il campo si svuotava,
  // l'overlay ottimistico veniva potato al primo snapshot e il commento spariva
  // senza traccia. È il difetto già corretto sul percorso di modifica card, mai
  // applicato a commenti e risposte.
  //
  // Nota sul perché il test serve: `fake-firestore` NON applica le Rules, quindi
  // qui la negazione va simulata con `_failWrites`.
  it('se Firestore nega il commento, NON dice "inviato" e lascia il testo', async () => {
    const seed = { users: { prof1: PROF_DOC }, cards: { c1: mkCard('c1', { titolo: 'Card letta' }) } };
    const { db } = await renderApp({ seed, user: PROF });

    fireEvent.click(await screen.findByText('Card letta', {}));
    const ta = (await screen.findByRole('textbox', { name: 'Scrivi un commento' }, {})) as HTMLTextAreaElement;
    fireEvent.input(ta, { target: { value: 'Domanda sulla lezione' } });

    db._failWrites('cards');
    fireEvent.click(screen.getByRole('button', { name: 'Invia' }));

    // Segnale POSITIVO che la scrittura è fallita: fbSave mostra il toast d'errore
    // (app-utils.tsx, via window.SB.showToast impostato in useToast). Aspettare
    // questo — invece di un setTimeout — rende il test deterministico: senza, un
    // runner lento passerebbe perché l'errore non c'era ancora.
    await waitFor(() => expect(screen.getAllByText(/Permesso negato|Errore di salvataggio/).length).toBeGreaterThan(0));

    // Il messaggio di SUCCESSO non deve comparire…
    expect(screen.queryByText(/Commento inviato/)).toBeNull();
    // …e il testo deve restare, così lo studente può riprovare.
    expect(ta.value).toBe('Domanda sulla lezione');
    // Nessun commento salvato.
    expect(db._get('cards', 'c1').commenti.length).toBe(0);
  });

  // L'eliminazione del commento è OTTIMISTICA (il commento sparisce subito). Se la
  // scrittura viene negata l'overlay va annullato: si pota solo alla convergenza
  // con lo snapshot, che per un patch rifiutato non arriva mai. Prima il commento
  // restava invisibile fino al reload, e chi lo aveva eliminato credeva di averlo
  // fatto mentre l'avviso rosso diceva il contrario.
  it('se Firestore nega l eliminazione del commento, il commento torna visibile', async () => {
    const seed = {
      users: { prof1: PROF_DOC },
      cards: {
        c1: mkCard('c1', {
          titolo: 'Card commentata',
          commenti: [{ id: 1, autore: 'Prof', testo: 'Da non eliminare', data: '2026-09-01', risposte: [] }],
        }),
      },
    };
    const { db } = await renderApp({ seed, user: PROF });

    fireEvent.click(await screen.findByText('Card commentata', {}));
    await screen.findByText('Da non eliminare', {});
    fireEvent.click(screen.getByRole('button', { name: 'Elimina commento' }));
    await screen.findByText('Elimina commento', {});

    db._failWrites('cards');
    fireEvent.click(within(modalRoot('Elimina commento')).getByRole('button', { name: '🗑️ Elimina' }));

    // Segnale POSITIVO del fallimento: il toast d'errore di fbSave.
    await waitFor(() => expect(screen.getAllByText(/Permesso negato|Errore di salvataggio/).length).toBeGreaterThan(0));
    // Il commento è tornato nella card e il documento non è cambiato.
    await waitFor(() => expect(screen.queryByText('Da non eliminare')).not.toBeNull());
    expect(db._get('cards', 'c1').commenti.length).toBe(1);
  });

  // La modifica del commento chiudeva l'editor in una riga SINCRONA dopo l'avvio
  // della scrittura: con Firestore che nega, il testo appena digitato spariva
  // insieme all'editor e il commento tornava quello vecchio (l'utente lo aveva
  // perso). Ora l'editor si chiude solo a scrittura riuscita.
  it('se Firestore nega la modifica del commento, il testo digitato resta nell editor', async () => {
    const seed = {
      users: { prof1: PROF_DOC },
      cards: {
        c1: mkCard('c1', {
          titolo: 'Card da correggere',
          commenti: [{ id: 1, autore: 'Prof', testo: 'Commento originale', data: '2026-09-01', risposte: [] }],
        }),
      },
    };
    const { db } = await renderApp({ seed, user: PROF });

    fireEvent.click(await screen.findByText('Card da correggere', {}));
    await screen.findByText('Commento originale', {});
    fireEvent.click(screen.getByRole('button', { name: 'Modifica commento' }));
    const ta = (await screen.findByDisplayValue('Commento originale')) as HTMLTextAreaElement;
    fireEvent.input(ta, { target: { value: 'Testo che non va perso' } });

    db._failWrites('cards');
    fireEvent.click(screen.getByRole('button', { name: 'Salva commento' }));

    await waitFor(() => expect(screen.getAllByText(/Permesso negato|Errore di salvataggio/).length).toBeGreaterThan(0));
    // L'editor è ancora aperto e il testo digitato è ancora lì.
    expect(screen.getByRole('button', { name: 'Salva commento' })).toBeTruthy();
    expect(screen.getByDisplayValue('Testo che non va perso')).toBeTruthy();
    // Il documento non è cambiato: il commento mostra ancora il testo vecchio.
    expect(db._get('cards', 'c1').commenti[0].testo).toBe('Commento originale');
  });

  // Stessa regola per l'INVIO: il commento nuovo è un overlay, quindi una
  // scrittura negata deve toglierlo. Prima restava sullo schermo per sempre —
  // il toast rosso diceva "non salvato" e la card mostrava il commento, e al
  // reload spariva: l'utente non aveva modo di capire quale delle due fosse vero.
  it('se Firestore nega l invio del commento, il commento non resta sulla card e il testo resta nel campo', async () => {
    const seed = {
      users: { prof1: PROF_DOC },
      cards: { c1: mkCard('c1', { titolo: 'Card senza commenti', commenti: [] }) },
    };
    const { db } = await renderApp({ seed, user: PROF });

    fireEvent.click(await screen.findByText('Card senza commenti', {}));
    const campo = (await screen.findByLabelText('Scrivi un commento')) as HTMLTextAreaElement;
    fireEvent.input(campo, { target: { value: 'Commento respinto' } });

    db._failWrites('cards');
    // Invio da tastiera: è la stessa strada del pulsante (addCom), ma il campo
    // è già lì e non c'è un secondo markup da indovinare.
    fireEvent.keyDown(campo, { key: 'Enter' });

    await waitFor(() => expect(screen.getAllByText(/Permesso negato|Errore di salvataggio/).length).toBeGreaterThan(0));
    // Overlay annullato: la card torna allo stato vero (nessun commento). Il
    // `selector` serve perché `queryByText` guarda anche il textContent della
    // textarea, che qui contiene proprio le parole cercate: senza, il test
    // fallisce accusando un commento rimasto che non c'è.
    await waitFor(() => expect(screen.queryByText('Commento respinto', { selector: 'div' })).toBeNull());
    expect(screen.getByText(/Nessun commento/)).toBeTruthy();
    // …e il testo digitato è ancora nel campo, pronto per un nuovo tentativo.
    expect((screen.getByLabelText('Scrivi un commento') as HTMLTextAreaElement).value).toBe('Commento respinto');
    expect(db._get('cards', 'c1').commenti.length).toBe(0);
  });
});

// Errore transitorio di rete: la bachecha NON deve svuotarsi.
// Prima l'handler di errore della listener faceva `snapshot = []`: perdeva il
// segnale e la griglia passava da "card visibili" a "Nessun contenuto visibile"
// senza che l'utente avesse fatto nulla. È quello che rendeva le card
// "scomparse" spegnendo la rete. Ora si conserva l'ultimo snapshot valido e si
// avvisa l'utente una volta per episodio.
describe('regression: errore di rete non svuota la bacheca', () => {
  // NB: niente attese a tempo fisso. Un `setTimeout(100)` va bene sul portatile e
  // fallisce su un runner caricato: è il flake già documentato in
  // perf-profiler.test.tsx. Qui si usa waitFor, che ripete la condizione finché
  // non è soddisfatta entro il timeout del test.
  var AVVISO = /Connessione assente|Impossibile leggere le card/;

  it('le card restano visibili e l utente viene avvisato', async () => {
    const seed = {
      users: { prof1: PROF_DOC },
      cards: { c1: mkCard('c1', { titolo: 'Card A' }), c2: mkCard('c2', { titolo: 'Card B' }) },
    };
    const { db } = await renderApp({ seed, user: PROF });
    await screen.findByText('Card A', {});
    expect(screen.getByText('Card B')).toBeTruthy();

    act(() => {
      db._failReads('cards', 'unavailable');
    });

    // Le card NON spariscono: meglio dati un po' datati che bacheca vuota.
    await waitFor(() => expect(screen.queryByText('Card A')).toBeTruthy());
    expect(screen.queryByText('Card B')).toBeTruthy();
    expect(screen.queryByText(/Nessun contenuto visibile/)).toBeNull();
    // E l'utente sa cosa sta succedendo.
    await waitFor(() => expect(screen.getAllByText(AVVISO).length).toBeGreaterThan(0));

    act(() => {
      db._allowReads('cards');
    });
  });

  it('un secondo errore dello stesso episodio non ripete l avviso', async () => {
    const seed = { users: { prof1: PROF_DOC }, cards: { c1: mkCard('c1', { titolo: 'Card A' }) } };
    const { db } = await renderApp({ seed, user: PROF });
    await screen.findByText('Card A', {});

    act(() => {
      db._failReads('cards', 'unavailable');
    });
    await waitFor(() => expect(screen.getAllByText(AVVISO).length).toBe(1));

    // Stesso codice di errore: l'episodio non si riapre. `_failReads` notifica i
    // listener in modo sincrono, quindi l'eventuale secondo toast ci sarebbe
    // già: qui non serve aspettare.
    act(() => {
      db._failReads('cards', 'unavailable');
    });
    expect(screen.getAllByText(AVVISO).length).toBe(1);

    act(() => {
      db._allowReads('cards');
    });
  });
});

describe('regression: notifiche segna letto singolo', () => {
  it('segna letto singolo aggiorna solo quella notifica', async () => {
    const n2 = Object.assign({}, notif, { id: 'n2', titolo: 'Altra card', msg: 'Altro messaggio' });
    const seed = {
      users: { prof1: PROF_DOC },
      notifiche: { prof1: { lista: [notif, n2], aggiornato: new Date().toISOString() } },
    };
    const { db } = await renderApp({ seed, user: PROF });

    fireEvent.click(await screen.findByTitle('2 notifiche non lette'));
    fireEvent.click(await screen.findByText('Nuova card'));

    await waitFor(() => {
      const doc = db._get('notifiche', 'prof1');
      // Lo stato "letta" vive in `letta` (elenco di id), non riscritto dentro le voci:
      // è l'unica forma che le rules ammettono per il proprietario, e non tocca la
      // lista (che il fan-out aggiorna con arrayUnion).
      expect(doc.letta).toEqual(['n1']);
      expect(doc.lista.map((x: any) => x.id)).toEqual(['n1', 'n2']);
    });
    // Il badge si spegne davvero: la non letta rimasta è una sola.
    expect(await screen.findByTitle('1 notifiche non lette', {})).toBeTruthy();
  });

  it('una voce letta dal vecchio client resta letta (compatibilità)', async () => {
    const vecchia = Object.assign({}, notif, { letta: true });
    const n2 = Object.assign({}, notif, { id: 'n2', titolo: 'Altra card', msg: 'Altro messaggio' });
    const seed = {
      users: { prof1: PROF_DOC },
      // Documento scritto prima di `letta`: il flag stava sulla voce.
      notifiche: { prof1: { lista: [vecchia, n2], aggiornato: new Date().toISOString() } },
    };
    await renderApp({ seed, user: PROF });
    expect(await screen.findByTitle('1 notifiche non lette', {})).toBeTruthy();
  });
});
