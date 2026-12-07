// PrivacyModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
// Esteso: mostra procedura privacy completa quando showPrivacyInfo è attivo
import { salvaConsenso } from '../consensi-servizio.ts';

var SB = window.SB || {};

function PrivacyModal(props: any) {
  var isInfo = props.showPrivacyInfo;
  var isOpen = props.showPrivacy || isInfo;

  if (!isOpen) return null;

  // Modal "Prima di iniziare" — prima accettazione
  if (!isInfo) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: 'var(--sb-overlay-bg)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 500,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-consent-title"
          style={{
            background: 'var(--sb-dialog-bg)',
            border: '1px solid var(--sb-line-strong)',
            borderRadius: 20,
            padding: 28,
            maxWidth: 440,
            width: '100%',
            boxShadow: 'var(--sb-menu-shadow)',
          }}
          onClick={function (e: any) {
            e.stopPropagation();
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: 16 }}>
            <div style={{ fontSize: 44, marginBottom: 8 }}>🔒</div>
            <div id="privacy-consent-title" style={{ fontWeight: 900, color: 'var(--sb-text-1)', fontSize: 18, marginBottom: 4 }}>
              Prima di iniziare
            </div>
            <div style={{ fontSize: 12, color: 'var(--sb-text-3)', lineHeight: 1.6 }}>
              Questa bacheca è uno strumento didattico del tuo insegnante.
            </div>
          </div>
          <button
            onClick={function () {
              try {
                if (props.user && props.user.uid) SB.LS.privacy.set(props.user.uid);
              } catch (e) {}
              // L'accettazione non resta solo in questo browser: la prova
              // durevole va in consensi/{uid} (vedi consensi-servizio.ts).
              if (props.user && props.user.uid) salvaConsenso(props.user.uid).catch(function () {});
              props.setShowPrivacy(false);
            }}
            style={{
              width: '100%',
              padding: 13,
              background: 'var(--sb-accent-grad)',
              color: '#fff',
              border: 'none',
              borderRadius: 12,
              fontSize: 14,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ✓ Ho capito, accetto
          </button>
        </div>
      </div>
    );
  }

  // Modal informativa privacy — spiegazione procedura AI
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--sb-overlay-bg)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
      onClick={function () {
        props.setShowPrivacyInfo(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-info-title"
        style={{
          background: 'var(--sb-dialog-bg)',
          border: '1px solid var(--sb-line-strong)',
          borderRadius: 20,
          padding: '28px 24px',
          maxWidth: 520,
          width: '100%',
          maxHeight: '85vh',
          overflowY: 'auto',
          boxShadow: 'var(--sb-menu-shadow)',
        }}
        onClick={function (e: any) {
          e.stopPropagation();
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>🛡️</div>
          <div id="privacy-info-title" style={{ fontWeight: 900, color: 'var(--sb-text-1)', fontSize: 18, marginBottom: 4 }}>
            La tua privacy è protetta
          </div>
          <div style={{ fontSize: 12, color: 'var(--sb-text-3)' }}>Come ScuolaBoard tutela i dati degli studenti</div>
        </div>

        <div style={infoCardStyle}>
          <div style={infoStepStyle}>
            <span
              style={{
                background: 'var(--c-primary, #6366f1)',
                color: '#fff',
                borderRadius: 8,
                padding: '2px 8px',
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              1
            </span>
            <span style={{ fontWeight: 700, color: 'var(--sb-primary-fg)' }}>Anonimizzazione automatica</span>
          </div>
          <p style={infoTextStyle}>
            Prima di inviare i contenuti all&apos;IA, i nomi degli studenti vengono automaticamente sostituiti con
            identificativi fittizi (Studente 1, Studente 2…); anche email, codici fiscali, IBAN e numeri di telefono
            diventano segnaposto. L&apos;IA esterna non sa mai chi ha scritto cosa.
          </p>
        </div>

        <div style={infoCardStyle}>
          <div style={infoStepStyle}>
            <span
              style={{
                background: '#8b5cf6',
                color: '#fff',
                borderRadius: 8,
                padding: '2px 8px',
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              2
            </span>
            <span style={{ fontWeight: 700, color: 'var(--sb-primary-fg)' }}>Trasparenza totale</span>
          </div>
          <p style={infoTextStyle}>
            Ogni contenuto generato dall&apos;IA è contrassegnato dal badge &quot;Supporto IA – revisionato dal docente&quot;. Saprai
            sempre quando un contenuto è stato prodotto con supporto artificiale.
          </p>
        </div>

        <div style={infoCardStyle}>
          <div style={infoStepStyle}>
            <span
              style={{
                background: '#a855f7',
                color: '#fff',
                borderRadius: 8,
                padding: '2px 8px',
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              3
            </span>
            <span style={{ fontWeight: 700, color: 'var(--sb-primary-fg)' }}>Controllo umano</span>
          </div>
          <p style={infoTextStyle}>
            Nessuna valutazione è mai automatica. I quiz generati dall&apos;IA sono sempre bozze che il docente revisiona
            prima di pubblicare. L&apos;IA supporta, il docente decide.
          </p>
        </div>

        <div style={infoCardStyle}>
          <div style={infoStepStyle}>
            <span
              style={{
                background: '#ec4899',
                color: '#fff',
                borderRadius: 8,
                padding: '2px 8px',
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              4
            </span>
            <span style={{ fontWeight: 700, color: 'var(--sb-primary-fg)' }}>Dati mai esposti</span>
          </div>
          <p style={infoTextStyle}>
            Le credenziali dei modelli IA non sono mai nel browser: le chiamate passano da un proxy
            sicuro che le custodisce e che verifica che chi chiama sia un docente. Nel browser
            non ci sono i dati del modello, ma solo l&apos;identificatore pubblico del progetto
            Firebase, che da solo non permette di leggere o scrivere dati senza le regole del
            database.
          </p>
        </div>

        <div style={infoCardStyle}>
          <div style={infoStepStyle}>
            <span
              style={{
                background: '#0ea5e9',
                color: '#fff',
                borderRadius: 8,
                padding: '2px 8px',
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              i
            </span>
            <span style={{ fontWeight: 700, color: 'var(--sb-primary-fg)' }}>Informativa essenziale (art. 13 GDPR)</span>
          </div>
          {INFORMATIVA.map(function (riga: any) {
            return (
              <p key={riga.titolo} style={{ ...infoTextStyle, marginBottom: 8 }}>
                <strong style={{ color: 'var(--sb-primary-fg)' }}>{riga.titolo}: </strong>
                {riga.testo}
              </p>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 16,
            padding: '10px 14px',
            background: 'var(--sb-primary-soft-bg)',
            border: '1px solid var(--sb-primary-soft-border)',
            borderRadius: 10,
            fontSize: 11,
            color: 'var(--sb-text-2)',
            lineHeight: 1.5,
          }}
        >
          Conforme al Regolamento IA d&apos;Istituto, AI Act (Art. 50) e GDPR (Art. 4 par. 5). Per maggiori dettagli,
          consulta l&apos;Informativa Privacy d&apos;Istituto.
        </div>

        <button
          onClick={function () {
            props.setShowPrivacyInfo(false);
          }}
          style={{
            width: '100%',
            marginTop: 16,
            padding: 12,
            background: 'var(--sb-accent-grad)',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          ✕ Chiudi
        </button>
      </div>
    </div>
  );
}

var INFORMATIVA = [
  {
    titolo: 'Titolare',
    testo: `l'Istituto scolastico. I recapiti e il Responsabile della protezione dei dati (DPO) sono quelli dell'Informativa d'Istituto, di cui questa scheda è una sintesi.`,
  },
  {
    titolo: 'Dati trattati',
    testo: `nome e email dell'account Google istituzionale, classe, card e commenti, risposte ai quiz con il punteggio, ammonizioni e quali card sono già state viste. Non si chiedono dati sanitari né giudiziari.`,
  },
  {
    titolo: 'Finalità e base giuridica',
    testo: `svolgimento dell'attività didattica (art. 6.1.e GDPR, compito di interesse pubblico dell'Istituto). Le funzioni di supporto IA non assegnano voti: ogni contenuto è rivisto dal docente.`,
  },
  {
    titolo: 'Destinatari',
    testo: `Google Firebase (database e hosting), Cloudflare (proxy delle chiamate IA) e Groq (modello linguistico). All'IA arrivano solo testi pseudonimizzati: nomi, email, codici fiscali, IBAN e telefoni diventano segnaposto prima dell'invio.`,
  },
  {
    titolo: "Trasferimenti fuori dall'UE",
    testo: `possibili per i fornitori elencati sopra; le garanzie applicate (clausole contrattuali standard e accordi sul trattamento) sono descritte nell'Informativa d'Istituto.`,
  },
  {
    titolo: 'Conservazione',
    testo: `i contenuti restano per l'anno scolastico e negli anni successivi come archivio storico della classe, finché non ne viene chiesta la cancellazione.`,
  },
  {
    titolo: 'Diritti',
    testo: `accesso, rettifica, cancellazione, limitazione, opposizione e portabilità (artt. 15-21 GDPR). Ci si rivolge al Titolare o al DPO dell'Istituto e, se non si ottiene risposta, al Garante per la protezione dei dati personali.`,
  },
];

var infoCardStyle: any = {
  background: 'var(--sb-surface)',
  border: '1px solid var(--sb-line)',
  borderRadius: 12,
  padding: '12px 14px',
  marginBottom: 10,
};
var infoStepStyle: any = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  marginBottom: 6,
};
var infoTextStyle: any = {
  fontSize: 12,
  color: 'var(--sb-text-2)',
  lineHeight: 1.6,
  margin: 0,
};

export default PrivacyModal;
