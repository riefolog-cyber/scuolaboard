// AttachmentsSection.tsx · ScuolaBoard · sezione allegati e link estratta da CardDetail
// Memoizzata per isolare l'albero allegati/preview HTML dai ri-render di scroll
// in CardDetail (activeSection) e dal tick di eventuali pannelli fratelli.
import { lazy, memo, Suspense, useEffect, useState } from 'react';
import { allegatoIcona, allegatoNome, isHtmlAllegato, urlAllegatoSicuro } from '../allegati.ts';
import { chiaveAllegato, giaCompletato, registraConsegna } from '../allegato-consegna-servizio.ts';
import { sbSafeUrl } from '../utils/format.ts';

var LazyAllegatoHtmlPreview = lazy(function () {
  return import('./AllegatoHtmlPreview.tsx');
});

interface AttachmentsSectionProps {
  c: any;
  userUid?: string;
  contenutiAllegati: Record<string, any> | null;
  cardLinks: Array<{ url: string; label?: string }>;
  consegne: Record<string, string>;
  setConsegne: (_updater: (_prev: Record<string, string>) => Record<string, string>) => void;
}

var STILE_FILE = {
  display: 'flex' as const,
  alignItems: 'center' as const,
  gap: 6,
  padding: '7px 11px',
  background: 'var(--sb-surface)',
  borderRadius: 12,
  marginBottom: 5,
  fontSize: 12.5,
  fontWeight: 600,
  textDecoration: 'none',
  border: '1px solid var(--sb-line)',
};

function AttachmentsSectionInner({
  c,
  userUid,
  contenutiAllegati,
  cardLinks,
  consegne,
  setConsegne,
}: AttachmentsSectionProps) {
  // Allegato HTML in anteprima: stato locale del componente, azzerato al cambio card.
  var [htmlPreview, setHtmlPreview] = useState<any>(null);
  var cardId = c && c.id;

  useEffect(
    function () {
      setHtmlPreview(null);
    },
    [cardId]
  );

  var allegati = (c && c.allegati) || [];
  var haAllegati = allegati.length > 0;
  var linkValidi = (cardLinks || []).filter(function (link: any) {
    return !!(link && link.url && sbSafeUrl(link.url));
  });
  var haLink = linkValidi.length > 0;

  if (!haAllegati && !haLink) return null;

  return (
    <>
      {haAllegati && (
        <div id="cd-allegati" className="cd-section" style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: 'var(--sb-text-3)',
              marginBottom: 8,
              letterSpacing: 1.2,
            }}
          >
            📎 ALLEGATI
          </div>
          {allegati.map(function (al: any, i: number) {
            var nome = allegatoNome(al, i);
            // Contenuto: `al.url` c'è nelle card salvate prima (retrocompatibilità),
            // altrimenti arriva dalla sottocollezione (allegati-card-servizio).
            var url = al.url || (contenutiAllegati && contenutiAllegati[String(al.id)]);
            // Allowlist URL: le Firestore Rules non validano `allegati`, quindi
            // un protocollo non consentito resta visibile ma inerte.
            var urlSicuro = urlAllegatoSicuro(url);
            var stileSicuro = Object.assign({}, STILE_FILE, {
              color: urlSicuro ? 'var(--sb-info-fg)' : 'var(--sb-text-3)',
            });

            if (!url) {
              var letto = contenutiAllegati !== null;
              return (
                <div
                  key={al.id || i}
                  data-testid={letto ? 'allegato-non-disponibile' : 'allegato-in-caricamento'}
                  style={stileSicuro}
                  title={letto ? 'Contenuto del file non disponibile' : 'Contenuto in caricamento'}
                >
                  {allegatoIcona(al)} {nome} {letto ? '⚠️' : '⏳'}
                </div>
              );
            }

            if (!urlSicuro) {
              return (
                <div
                  key={al.id || i}
                  data-testid="allegato-non-cliccabile"
                  title="Allegato non apribile: link non sicuro"
                  style={stileSicuro}
                >
                  {allegatoIcona(al)} {nome} 🔒
                </div>
              );
            }

            if (isHtmlAllegato(al)) {
              if (giaCompletato(consegne, chiaveAllegato(c.id, i))) {
                return (
                  <div
                    key={al.id || i}
                    data-testid="allegato-gia-completato"
                    title="Già completato: non si riapre"
                    style={Object.assign({}, STILE_FILE, {
                      color: 'var(--sb-text-3)',
                      borderColor: 'var(--sb-line)',
                      opacity: 0.85,
                    })}
                  >
                    {allegatoIcona(al)} {nome} <span style={{ color: 'var(--sb-success-fg)' }}>✓ completato</span>
                  </div>
                );
              }
              return (
                <div key={al.id || i} data-testid="riga-allegato-html" style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    onClick={function () {
                      // Si passa una copia con l'url risolto per AllegatoHtmlPreview.
                      setHtmlPreview({ al: Object.assign({}, al, { url: url }), i: i });
                    }}
                    style={Object.assign({}, stileSicuro, {
                      flex: 1,
                      minWidth: 0,
                      cursor: 'pointer',
                      textAlign: 'left' as const,
                    })}
                  >
                    {allegatoIcona(al)} {nome}
                  </button>
                  <a
                    href={url}
                    download={nome}
                    title={'Scarica ' + nome}
                    aria-label={'Scarica ' + nome}
                    style={Object.assign({}, stileSicuro, { minWidth: 36, justifyContent: 'center' as const })}
                  >
                    ⬇
                  </a>
                </div>
              );
            }

            var isDataUrl = String(url).indexOf('data:') === 0;
            return (
              <a
                key={al.id || i}
                href={url}
                download={isDataUrl ? nome : undefined}
                target="_blank"
                rel="noopener noreferrer"
                style={stileSicuro}
              >
                {allegatoIcona(al)} {nome}
              </a>
            );
          })}

          {htmlPreview && (
            <Suspense fallback={null}>
              <LazyAllegatoHtmlPreview
                key={htmlPreview.al.id || htmlPreview.i}
                al={htmlPreview.al}
                indice={htmlPreview.i}
                onChiudi={function () {
                  setHtmlPreview(null);
                }}
                onCompletato={function () {
                  // L'allegato dichiara di essere finito. Lo registriamo per non
                  // riproporglielo (NON è un voto).
                  if (!userUid) return;
                  var chiave = chiaveAllegato(c.id, htmlPreview.i);
                  registraConsegna(userUid, chiave);
                  setConsegne(function (precedente) {
                    return Object.assign({}, precedente, { [chiave]: new Date().toISOString() });
                  });
                }}
              />
            </Suspense>
          )}
        </div>
      )}

      {haLink && (
        <div className="cd-section" style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--sb-text-3)', marginBottom: 8, letterSpacing: 1.2 }}>
            🔗 LINK
          </div>
          {linkValidi.map(function (link: any, i: number) {
            return (
              <a
                key={link.url + '-' + i}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'block',
                  color: 'var(--sb-primary-fg)',
                  fontSize: 13,
                  marginBottom: 6,
                  wordBreak: 'break-all',
                  fontWeight: 600,
                }}
              >
                {'🔗 ' + (link.label || link.url)}
              </a>
            );
          })}
        </div>
      )}
    </>
  );
}

export default memo(AttachmentsSectionInner);
