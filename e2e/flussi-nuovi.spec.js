// e2e/flussi-nuovi.spec.js — Verifica E2E dei nuovi flussi principali:
// Modelli rapidi, Command Palette (#quiz + vista Timeline), Backup/Importa JSON,
// riepilogo ripasso Quiz GDPR-safe e header mobile compatto su tema chiaro/scuro.
import { test, expect } from '@playwright/test';

const HARNESS = '/scuolaboard/e2e/harness.html';

function collectConsoleErrors(page) {
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push('PAGEERROR: ' + err.message));
  return consoleErrors;
}

function expectNoFatalErrors(consoleErrors) {
  const fatal = consoleErrors.filter((e) => !e.includes('Download the React DevTools') && !e.includes('favicon'));
  expect(fatal, 'Errori console fatali: ' + JSON.stringify(fatal)).toEqual([]);
}

test.describe('Flussi nuovi (verifica Chrome reale)', () => {
  test('Modelli rapidi in NuovaCardModal compilano titolo e testo', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });

    await page.locator('.fab-btn').click();
    await expect(page.getByText(/Modelli rapidi/i).first()).toBeVisible({ timeout: 5000 });

    const modal = page.getByRole('dialog').filter({ hasText: /MODELLI RAPIDI/i }).first();
    await modal.getByRole('button', { name: /Verifica/i }).first().click();

    await expect(modal.getByLabel('Titolo della card')).toHaveValue(/Quiz di verifica:/);
    await expect(modal.getByLabel('Testo della card')).not.toHaveValue('');

    await modal.getByRole('button', { name: 'Chiudi modale' }).click();
    expectNoFatalErrors(consoleErrors);
  });

  test('Command Palette Ctrl+K: filtro #quiz e passaggio a vista Timeline', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Cerca nelle card' });
    await expect(dialog).toBeVisible({ timeout: 5000 });

    await dialog.getByRole('button', { name: '#quiz' }).click();
    await expect(dialog.getByRole('button', { name: /Quiz sulle frazioni/ })).toBeVisible();
    await expect(dialog.getByRole('button', { name: /Lezione su X/ })).toHaveCount(0);

    // Deseleziona #quiz e passa alla vista Timeline
    await dialog.getByRole('button', { name: '#quiz' }).click();
    await dialog.getByRole('button', { name: /Passa a vista Timeline/ }).click();
    await expect(dialog).not.toBeVisible({ timeout: 5000 });
    await expect(page.locator('button[title="Timeline"]')).toHaveAttribute('aria-pressed', 'true');

    expectNoFatalErrors(consoleErrors);
  });

  test('PrintModal espone Backup/Importa JSON e QuizPanel espone Copia ripasso', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Quiz sulle frazioni').first()).toBeVisible({ timeout: 10000 });

    // Verifica PrintModal
    await page.getByRole('button', { name: 'Stampa bacheca' }).click();
    const printDialog = page.getByRole('dialog').filter({ hasText: /Backup/i }).first();
    await expect(printDialog).toBeVisible({ timeout: 5000 });
    await expect(printDialog.getByRole('button', { name: /Importa backup bacheca da JSON/i })).toBeVisible();
    await page.keyboard.press('Escape');

    // Verifica QuizPanel
    await page.getByText('Quiz sulle frazioni').first().click();
    await expect(page.getByText(/ANDAMENTO PER DOMANDA/)).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Copia riepilogo ripasso quiz' })).toBeVisible();

    expectNoFatalErrors(consoleErrors);
  });

  test('Mobile 390x844: nessun overflow orizzontale, header compatto e toggle tema', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto(HARNESS + '?css=1', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });

    const metrics = await page.evaluate(() => {
      const header = document.querySelector('.sb-header-shell');
      const rect = header ? header.getBoundingClientRect() : null;
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        headerHeight: rect ? Math.round(rect.height) : 0,
      };
    });
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
    expect(metrics.headerHeight).toBeGreaterThan(0);
    expect(metrics.headerHeight).toBeLessThanOrEqual(155);

    // Toggle tema chiaro <-> scuro (indipendente dal tema iniziale del browser)
    const initialTheme = await page.locator('html').getAttribute('data-theme');
    const toggleBtn = page.getByRole('button', { name: /Passa a tema (chiaro|scuro)/i });
    await toggleBtn.click();
    const expectedAfter = initialTheme === 'light' ? 'dark' : 'light';
    await expect(page.locator('html')).toHaveAttribute('data-theme', expectedAfter);
    await toggleBtn.click();

    expectNoFatalErrors(consoleErrors);
  });

  test('StudentiPanel: omonimi disambiguati, sorteggio senza ripetizioni e export disabilitati su ricerca vuota', async ({
    page,
  }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });

    await page.evaluate(async () => {
      await window.__db.collection('users').doc('st1').set({
        uid: 'st1',
        role: 'studente',
        nome: 'Luca',
        cognome: 'Bianchi',
        email: 'luca.bianchi@ferrarisfermiclass.it',
        classe: '3AO',
        classiPerAnno: { '2026/2027': '3AO' },
      });
      await window.__db.collection('users').doc('st2').set({
        uid: 'st2',
        role: 'studente',
        nome: 'Luca',
        cognome: 'Rossi',
        email: 'luca.rossi@ferrarisfermiclass.it',
        classe: '3AI',
        classiPerAnno: { '2026/2027': '3AI' },
      });
    });

    await page.getByRole('button', { name: 'Gestione studenti' }).click();
    await expect(page.getByText(/Gestione Studenti/)).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: /Carica studenti/ }).click();

    await expect(page.getByLabel('Assegna classe a Luca Bianchi')).toBeVisible({ timeout: 5000 });
    await expect(page.getByLabel('Assegna classe a Luca Rossi')).toBeVisible();

    await page.getByRole('button', { name: 'Estrai studente a sorte' }).click();
    await expect(page.getByText('Estratti 1/2')).toBeVisible();
    await page.getByRole('button', { name: 'Estrai studente a sorte' }).click();
    await expect(page.getByText('Estratti 2/2')).toBeVisible();
    await page.getByRole('button', { name: 'Reset giro sorteggio' }).click();
    await expect(page.getByText('Estratti 0/2')).toBeVisible();

    await page.getByRole('button', { name: 'Genera gruppi casuali' }).click();
    await expect(page.getByTestId('gruppi-generati')).toBeVisible();
    await expect(page.getByText(/Gruppo 1/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copia gruppi negli appunti' })).toBeVisible();

    await page.getByLabel('Filtra studenti').fill('nessun-risultato-xyz');
    await expect(page.getByRole('button', { name: /Copia email/ })).toBeDisabled();
    await expect(page.getByRole('button', { name: /Esporta CSV/ })).toBeDisabled();

    expectNoFatalErrors(consoleErrors);
  });

  test('AnalisiAIPanel: navigazione, cambio ambito e pulsante avvio abilitato', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: 'Analisi AI' }).click();
    await expect(page.getByText('Analisi AI della bacheca')).toBeVisible({ timeout: 5000 });

    const select = page.getByLabel('Tipo di analisi AI');
    await select.selectOption('suddivisa');
    await expect(select).toHaveValue('suddivisa');
    await expect(page.getByRole('button', { name: /Avvia analisi AI/ })).toBeEnabled();

    expectNoFatalErrors(consoleErrors);
  });

  test('CardDetail navigazione ←/→ e ScorciatoieModal aggiornata', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Quiz sulle frazioni').first()).toBeVisible({ timeout: 5000 });

    await page.getByText('Lezione su X').first().click();
    const prevBtn = page.getByRole('button', { name: 'Card precedente' });
    const nextBtn = page.getByRole('button', { name: 'Card successiva' });
    await expect(prevBtn).toBeVisible({ timeout: 5000 });
    await expect(nextBtn).toBeVisible();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 5000 });
    const titleBefore = await dialog.getAttribute('aria-label');
    const counter = page.getByText(/^\d+\/\d+$/).first();
    await expect(counter).toHaveText('1/3');

    await page.keyboard.press('ArrowRight');
    await expect(dialog).not.toHaveAttribute('aria-label', titleBefore || '');
    await expect(counter).toHaveText('2/3');
    await page.keyboard.press('ArrowLeft');
    await expect(counter).toHaveText('1/3');

    await page.keyboard.press('Escape');
    await expect(prevBtn).toBeHidden({ timeout: 5000 });

    await page.keyboard.press('?');
    await expect(page.getByText('⌨️ Scorciatoie da tastiera')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('←')).toBeVisible();
    await expect(page.getByText('→')).toBeVisible();
    await expect(page.getByText('Spazio')).toBeVisible();
    await expect(page.getByText('#nota')).toBeVisible();
    await expect(page.getByText('#quiz')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText('⌨️ Scorciatoie da tastiera')).toBeHidden({ timeout: 5000 });

    expectNoFatalErrors(consoleErrors);
  });

  test('WordCloudModal export .md e AiQuizGenModal tramite ModalShell', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });

    await page.keyboard.press('Control+k');
    const searchModal = page.locator('[style*="z-index: 520"]');
    await expect(searchModal).toBeVisible({ timeout: 5000 });
    await searchModal.getByRole('button', { name: /Word Cloud commenti/ }).click();

    const wcModal = page.getByRole('dialog', { name: /Analisi parole per classe/ });
    await expect(wcModal).toBeVisible({ timeout: 5000 });
    await expect(wcModal.getByRole('button', { name: /Copia parole/ })).toBeVisible();
    await expect(wcModal.getByRole('button', { name: 'Esporta analisi parole in Markdown' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(wcModal).toBeHidden({ timeout: 5000 });

    await page.locator('.fab-btn').click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: /Quiz/i }).first().click();
    await page.getByRole('button', { name: /Genera con AI/ }).click();
    const aiDialog = page.getByRole('dialog', { name: 'Genera quiz con AI' });
    await expect(aiDialog).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await expect(aiDialog).toBeHidden({ timeout: 5000 });
    await page.keyboard.press('Escape');

    expectNoFatalErrors(consoleErrors);
  });

  test('Filtro rapido Nuove: contatore, attivazione dopo apertura card e reset', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Quiz sulle frazioni').first()).toBeVisible({ timeout: 5000 });

    const btnNuove = page.getByRole('button', { name: 'Filtra solo card nuove' });
    await expect(btnNuove).toBeVisible();
    await expect(btnNuove).toHaveAttribute('aria-pressed', 'false');
    await expect(btnNuove).toContainText('3');

    // Apre e chiude la card: viene marcata come letta e il contatore scende da 3 a 2
    await page.getByText('Lezione su X').first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden({ timeout: 5000 });
    await expect(btnNuove).toContainText('2');

    // Attiva il filtro Nuove: la card già letta sparisce, restano le altre
    await btnNuove.click();
    await expect(btnNuove).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Lezione su X')).toHaveCount(0);
    await expect(page.getByText('Quiz sulle frazioni').first()).toBeVisible();

    const btnPulisci = page.getByRole('button', { name: /Pulisci/ });
    await expect(btnPulisci).toBeVisible();

    // Reset tramite "Pulisci": il filtro si disattiva e la card letta torna visibile
    await btnPulisci.click();
    await expect(btnNuove).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText('Lezione su X').first()).toBeVisible();

    expectNoFatalErrors(consoleErrors);
  });

  test('Modalità Proiezione LIM GDPR-safe: nasconde commenti/nomi, A+, ←/→ ed Escape', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });

    await page.getByText('Lezione su X').first().click();
    const detailDialog = page.getByRole('dialog');
    await expect(detailDialog).toBeVisible({ timeout: 5000 });
    await expect(detailDialog).toContainText('Luca Bianchi');

    await detailDialog.getByRole('button', { name: 'Proietta card su LIM' }).click();
    const limDialog = page.getByRole('dialog', { name: /Proiezione LIM:/ });
    await expect(limDialog).toBeVisible({ timeout: 5000 });
    await expect(limDialog).toContainText('MODALITÀ LIM · PRIVACY ATTIVA');
    await expect(limDialog).not.toContainText('Luca Bianchi');
    await expect(limDialog).not.toContainText('Non ho capito il punto 2');

    await limDialog.getByRole('button', { name: 'Ingrandisci testo LIM' }).click();
    await expect(limDialog.getByTestId('lim-scale-pct')).toHaveText('120%');

    const counter = limDialog.getByTestId('lim-counter');
    await expect(counter).toHaveText('1/3');
    await page.keyboard.press('ArrowRight');
    await expect(counter).toHaveText('2/3');

    // Escape chiude solo l'overlay LIM lasciando aperta la CardDetail sottostante
    await page.keyboard.press('Escape');
    await expect(limDialog).toBeHidden({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Proietta card su LIM' })).toBeVisible();

    await page.keyboard.press('Escape');
    expectNoFatalErrors(consoleErrors);
  });

  test('Segnalibri personali Da rileggere: salvataggio da CardDetail, filtro rapido e reset', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Lezione su X').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Quiz sulle frazioni').first()).toBeVisible({ timeout: 5000 });

    await page.getByText('Lezione su X').first().click();
    const detail = page.getByRole('dialog');
    await expect(detail).toBeVisible({ timeout: 5000 });
    await detail.getByRole('button', { name: 'Segna da rileggere' }).click();
    await expect(detail.getByRole('button', { name: 'Rimuovi da rileggere' })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(detail).toBeHidden({ timeout: 5000 });

    const btnSalvate = page.getByRole('button', { name: 'Filtra card da rileggere' });
    await expect(btnSalvate).toBeVisible();
    await expect(btnSalvate).toContainText('1');
    await btnSalvate.click();
    await expect(btnSalvate).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Lezione su X').first()).toBeVisible();
    await expect(page.getByText('Quiz sulle frazioni')).toHaveCount(0);

    await page.getByRole('button', { name: /Pulisci/ }).click();
    await expect(btnSalvate).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText('Quiz sulle frazioni').first()).toBeVisible();

    expectNoFatalErrors(consoleErrors);
  });

  test('Piano della settimana in PrintModal: switch 7/14 giorni e copia per registro', async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto(HARNESS + '?a11y=1', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Card con scadenza').first()).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: /Stampa/i }).click();
    const dialog = page.getByRole('dialog', { name: 'Anteprima stampa' });
    await expect(dialog).toBeVisible({ timeout: 5000 });

    const piano = dialog.getByRole('region', { name: 'Piano della settimana' });
    await expect(piano).toBeVisible();
    await expect(piano).toContainText('PIANO DELLA SETTIMANA');
    await expect(piano).toContainText('Card con scadenza');

    const btn14 = piano.getByRole('button', { name: '14 giorni' });
    const btn7 = piano.getByRole('button', { name: '7 giorni' });
    await btn14.click();
    await expect(btn14).toHaveAttribute('aria-pressed', 'true');
    await btn7.click();
    await expect(btn7).toHaveAttribute('aria-pressed', 'true');

    await expect(piano.getByRole('button', { name: 'Copia piano della settimana per registro' })).toBeEnabled();
    await expect(piano.getByRole('button', { name: 'Scarica calendario .ics del piano della settimana' })).toBeEnabled();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden({ timeout: 5000 });
    expectNoFatalErrors(consoleErrors);
  });
});
