// AllegatoHtmlPreview.tsx · ScuolaBoard · anteprima degli allegati .html/.htm
//
// Sicurezza: la preview è un iframe SABBIATO. `allow-scripts` senza
// `allow-same-origin` è la configurazione standard per mostrare HTML non fidato:
// l'origine è opaca, quindi il file NON può leggere il DOM dell'app, i cookie,
// localStorage, IndexedDB né il token Firebase della sessione, non può navigare
// la pagina sopra e non può aprire popup. Non aggiungere mai `allow-same-origin`
// (che gli darebbe la nostra origine: stored XSS vero) né `allow-top-navigation`.
//
// allow-scripts è necessario perché i file che si allegano di solito sono
// applicazioni web, non pagine statiche: il quiz di esempio ha TUTTE le domande in
// `.question{display:none}` e le mostra solo con una funzione `init()` che aggiunge
// `.active`. Con la sandbox a zero permessi l'allegato si apriva e restava VUOTO —
// verificato con il file reale su Chrome e WebKit: 0 domande visibili su entrambi.
// Perché è accettabile: `allegati` è vietato allo studente nelle Firestore Rules e il
// pannello di caricamento è solo del docente, quindi il file lo ha scritto il
// prof stesso. Resta il limite: il file può fare richieste di rete (caricare
// risorse esterne, e in teoria tracciare chi apre) e mostrare grafica a piacere
// dentro il riquadro di anteprima.
//
// Il contenuto arriva in `srcDoc` e non in `src`: niente Blob URL da revocare e
// nessun `data:` URL navigabile. Il download è l'unico modo per portare il file
// fuori dal sandbox.
//
// ── Schermo intero e "non uscire prima della fine" ────────────────────────
// Il docente chiedeva che l'allegato si aprisse a schermo intero e che da lì non
// si potesse uscire prima di aver finito. Sono due richieste che hanno limiti
// DIVERSI, ed è importante dirli perché la differenza è fra comodità e sicurezza:
//
//  · lo SCHERMO INTERO è un OVERLAY NOSTRO, non il fullscreen del browser. Motivo:
//    con `requestFullscreen()` ESC esce sempre (è il tasto che il browser si
//    riserva, nessuna API lo trattiene) e la funzione non esiste su iPhone
//    Safari. L'overlay copre la pagina e funziona su ogni motore;
//  · NON USCIRE NON È UN VINCOLO. ESC chiede una conferma finché il quiz non è
//    consegnato: si esce per decisione, non premendo un tasto per errore. Sopra
//    l'overlay restano la X del browser, il tasto indietro del telefono, il
//    ricaricamento dal menu e la chiusura della scheda: li gestisce il browser e
//    non c'è modo di intercettarli. Promettere "non si può uscire" sarebbe falso;
//  · «non ripeterlo» vale dentro l'app: si registra che lo studente ha finito e
//    non glielo riproponiamo. Fuori dall'app il file resta scaricabile: è un file.
//
// La consegna la segnala il FILE con `postMessage({sb:'allegato-completato'})`,
// l'unico canale che ha a disposizione: è a origine opaca, quindi non può
// scrivere su Firestore né essere autenticato (uno studente può inviare quel
// messaggio a mano). Per questo la registrazione è "lo studente dice di aver
// finito" e NON un voto: serve solo a non riproporgli l'allegato.

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { allegatoNome, htmlSrcDoc, ospitiDiRisorse, risorseEsterneHtml, urlAllegatoSicuro, verificaRisorseEsterne } from '../allegati.ts';
import { isMessaggioAllegatoCompletato } from '../allegato-consegna.ts';

function AllegatoHtmlPreview({ al, indice, onChiudi, onCompletato }: any) {
  var iframeRef = useRef<HTMLIFrameElement | null>(null);
  var nome = allegatoNome(al, indice);
  var scaricabile = urlAllegatoSicuro(al.url);
  // Si decodifica una volta sola: serve sia all'iframe sia al controllo CDN qui sotto.
  var doc = htmlSrcDoc(al);
  // Avviso CDN SOLO se le librerie non si caricano davvero: lo si misura dalla
  // pagina (fetch no-cors verso gli stessi URL del file), non si indovina dalla
  // rete di chi sviluppa. `null` = verifica in corso: niente avviso finché non
  // si sa, così a casa (dove tutto arriva) non compare nessun falso allarme.
  var [bloccati, setBloccati] = useState<string[] | null>(function () {
    return risorseEsterneHtml(doc).length ? null : [];
  });
  useEffect(
    function () {
      var urls = risorseEsterneHtml(doc);
      // L'allegato aperto può cambiare senza rimontare il componente: azzera lo
      // stato transitorio del file precedente (bloccati, fullscreen, completamento).
      setPienoSchermo(false);
      setCompletato(false);
      setChiediConferma(false);
      if (!urls.length) {
        setBloccati([]);
        return;
      }
      setBloccati(null);
      var annullato = false;
      verificaRisorseEsterne(urls).then(
        function (ko) {
          if (!annullato) setBloccati(ko);
        },
        function () {
          if (!annullato) setBloccati([]);
        }
      );
      return function () {
        annullato = true;
      };
    },
    [doc]
  );
  var ospiti = ospitiDiRisorse(bloccati || []);
  var [pienoSchermo, setPienoSchermo] = useState(false);
  var [completato, setCompletato] = useState(false);
  var [chiediConferma, setChiediConferma] = useState(false);

  // Il file consegna il quiz con un postMessage. Non è autenticabile (origine
  // opaca) ma è l'unico modo che ha di dirlo, e serve a una cosa sola: sapere
  // che non gli riproponiamo l'allegato.
  useEffect(function () {
    function suMessaggio(e: any) {
      if (iframeRef.current && iframeRef.current.contentWindow && e && e.source && e.source !== iframeRef.current.contentWindow) {
        return;
      }
      if (!isMessaggioAllegatoCompletato(e && e.data)) return;
      setCompletato(true);
      if (onCompletato) onCompletato();
    }
    window.addEventListener('message', suMessaggio);
    return function () {
      window.removeEventListener('message', suMessaggio);
    };
  }, [onCompletato]);

  // ── ESC ────────────────────────────────────────────────────────────────
  // Prima usavamo `requestFullscreen()`, che è sbagliato per due motivi:
  //
  //  1. su iPhone Safari NON ESISTE: il pulsante non faceva nulla, in
  //     silenzio, proprio sugli studenti che lo useranno di più;
  //  2. ESC esce SEMPRE dal fullscreen del browser e nessuna API lo impedisce.
  //
  // Con l'overlay nostro ESC è un tasto come un altro, quindi lo intercettiamo.
  //
  // NON lo blocchiamo secco: se il file è rotto e non consegna mai, lo studente
  // resterebbe intrappolato in una pagina da cui non può uscire. ESC chiede una
  // conferma: esce chi vuole uscire, ma non per errore con un dito. È la
  // differenza fra «non esce per caso» e «non può uscire», e la seconda è una
  // gabbia, non un quiz.
  useEffect(function () {
    function suTasto(e: any) {
      if (e.key !== 'Escape') return;
      if (!pienoSchermo) return;
      // FASE DI CATTURA (`true`): gira PRIMA di tutti gli ascoltatori in
      // bubbling. Serve davvero, non per robustezza: `AppProvider` ha un
      // gestore ESC globale che chiude la card, registrato al mount quindi
      // prima del nostro, e in bubbling chiudeva l'intera anteprima senza
      // passare dalla conferma — cioè ESC usciva comunque, che era
      // esattamente il difetto da eliminare. Qui l'overlay incrocia il
      // tasto, lo trattiene e ferma gli altri ascoltatori.
      e.preventDefault();
      e.stopImmediatePropagation();
      if (completato) esci();
      else setChiediConferma(true);
    }
    document.addEventListener('keydown', suTasto, true);
    return function () {
      document.removeEventListener('keydown', suTasto, true);
    };
  }, [pienoSchermo, completato]);

  function esci() {
    setPienoSchermo(false);
    setChiediConferma(false);
    onChiudi();
  }

  // Il contenuto è identico in anteprima e a schermo intero: cambia solo il
  // contenitore che lo ospita.
  var contenuto = (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 10px',
          borderBottom: '1px solid var(--sb-line)',
          flexShrink: 0,
          background: 'var(--sb-surface-2)',
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--sb-text-1)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            🌐 {nome}
          </div>
          <div style={{ fontSize: 10, color: 'var(--sb-text-3)' }}>
            Isolato in una sandbox: il file non può leggere i dati dell&apos;app né la tua sessione.
          </div>
        </div>
        {scaricabile ? (
          <a
            href={al.url}
            download={nome}
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--sb-info-fg)',
              textDecoration: 'none',
              padding: '4px 10px',
              border: '1px solid var(--sb-info-soft-border)',
              borderRadius: 6,
              whiteSpace: 'nowrap',
            }}
          >
            ⬇ Scarica
          </a>
        ) : (
          <span style={{ fontSize: 11, color: 'var(--sb-text-3)', whiteSpace: 'nowrap' }}>
            🔒 non scaricabile
          </span>
        )}
        <button
          type="button"
          aria-label={pienoSchermo ? 'Esci da schermo intero' : 'Apri a schermo intero'}
          title={pienoSchermo ? 'Esci da schermo intero' : 'Apri a schermo intero'}
          onClick={function () {
            if (pienoSchermo) {
              if (completato) esci();
              else setChiediConferma(true);
            } else {
              setPienoSchermo(true);
            }
          }}
          style={{
            background: pienoSchermo ? 'var(--sb-info-soft-bg)' : 'var(--sb-btn-soft-bg)',
            color: pienoSchermo ? 'var(--sb-info-fg)' : 'var(--sb-text-2)',
            border: '1px solid ' + (pienoSchermo ? 'var(--sb-info-soft-border)' : 'var(--sb-btn-soft-border)'),
            borderRadius: 6,
            width: 26,
            height: 26,
            cursor: 'pointer',
            fontSize: 12,
            flexShrink: 0,
          }}
        >
          {pienoSchermo ? '⤡' : '⛶'}
        </button>
        {pienoSchermo ? null : (
          <button
            type="button"
            aria-label="Chiudi anteprima"
            onClick={function () {
              onChiudi();
            }}
            style={{
              background: 'var(--sb-btn-soft-bg)',
              color: 'var(--sb-text-2)',
              border: '1px solid var(--sb-btn-soft-border)',
              borderRadius: 6,
              width: 24,
              height: 24,
              cursor: 'pointer',
              fontSize: 14,
              flexShrink: 0,
            }}
          >
            ×
          </button>
        )}
      </div>

      {pienoSchermo ? (
        <div
          data-testid="anteprima-fullscreen-avviso"
          style={{
            padding: '7px 12px',
            fontSize: 11.5,
            color: 'var(--sb-warn-fg)',
            background: 'var(--sb-warn-soft-bg)',
            borderBottom: '1px solid var(--sb-warn-soft-border)',
            lineHeight: 1.5,
            flexShrink: 0,
          }}
        >
          {completato
            ? 'Quiz consegnato. Puoi tornare alla bacheca quando vuoi, con il tasto Esc o con il pulsante in alto a destra.'
            : 'A schermo intero. Esc chiederà conferma prima di farti uscire, finché il quiz non è consegnato.'}
        </div>
      ) : null}

      {ospiti.length ? (
        <div
          data-testid="avviso-cdn"
          style={{
            padding: '7px 10px',
            fontSize: 11,
            lineHeight: 1.5,
            color: 'var(--sb-warn-fg)',
            background: 'var(--sb-warn-soft-bg)',
            borderBottom: '1px solid var(--sb-warn-soft-border)',
            flexShrink: 0,
          }}
        >
          🌐 Questo file carica librerie online da {ospiti.join(', ')}, ma da questa rete non si caricano: premi ⬇ Scarica
          e apri il file nel browser dove queste librerie arrivano.
        </div>
      ) : null}

      <iframe
        ref={iframeRef}
        title={'Anteprima di ' + nome}
        // allow-scripts serve (i file allegati sono app web: senza script restano
        // vuoti). NON aggiungere allow-same-origin: darebbe al file la nostra origine
        // e con il DOM dell'app, la sessione Firebase di chi guarda. Vedi l'intestazione.
        sandbox="allow-scripts"
        srcDoc={doc}
        referrerPolicy="no-referrer"
        // Altezza maggiorata e proporzionale: i file allegati sono pagine lunghe
        // (il quiz di esempio ha 12 domande) e 320px fissi rendevano l'anteprima
        // inutilizzabile su telefono, costringendo a scorrere dentro un riquadro
        // strettissimo. 62vh con min/max: comodo su desktop, leggibile su mobile.
        style={{
          width: '100%',
          height: '62vh',
          minHeight: 360,
          maxHeight: 620,
          // Nell'overlay l'iframe prende tutto lo spazio che resta sotto la
          // barra: con l'altezza fissa sopra resterebbe una striscia in cima a
          // una pagina nera, cioè sembrerebbe un caricamento rotto.
          ...(pienoSchermo ? { height: 'auto', flex: '1 1 auto', minHeight: 0, maxHeight: 'none' } : {}),
          border: 'none',
          background: '#fff',
          display: 'block',
        }}
      />

      {chiediConferma ? (
        <div
          data-testid="anteprima-conferma-uscita"
          role="dialog"
          aria-modal="true"
          aria-label="Conferma uscita"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2147483100,
            background: 'var(--sb-overlay-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            style={{
              background: 'var(--sb-dialog-bg)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid var(--sb-line-strong)',
              borderRadius: 22,
              padding: '22px 22px 18px',
              maxWidth: 380,
              boxShadow: 'var(--sb-menu-shadow)',
            }}
          >
            <div style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--sb-text-1)', marginBottom: 8 }}>
              Uscire senza consegnare?
            </div>
            <div style={{ fontSize: 13, color: 'var(--sb-text-2)', lineHeight: 1.6, marginBottom: 18 }}>
              L&apos;allegato non ha comunicato la fine del quiz. Se esci ora, non lo vedrai più in questa card.
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={function () {
                  setChiediConferma(false);
                }}
                style={{
                  font: 'inherit',
                  fontSize: 13,
                  padding: '9px 16px',
                  borderRadius: 6,
                  border: '1px solid var(--sb-btn-soft-border)',
                  background: 'var(--sb-btn-soft-bg)',
                  color: 'var(--sb-text-2)',
                  cursor: 'pointer',
                }}
              >
                Resta nel quiz
              </button>
              <button
                type="button"
                onClick={function () {
                  esci();
                }}
                style={{
                  font: 'inherit',
                  fontSize: 13,
                  fontWeight: 650,
                  padding: '9px 16px',
                  borderRadius: 6,
                  border: 'none',
                  background: '#b91c1c',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                Esci comunque
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );

  // ── Schermo intero: montato con un PORTAL su document.body ───────────────
  // Non basta `position: fixed` qui dentro: questa preview vive dentro la
  // modale della card, e `.modal-inner` ha `max-width: 560px` più una
  // `animation: slideup` che muove `transform`. Un antenato con `transform`
  // (anche quello di un'animazione) diventa il riferimento di `position: fixed`
  // dei suoi figli: l'overlay restava largo quanto la modale e sembrava una
  // anteprima da cellulare, nonostante `inset: 0`.
  //
  // Il portal monta l'overlay direttamente su `document.body`, fuori da quella
  // catena: copre davvero tutta la finestra, su un portatile quanto schermo.
  if (pienoSchermo && typeof document !== 'undefined') {
    return createPortal(
      <div
        data-testid="anteprima-html"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 2147483000,
          background: '#fff',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {contenuto}
      </div>,
      document.body
    );
  }

  return (
    <div
      data-testid="anteprima-html"
      style={{
        marginTop: 8,
        marginBottom: 10,
        border: '1px solid var(--sb-info-soft-border)',
        borderRadius: 16,
        overflow: 'hidden',
        background: 'var(--sb-surface)',
      }}
    >
      {contenuto}
    </div>
  );
}
export default AllegatoHtmlPreview;