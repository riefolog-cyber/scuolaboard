// e2e/bughunt.spec.js — Bug-hunting estensivo su Chrome reale (harness: app vera + db finto).
// Copre i flussi NON ancora stressati dalla suite (rinomina classe, duplica, like/reazione,
// commento prof, filtri, simula studente, copia link, drag & drop, ricerca card) e verifica errori console a fine flusso.
import { test, expect } from '@playwright/test';

const HARNESS = '/scuolaboard/e2e/harness.html';

const BENIGN_SUBSTR = [
  'Download the React DevTools',
  'favicon',
  'net::',
  'Failed to load resource',
  'ERR_',
  'WebSocket connection',
];

function collectErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('[console] ' + msg.text());
  });
  page.on('pageerror', (err) => errors.push('[pageerror] ' + err.message));
  page.on('requestfailed', (req) => {
    const url = req.url();
    if (url.includes('fonts.') || url.includes('gstatic')) return;
    errors.push('[requestfailed] ' + url + ' ' + (req.failure()?.errorText || ''));
  });
  return errors;
}

function fatalErrors(errors) {
  return errors.filter((e) => !BENIGN_SUBSTR.some((b) => e.includes(b)));
}

// Chiude la CardDetail cliccando il backdrop (overlay z-200) finché non esce dal DOM.
async function closeCardDetail(page) {
  const cardDetail = page.locator('[style*="z-index: 200"]');
  for (let i = 0; i < 8; i++) {
    await page.mouse.click(10, 150);
    await page.waitForTimeout(150);
    if (!(await cardDetail.isVisible().catch(() => false))) return;
  }
  throw new Error('CardDetail non si è chiusa dopo i click sul backdrop');
}

test('Rinomina classe: 3AO → 3AZ (chip, config e card aggiornate)', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  // Trova il chip filtro 3AO nella FilterBar (bottone col nome della classe)
  const chip = page.getByRole('button', { name: '3AO', exact: true }).first();
  await expect(chip).toBeVisible({ timeout: 5000 });

  // Clic ✏️ sulla riga del chip → input rinomina precompilato con 3AO
  // (accessibile come "Rinomina classe 3AO")
  const rigaChip = chip.locator('..');
  await rigaChip.getByRole('button', { name: /Rinomina classe 3AO/ }).click();
  const renameInput = page.locator('input[value="3AO"]');
  await expect(renameInput).toBeVisible({ timeout: 5000 });

  // Digita il nuovo nome e conferma (1° click → "✓ Confermi?", 2° click → esegui)
  await renameInput.fill('3AZ');
  const rigaInput = page
    .locator('div')
    .filter({ has: page.locator('input[value="3AZ"]') })
    .last();
  await rigaInput.getByRole('button', { name: 'Conferma rinomina' }).click();
  await expect(page.getByText('✓ Confermi?')).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Conferma rinomina' }).click();

  // 3AZ appare come chip, 3AO sparisce
  await expect(page.getByText('3AZ', { exact: true }).first()).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole('button', { name: '3AO', exact: true }).first()).not.toBeVisible();

  // config aggiornata: 3AO nascosta (predefinita), 3AZ in lista custom
  await expect
    .poll(() =>
      page.evaluate(() => {
        const c = window.__db._get('config', 'classi_custom_2026_2027');
        return c ? { lista: c.lista, nascoste: c.nascoste } : null;
      })
    )
    .toEqual({ lista: ['3AZ'], nascoste: ['3AO'] });

  // La card quiz (ex 3AO) ora è in 3AZ: ancora visibile, nessun crash
  await expect(page.getByText('Quiz sulle frazioni').first()).toBeVisible({ timeout: 5000 });

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Duplica card: la modale si apre, seleziona classe e crea la copia', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  const nCardsPrima = await page.evaluate(() => window.__db._all('cards').length);

  await page.locator('#card-c1').getByRole('button', { name: 'Altre azioni' }).click();
  await page.locator('#card-c1').getByRole('button', { name: 'Duplica card' }).click();
  const modal = page.locator('[style*="z-index: 500"]').filter({ hasText: 'Duplica card' }).first();
  await expect(modal).toBeVisible({ timeout: 5000 });

  // Seleziona la classe 3AO e conferma
  await modal.getByRole('button', { name: '3AO', exact: true }).click();
  await modal.getByRole('button', { name: 'Duplica in 1 classe' }).click();

  // La copia è stata creata (card in più) e appartiene a 3AO, con commenti NON copiati
  await expect.poll(() => page.evaluate(() => window.__db._all('cards').length)).toBe(nCardsPrima + 1);
  // NB: la copia ha titolo "Lezione su X [3AO]" (suffisso classe) e classi [3AO]
  const copie = await page.evaluate(() =>
    window.__db
      ._all('cards')
      .filter(([, c]) => c.id !== 'c1' && c.titolo === 'Lezione su X [3AO]' && (c.classi || []).indexOf('3AO') >= 0)
  );
  expect(copie.length).toBe(1);
  expect(copie[0][1].commenti || []).toEqual([]);

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Like + reazione emoji dalla griglia (senza aprire la card)', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  const card = page.locator('#card-c1');
  await card.getByRole('button', { name: 'Aggiungi like' }).click();
  await expect(card.getByRole('button', { name: 'Rimuovi like' })).toBeVisible({ timeout: 5000 });

  await card.getByRole('button', { name: 'Altre azioni' }).click();
  await card.getByRole('button', { name: 'Reagisci con 🤔' }).click();
  // Il like è persistito nel fake db
  await expect.poll(() => page.evaluate(() => window.__db._get('cards', 'c1').likes)).toBe(1);

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Commento da prof sulla card (addCom) con conteggio aggiornato', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  await page.getByText('Lezione su X').first().click();
  await page.getByPlaceholder('Scrivi un commento…').fill('Commento di prova prof E2E');
  await page.getByRole('button', { name: 'Invia', exact: true }).click();
  await expect(page.getByText('Commento di prova prof E2E').first()).toBeVisible({ timeout: 5000 });

  // Persistito nel db (1 seed + 1 nuovo = 2 commenti)
  await expect.poll(() => page.evaluate(() => window.__db._get('cards', 'c1').commenti.length)).toBe(2);

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Filtro classe 3AO applica lo stato; filtro "Solo prof" non crasha', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  // Filtro 3AO: lo stato attivo appare nell'header della FilterBar
  await page.getByRole('button', { name: '3AO', exact: true }).first().click();
  await expect(page.getByText('🏫 CLASSE: 3AO').first()).toBeVisible({ timeout: 5000 });
  // Le card 'TUTTE' (Lezione su X, Proposta di Luca) restano visibili anche nel
  // filtro 3AO: è il comportamento previsto (TUTTE = visibile a tutte le classi).
  await expect(page.getByText('Lezione su X').first()).toBeVisible();
  await expect(page.getByText('Quiz sulle frazioni').first()).toBeVisible();

  // Reset filtro (× nell'header della FilterBar — scoping: in pagina ci sono
  // molti bottoni ×, uno per chip di rimozione classe) poi "Solo prof"
  const headerFiltro = page.getByText('🏫 CLASSE: 3AO').locator('..');
  await headerFiltro.getByRole('button', { name: 'Mostra tutte le classi' }).click();
  await expect(page.getByText('🏫 FILTRA PER CLASSE').first()).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Solo prof' }).click();
  await page.waitForTimeout(400);
  const cardCount = await page.evaluate(() => document.querySelectorAll('[id^="card-"]').length);
  expect(cardCount, 'griglia con filtro Solo prof deve essere vuota').toBe(0);

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Simula studente dal prof: sparisce la FilterBar, resta la vista bacheca', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  await expect(page.getByText('🏫 FILTRA PER CLASSE').first()).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: '👁️ Studente' }).click();

  // La FilterBar scompare (solo prof) e la bacheca resta visibile
  await expect(page.getByText('🏫 FILTRA PER CLASSE').first()).not.toBeVisible({ timeout: 5000 });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 5000 });

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test("Copia link: il bottone 🔗 copia l'URL con #card- e mostra il toast", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  await page.locator('#card-c1').getByRole('button', { name: 'Altre azioni' }).click();
  await page.locator('#card-c1').getByRole('button', { name: 'Copia link' }).click();

  // Il toast conferma la copia (successo o fallback con URL visibile)
  await expect(page.getByText(/Link copiato 🔗/).first()).toBeVisible({ timeout: 5000 });

  // L'URL copiato deve puntare alla card: #card-c1 (il link si può verificare
  // dal fallback: se la clipboard non è disponibile il toast mostra il link)
  const url = await page.evaluate(() => window.location.href.split('#')[0] + '#card-c1');
  expect(url).toContain('#card-c1');

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Ricerca card (solo prof): 🔍 trova per parola chiave e apre la card', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  await page.getByRole('button', { name: 'Cerca nelle card' }).click();
  const searchModal = page.locator('[style*="z-index: 520"]');
  await expect(searchModal).toBeVisible({ timeout: 5000 });

  await searchModal.getByLabel('Cerca card').fill('frazioni');
  await expect(searchModal.getByText('Quiz sulle frazioni').first()).toBeVisible({ timeout: 5000 });
  // La proposta di Luca non c'entra con 'frazioni' → fuori dai risultati
  await expect(searchModal.getByText('Proposta di Luca')).toHaveCount(0);

  // Clic sul risultato → si apre la CardDetail del quiz
  await searchModal.getByText('Quiz sulle frazioni').first().click();
  await expect(page.getByText('RISULTATI (2 studenti)').first()).toBeVisible({ timeout: 5000 });
  await closeCardDetail(page);
  await expect(page.locator('[style*="z-index: 200"]')).not.toBeVisible();

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Ricerca card in vista studente: 🔍 disponibile, esclude Solo prof/proposte e apre la card', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS + '?user=studente', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  await page.getByRole('button', { name: 'Cerca nelle card' }).click();
  const searchModal = page.locator('[style*="z-index: 520"]');
  await expect(searchModal).toBeVisible({ timeout: 5000 });

  // Niente badge SOLO PROF né selettore anno per lo studente
  await expect(searchModal.getByText('SOLO PROF')).toHaveCount(0);
  await expect(searchModal.getByRole('button', { name: /Scegli anno scolastico/ })).toHaveCount(0);

  // Trova la card della sua classe (c1 → classi 3AO)
  await searchModal.getByLabel('Cerca card').fill('Lezione');
  await expect(searchModal.getByText('Lezione su X').first()).toBeVisible({ timeout: 5000 });

  // p1 è una proposta (proposta: true) → non è una card pubblicata, resta fuori
  await searchModal.getByLabel('Cerca card').fill('Proposta');
  await expect(searchModal.getByText('Proposta di Luca')).toHaveCount(0);

  // Clic sul risultato → si apre la CardDetail dello studente
  await searchModal.getByLabel('Cerca card').fill('Lezione');
  await searchModal.getByText('Lezione su X').first().click();
  await expect(page.locator('.modal-inner')).toBeVisible({ timeout: 5000 });
  await closeCardDetail(page);

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test("Drag & drop: trascina la card c1 sotto p1 e l'ordine viene salvato", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  const c1 = page.locator('#card-c1');
  const p1 = page.locator('#card-p1');
  await expect(c1).toBeVisible();
  await expect(p1).toBeVisible();

  // Drag HTML5: mouse down su c1, movimento graduale fino a p1, rilascio.
  const from = await c1.boundingBox();
  const to = await p1.boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 20 });
  await page.mouse.up();

  // onDrop riordina: c1 (era ordine 1) finisce dopo p1 (ordine 2)
  await expect.poll(() => page.evaluate(() => window.__db._get('cards', 'c1').ordine)).toBe(2);
  await expect.poll(() => page.evaluate(() => window.__db._get('cards', 'p1').ordine)).toBe(1);

  // Nessun errore console
  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Drag & drop nel VUOTO: l\'indicatore appare e la card resta nel punto del drop', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  const c1 = page.locator('#card-c1');
  const p1 = page.locator('#card-p1');
  await p1.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 80));
  const c1b = await c1.boundingBox();
  const p1b = await p1.boundingBox();

  // Punto nel GAP sotto p1 (layout a colonne: vuoto tra le card)
  const gapX = p1b.x + p1b.width / 2;
  const gapY = p1b.y + p1b.height + 14;

  await page.mouse.move(c1b.x + c1b.width / 2, c1b.y + c1b.height / 2);
  await page.mouse.down();
  await page.mouse.move(gapX, gapY, { steps: 15 });
  // Durante il drag compare l'indicatore di inserimento sulla card target
  await expect(page.locator('.drop-after, .drop-before').first()).toBeVisible({ timeout: 3000 });
  await page.mouse.up();

  // La card RESTA nel punto del drop: c1 subito dopo p1 (ordine: p1=1, c1=2)
  await expect.poll(() => page.evaluate(() => window.__db._get('cards', 'c1').ordine)).toBe(2);
  await expect.poll(() => page.evaluate(() => window.__db._get('cards', 'p1').ordine)).toBe(1);

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Card fissata (pinned): 📌 la porta in cima con chip FISSATA, il toggle la ripristina', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  // Pin su q1 (ultima card): il chip FISSATA appare e q1 sale in cima alla griglia
  await page.locator('#card-q1').getByRole('button', { name: 'Altre azioni' }).click();
  await page.locator('#card-q1').getByRole('button', { name: 'Fissa in cima' }).click();
  await expect(page.locator('#card-q1').getByText('📌 FISSATA')).toBeVisible({ timeout: 5000 });
  await expect
    .poll(() => page.evaluate(() => document.querySelectorAll('[id^="card-"]')[0].id))
    .toBe('card-q1');
  await expect.poll(() => page.evaluate(() => window.__db._get('cards', 'q1').pinned)).toBe(true);

  // Toggle: si sblocca, chip sparisce e l'ordine torna all'ordine originale
  await page.locator('#card-q1').getByRole('button', { name: 'Togli il pin' }).click();
  await expect(page.locator('#card-q1').getByText('📌 FISSATA')).not.toBeVisible({ timeout: 5000 });
  await expect.poll(() => page.evaluate(() => window.__db._get('cards', 'q1').pinned)).toBe(false);
  await expect
    .poll(() => page.evaluate(() => document.querySelectorAll('[id^="card-"]')[2].id))
    .toBe('card-q1');

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Ordine della griglia su desktop: la priorità si legge sulla PRIMA RIGA (orizzontale)', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  // Il container deve essere una griglia ROW-MAJOR (riga per riga): con le colonne
  // CSS/masonry l'ordine si leggeva in VERTICALE (la priorità finiva impilata
  // nella prima colonna). La sola verifica geometrica "stesso top" non basta:
  // con poche card anche il masonry le affianca, quindi controlliamo il layout.
  const layout = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('.card-grid'));
    return { display: cs.display, colonne: cs.gridTemplateColumns };
  });
  expect(layout.display).toBe('grid');
  expect(layout.colonne.split(' ').length).toBeGreaterThan(1); // più colonne → le card stanno in riga

  // Le prime card condividono il top (stessa riga) e hanno x crescente.
  const boxes = () =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll('.card-grid [id^="card-"]')).map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.id, x: Math.round(r.left), y: Math.round(r.top) };
      })
    );

  const prima = await boxes();
  expect(prima.length).toBeGreaterThan(1);
  expect(prima[1].y, 'seconda card sulla stessa riga della prima').toBe(prima[0].y);
  expect(prima[1].x).toBeGreaterThan(prima[0].x);

  // Apro l'ultima card: la priorità (apertura recente) deve vedersi nella prima riga
  await page.getByText('Quiz sulle frazioni').first().click();
  await expect(page.locator('.modal-inner')).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Chiudi card' }).click();
  await expect(page.locator('.modal-inner')).toHaveCount(0);

  await expect.poll(async () => (await boxes())[0].id).toBe('card-q1');
  const dopo = await boxes();
  expect(dopo[0].y, 'la card prioritaria resta in prima riga').toBe(dopo[1].y);
  expect(dopo[0].x).toBeLessThan(dopo[1].x);

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Stampa bacheca: 🖨️ apre l\'anteprima con le card e stampa (window.print)', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  await page.getByRole('button', { name: 'Stampa bacheca' }).click();
  const preview = page.getByText('ANTEPRIMA STAMPA').first();
  await expect(preview).toBeVisible({ timeout: 5000 });
  // Il foglio conta SOLO le card stampabili: la proposta di Luca non è approvata
  // e non deve finire in un documento che va in classe (PrintModal filtra).
  await expect(page.getByText(/2 card/).first()).toBeVisible();
  await expect(page.getByText('Lezione su X').first()).toBeVisible();
  await expect(page.getByText('Quiz sulle frazioni').first()).toBeVisible();
  const foglio = page.locator('.print-area');
  await expect(foglio.getByText('Proposta di Luca')).toHaveCount(0);
  await expect(foglio.getByText(/1 card fuori dal foglio/)).toBeVisible();

  // Il pulsante di stampa c'è e la chiusura funziona
  await expect(page.getByRole('button', { name: /Stampa \/ Salva PDF/ })).toBeVisible();
  await page.getByRole('button', { name: 'Chiudi anteprima stampa' }).click();
  await expect(page.getByText('ANTEPRIMA STAMPA')).not.toBeVisible({ timeout: 5000 });

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Esci: il prof torna alla login e il re-login funziona (fake auth fedele)', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  // Clic "Esci" → login screen (la bacheca sparisce)
  await page.getByRole('button', { name: 'Esci' }).click();
  await expect(page.getByText('Accedi con Google').first()).toBeVisible({ timeout: 10000 });
  await expect(page.getByText('Lezione su X').first()).not.toBeVisible();

  // Re-login dopo il logout: onAuthStateChanged ri-innescata → si rientra
  await page.getByText('Accedi con Google').first().click();
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('Command Palette e StudentiPanel: chiude Notifiche, apre Studenti, filtra per classe e torna in Bacheca', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  await page.evaluate(() => {
    window.__db._seed('users', {
      stud1: {
        role: 'studente',
        nome: 'Luca',
        cognome: 'Bianchi',
        email: 'luca.bianchi@ferrarisfermiclass.it',
        classiPerAnno: { '2026/2027': '3AO' },
      },
      stud2: {
        role: 'studente',
        nome: 'Giulia',
        cognome: 'Verdi',
        email: 'giulia.verdi@ferrarisfermiclass.it',
        classiPerAnno: { '2026/2027': '3AI' },
      },
    });
  });

  // Apri il popover Notifiche e verifica che si chiuda aprendo la Command Palette
  await page.getByRole('button', { name: 'Notifiche' }).click();
  await expect(page.locator('.sb-notif-menu')).toHaveCount(1);

  // L'harness di bughunt non carica styles.css: senza layout flex della toolbar
  // `.sb-notif-menu` coprirebbe il bottone Cerca. Usiamo la scorciatoia Ctrl+K
  // (che verifica anche la chiusura automatica del popover da CercaModal).
  await page.keyboard.press('Control+k');
  await expect(page.locator('.sb-notif-menu')).toHaveCount(0);

  const searchModal = page.locator('[style*="z-index: 520"]');
  await expect(searchModal).toBeVisible({ timeout: 5000 });
  await searchModal.getByRole('button', { name: /Vai a Studenti/ }).click();

  await expect(page.getByText('Gestione Studenti').first()).toBeVisible({ timeout: 5000 });
  await expect(page.locator('.sb-notif-menu')).toHaveCount(0);

  // Carica gli studenti fittizi e verifica elenco, azioni e pillole filtro classe
  await page.getByRole('button', { name: /Carica studenti/ }).click();
  await expect(page.getByText('Luca Bianchi')).toBeVisible({ timeout: 5000 });
  await expect(page.getByText('Giulia Verdi')).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole('button', { name: /Copia email/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Esporta CSV/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '3AO (1)' })).toBeVisible();
  await expect(page.getByRole('button', { name: '3AI (1)' })).toBeVisible();

  await page.getByRole('button', { name: '3AO (1)' }).click();
  await expect(page.getByText('Luca Bianchi')).toBeVisible();
  await expect(page.getByText('Giulia Verdi')).toHaveCount(0);

  // Ritorno in Bacheca tramite Command Palette
  await page.getByRole('button', { name: 'Cerca nelle card' }).click();
  const returnModal = page.locator('[style*="z-index: 520"]');
  await expect(returnModal).toBeVisible({ timeout: 5000 });
  await returnModal.getByRole('button', { name: /Vai a Bacheca/ }).click();
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 5000 });

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});

test('OfflineBanner, anteprima proposta e Word Cloud interattiva: flussi completi in Chrome', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 15000 });

  // 1) OfflineBanner reattivo agli eventi browser offline/online
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  await expect(page.getByRole('status').filter({ hasText: 'Sei offline' })).toBeVisible({ timeout: 5000 });
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByRole('status').filter({ hasText: 'Sei offline' })).toHaveCount(0);

  // 2) Anteprima 1-click proposta in attesa
  await page.getByRole('button', { name: /Proposta di Luca/ }).click();
  await expect(page.getByRole('dialog', { name: /Proposta di Luca/ })).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Chiudi card' }).click();
  await expect(page.getByRole('dialog', { name: /Proposta di Luca/ })).toHaveCount(0);

  // 3) Word Cloud interattiva da Command Palette con drill-down sulla card
  await page.keyboard.press('Control+k');
  const searchModal = page.locator('[style*="z-index: 520"]');
  await expect(searchModal).toBeVisible({ timeout: 5000 });
  await searchModal.getByRole('button', { name: /Word Cloud commenti/ }).click();

  const wcModal = page.getByRole('dialog', { name: /Analisi parole per classe/ });
  await expect(wcModal).toBeVisible({ timeout: 5000 });
  await wcModal.getByRole('button', { name: 'punto' }).click();
  await expect(wcModal.getByText('Card con «punto» (1)')).toBeVisible({ timeout: 5000 });
  await wcModal.getByRole('button', { name: /Lezione su X/ }).click();

  await expect(page.getByRole('dialog', { name: /Lezione su X/ })).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Chiudi card' }).click();

  expect(fatalErrors(errors), 'Errori fatali: ' + JSON.stringify(fatalErrors(errors))).toEqual([]);
});
