// BachecaHero.tsx · ScuolaBoard · Bento Command Hero (identità classe, stato LIVE, sigilli e KPI interattive)
import { memo } from 'react';
import { etichettaSospesi } from './avvisi-classe.ts';
import { plurale } from './utils/format.ts';
import { IconGuida, IconScudo } from './ui/HeaderIcons.tsx';

function BachecaHeroBase({ $, nonProposteCount, counts, qfStato, setQfStato }: any) {
  return (
    <div style={{ padding: '8px 18px 0' }}>
      <div style={{ maxWidth: 1500, margin: '0 auto' }}>
        <div className="sb-bento-hero">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0, flex: '1 1 260px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <h1 className="sb-hero-title">
                {$.filterClasse && $.filterClasse !== 'tutte' ? 'Classe ' + $.filterClasse : 'Bacheca della classe'}
              </h1>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: 'var(--sb-primary-fg)',
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                }}
              >
                {'A.S. ' + $.annoScolastico}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <div className="sb-live-pill">
                <span
                  className="pulse"
                  style={{ width: 7, height: 7, background: '#10b981', borderRadius: '50%', display: 'inline-block' }}
                />
                <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.6, color: 'var(--sb-live-fg)' }}>
                  LIVE
                </span>
                <span style={{ fontSize: 10, color: 'var(--sb-live-sep)' }}>·</span>
                <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--sb-live-meta)' }}>
                  {nonProposteCount + ' card'}
                </span>
                <span style={{ fontSize: 10, color: 'var(--sb-live-sep)' }}>·</span>
                <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--sb-live-meta)' }}>
                  {plurale($.totC || 0, 'commento', 'commenti')}
                </span>
              </div>

              {$.isProf && !$.simulaSt && $.proposte.length > 0 && (
                <span
                  style={{
                    background: 'var(--sb-danger-soft-bg)',
                    color: 'var(--sb-danger-fg)',
                    borderRadius: 6,
                    padding: '1px 8px',
                    fontSize: 10.5,
                    fontWeight: 800,
                    border: '1px solid var(--sb-danger-soft-border)',
                  }}
                >
                  {'⏳ ' + $.proposte.length + ' in attesa'}
                </span>
              )}

              {$.isProf && !$.simulaSt && $.annunciSospesi.length > 0 && (
                <span
                  className="annunci-sospesi"
                  title="La classe non ha ricevuto l'annuncio di queste card"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'var(--sb-warn-soft-bg)',
                    color: 'var(--sb-warn-fg)',
                    borderRadius: 6,
                    padding: '1px 4px 1px 8px',
                    fontSize: 10.5,
                    fontWeight: 800,
                    border: '1px solid var(--sb-warn-soft-border)',
                  }}
                >
                  {etichettaSospesi($.annunciSospesi.length)}
                  <button
                    type="button"
                    aria-label="Riprova tutti gli avvisi"
                    title="Riprova ora tutti gli avvisi in sospeso"
                    onClick={function () {
                      $.riprovaTuttiAnnunci();
                    }}
                    style={{
                      border: 'none',
                      background: 'rgba(245,158,11,.32)',
                      color: 'var(--sb-warn-btn-fg)',
                      borderRadius: 6,
                      padding: '1px 7px',
                      fontSize: 10,
                      fontWeight: 800,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    {'↻ Riprova tutti'}
                  </button>
                </span>
              )}
              <button
                type="button"
                className="guida-badge"
                onClick={function () {
                  $.setShowGuida(true);
                }}
                aria-label="Cos'è la bacheca: spiegazione e mappa del sistema"
                title="Cos'è la bacheca: spiegazione e mappa del sistema"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  background: 'var(--sb-guida-grad)',
                  border: '1px solid var(--sb-guida-border)',
                  borderRadius: 10,
                  padding: '4px 10px',
                  minHeight: 28,
                  cursor: 'pointer',
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: 'var(--sb-guida-fg)',
                  fontFamily: 'inherit',
                  lineHeight: 1.2,
                }}
              >
                <IconGuida size={14} />
                <span>Cos'è la bacheca</span>
              </button>

              <button
                type="button"
                className="privacy-badge"
                onClick={function () {
                  $.setShowPrivacyInfo(true);
                }}
                aria-label="Privacy e trasparenza: nomi anonimi, IA trasparente, dati verificati dal docente"
                title="Privacy e trasparenza: nomi anonimi, IA trasparente, dati verificati dal docente"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  background: 'var(--sb-privacy-grad)',
                  border: '1px solid var(--sb-privacy-border)',
                  borderRadius: 10,
                  padding: '4px 10px',
                  minHeight: 28,
                  cursor: 'pointer',
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: 'var(--sb-privacy-fg)',
                  fontFamily: 'inherit',
                  lineHeight: 1.2,
                }}
              >
                <IconScudo size={14} />
                <span>Privacy protetta</span>
              </button>
            </div>
          </div>

          <div className="sb-kpi-grid" role="group" aria-label="Indicatori rapidi bacheca">
            <div className="sb-kpi-tile">
              <span className="sb-kpi-num">{$.bachecaOverview.visibili}</span>
              <span className="sb-kpi-lbl">{$.bachecaOverview.filtrati ? 'filtrate' : 'card'}</span>
            </div>

            {(counts.nuove > 0 || qfStato === 'nuove') && (
              <button
                type="button"
                className={'sb-kpi-tile kpi-nuove' + (qfStato === 'nuove' ? ' active' : '')}
                aria-pressed={qfStato === 'nuove'}
                onClick={function () {
                  setQfStato(qfStato === 'nuove' ? 'tutti' : 'nuove');
                }}
              >
                <span className="sb-kpi-num">{counts.nuove}</span>
                <span className="sb-kpi-lbl">Nuove</span>
              </button>
            )}

            {(counts.fissate > 0 || qfStato === 'fissate') && (
              <button
                type="button"
                className={'sb-kpi-tile kpi-fissate' + (qfStato === 'fissate' ? ' active' : '')}
                aria-pressed={qfStato === 'fissate'}
                onClick={function () {
                  setQfStato(qfStato === 'fissate' ? 'tutti' : 'fissate');
                }}
              >
                <span className="sb-kpi-num">{counts.fissate}</span>
                <span className="sb-kpi-lbl">Fissate</span>
              </button>
            )}

            {(counts.scadenza > 0 || qfStato === 'scadenza') && (
              <button
                type="button"
                className={'sb-kpi-tile kpi-scadenza' + (qfStato === 'scadenza' ? ' active' : '')}
                aria-pressed={qfStato === 'scadenza'}
                onClick={function () {
                  setQfStato(qfStato === 'scadenza' ? 'tutti' : 'scadenza');
                }}
              >
                <span className="sb-kpi-num">{counts.scadenza}</span>
                <span className="sb-kpi-lbl">Scadenza 48h</span>
              </button>
            )}

            {$.isProf && !$.simulaSt && (counts.avviso > 0 || qfStato === 'avviso') ? (
              <button
                type="button"
                className={'sb-kpi-tile kpi-avviso' + (qfStato === 'avviso' ? ' active' : '')}
                aria-pressed={qfStato === 'avviso'}
                onClick={function () {
                  setQfStato(qfStato === 'avviso' ? 'tutti' : 'avviso');
                }}
              >
                <span className="sb-kpi-num">{counts.avviso}</span>
                <span className="sb-kpi-lbl">Con avviso</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function bachecaHeroEqual(prev: any, next: any): boolean {
  if (
    prev.nonProposteCount !== next.nonProposteCount ||
    prev.qfStato !== next.qfStato ||
    prev.counts !== next.counts ||
    prev.setQfStato !== next.setQfStato
  ) {
    return false;
  }
  var a = prev.$;
  var b = next.$;
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.annoScolastico === b.annoScolastico &&
    a.filterClasse === b.filterClasse &&
    a.totC === b.totC &&
    a.isProf === b.isProf &&
    a.simulaSt === b.simulaSt &&
    a.proposte === b.proposte &&
    a.annunciSospesi === b.annunciSospesi &&
    a.bachecaOverview === b.bachecaOverview
  );
}

var BachecaHero = memo(BachecaHeroBase, bachecaHeroEqual);

export default BachecaHero;
