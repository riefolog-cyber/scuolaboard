// CardItem.tsx · ScuolaBoard
import { memo, useMemo, useState } from 'react';
import { normalizeLinks } from './app-utils.tsx';
import { avvisoInSospeso, dettaglioMancanti, etichettaAvviso } from './avvisi-classe.ts';
import { classiDi, etichettaEsclusioni } from './card-classi.ts';
import { classeContestoCommenti, commentiVisibili, mostraTuttiCommenti } from './commenti-classe.ts';
import Countdown from './Countdown.tsx';
import { temaTipo, etichettaTipo } from './card-tipo-tema.ts';
import { statoScadenza, labelScadenza, coloreScadenza } from './urgenza.ts';
import { testoSecondario } from './grafica-testi.ts';
import { urlImmagineSicura } from './utils/format.ts';
import { badgeStato } from './stato-card.ts';
import { totaleVoti, votiDi } from './sondaggi.ts';

var CARD_TIPO_CLASS: Record<string, string> = {
  nota: 'card-tipo-nota',
  domanda: 'card-tipo-domanda',
  quiz: 'card-tipo-quiz',
  sondaggio: 'card-tipo-sondaggio',
};

function CardItem__({ $, c, idx }: any) {
  var isLight = !!$.isLight;
  // Letture esplicite di $.classeCorrente/$.filterClasse/$.previewClasse richieste
  // dal comparatore del memo (carditem-memo-campi.test.ts, regola 9).
  var contestoPerCommenti = {
    isProf: $.isProf,
    simulaSt: $.simulaSt,
    classeCorrente: $.classeCorrente,
    previewClasse: $.previewClasse,
    filterClasse: $.filterClasse,
  };
  var nCommentiVisibili = commentiVisibili(
    c.commenti,
    classeContestoCommenti(contestoPerCommenti),
    mostraTuttiCommenti(contestoPerCommenti)
  ).length;
  var totV = useMemo(
    function () {
      return totaleVoti(c);
    },
    [c]
  );
  var liked = $.myLikes.current.has(String(c.id));
  var aiD = ($.aiMap && $.aiMap[String(c.id)]) || {};
  var cRes = c.aiAnalisi || (aiD && aiD.analisi);
  var cardLinks = useMemo(
    function () {
      return normalizeLinks(c);
    },
    [c]
  );
  var nascosta = c.visibile === false;
  var nuova = !$.seenRef.current.has(String(c.id));
  var avviso = $.isProf && !$.simulaSt && avvisoInSospeso(c, Date.now());
  var mancantiTxt = avviso ? dettaglioMancanti(c) : '';
  var classiMeta = useMemo(
    function () {
      return { cc: classiDi(c), chipEsclusioni: etichettaEsclusioni(c) };
    },
    [c]
  );
  var cc = classiMeta.cc;
  var chipEsclusioni = classiMeta.chipEsclusioni;
  var tema = temaTipo(c.tipo);
  var tipoCol = tema.color;

  var [azioniOpen, setAzioniOpen] = useState(false);
  var copertinaSrc = urlImmagineSicura(c.copertinaThumb || c.copertina);
  var [copertinaLoadedSrc, setCopertinaLoadedSrc] = useState<string | null>(null);
  var copertinaCaricata = copertinaLoadedSrc === copertinaSrc;
  var statoBadges = useMemo(
    function () {
      return badgeStato({ pinned: !!c.pinned, nascosta: nascosta, nuova: nuova, isProf: !!$.isProf });
    },
    [c.pinned, nascosta, nuova, $.isProf]
  );
  var cardWrapStyle = {
    background: nascosta ? 'var(--sb-bubble)' : undefined,
    border: '2px solid var(--sb-line-strong)',
    borderRadius: 8,
    overflow: 'hidden',
    opacity: nascosta ? 0.52 : 1,
    '--card-accent': nascosta ? 'var(--sb-line)' : tipoCol,
    animationDelay: Math.min(idx || 0, 12) * 22 + 'ms',
  } as any;
  var scadenzaStato = useMemo(
    function () {
      return statoScadenza(c.scadenza);
    },
    [c.scadenza]
  );
  var scadenzaCol = scadenzaStato !== 'none' && scadenzaStato !== 'ok' ? coloreScadenza(scadenzaStato, $.isLight) : null;

  return (
    <div
      id={'card-' + c.id}
      key={c.id}
      className={
        'card-wrap ' +
        (CARD_TIPO_CLASS[c.tipo] || 'card-tipo-nota') +
        ($.bulkMode && $.isProf ? ' bulk-card' : '') +
        ($.bulkMode && $.isProf && $.bulkSelected.indexOf(String(c.id)) >= 0 ? ' bulk-selected' : '') +
        (c.pinned ? ' card-pinned' : '')
      }
      draggable={!$.bulkMode && $.isProf && !$.simulaSt}
      onDragStart={function (e: any) {
        $.onDragStart(e, c.id);
      }}
      onDragEnd={function (e: any) {
        $.onDragEnd(e, c.id);
      }}
      onDragOver={function (e: any) {
        $.onDragOver(e, c.id);
      }}
      onDragLeave={function (e: any) {
        $.onDragLeave(e, c.id);
      }}
      onDrop={function (e: any) {
        $.onDrop(e, c.id);
      }}
      style={cardWrapStyle}
    >
      <div
        style={{ cursor: 'pointer', position: 'relative' }}
        onClick={function () {
          $.openCard(c);
        }}
      >
        {copertinaSrc && (
          <div
            className="card-cover"
            style={{
              width: '100%',
              background: 'var(--sb-hero-bg)',
              overflow: 'hidden',
              position: 'relative',
              cursor: 'pointer',
              aspectRatio: '16 / 9',
              maxHeight: 205,
            }}
            onClick={function (e: any) {
              e.stopPropagation();
              $.setLightbox({ url: c.copertina, didascalia: c.titolo });
            }}
          >
            <img
              src={copertinaSrc}
              alt=""
              loading="lazy"
              decoding="async"
              onLoad={function () {
                setCopertinaLoadedSrc(copertinaSrc);
              }}
              onError={function () {
                setCopertinaLoadedSrc(copertinaSrc);
              }}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                filter: copertinaCaricata ? 'saturate(1.02)' : 'blur(14px) saturate(.9)',
                transform: copertinaCaricata ? 'scale(1)' : 'scale(1.05)',
                opacity: copertinaCaricata ? 1 : 0.85,
              }}
            />
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(2,6,23,.04) 0%, rgba(2,6,23,.16) 45%, rgba(2,6,23,.52) 100%)',
                pointerEvents: 'none',
              }}
            />
            {c.immagini && c.immagini.length > 0 && (
              <span
                style={{
                  position: 'absolute',
                  bottom: 10,
                  right: 10,
                  background: 'rgba(15,23,42,.62)',
                  color: '#fff',
                  borderRadius: 999,
                  padding: '3px 9px',
                  fontSize: 10.5,
                  fontWeight: 700,
                  border: '1px solid var(--sb-line-strong)',
                  backdropFilter: 'blur(8px)',
                }}
              >
                {'🖼️ +' + c.immagini.length}
              </span>
            )}
          </div>
        )}

        <div style={{ padding: '16px 18px 14px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
              <span
                className="badge-chip"
                style={{
                  background: tema.chipBg,
                  color: '#fff',
                  padding: '2px 9px',
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: 0.7,
                }}
              >
                {tema.icon + ' ' + etichettaTipo(c.tipo)}
              </span>
              {statoBadges.map(function (b: any, i: number) {
                return (
                  <span
                    key={b.key}
                    className={'badge-chip' + (i > 0 ? ' card-badge-extra' : '')}
                    title={b.title}
                    style={{
                      background: b.bg,
                      color: b.fg,
                      padding: '2px 7px',
                      fontWeight: 800,
                      border: b.bd ? '1px solid ' + b.bd : 'none',
                    }}
                  >
                    {b.label}
                  </span>
                );
              })}
              {avviso && (
                <span
                  className="badge-chip card-avviso"
                  title={
                    "La classe non ha ancora ricevuto l'annuncio" +
                    (mancantiTxt ? ' — ' + mancantiTxt : '') +
                    ': riprovo alla prossima apertura (o premi Riprova)'
                  }
                  style={{
                    background: 'var(--sb-warn-soft-bg)',
                    color: 'var(--sb-warn-fg)',
                    padding: '2px 7px',
                    fontWeight: 800,
                    border: '1px solid var(--sb-warn-soft-border)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  {etichettaAvviso(c)}
                  {typeof $.riprovaAnnuncio === 'function' && (
                    <button
                      type="button"
                      aria-label="Riprova avviso"
                      title="Riprova ora l'annuncio alla classe"
                      onClick={function (e: any) {
                        e.stopPropagation();
                        $.riprovaAnnuncio(c);
                      }}
                      style={{
                        border: 'none',
                        background: 'rgba(245,158,11,.34)',
                        color: 'var(--sb-warn-btn-fg)',
                        borderRadius: 999,
                        padding: '1px 7px',
                        fontSize: 10,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ↻ Riprova
                    </button>
                  )}
                </span>
              )}
              {$.isProf && cc.indexOf('TUTTE') < 0 && cc.length > 0 && (
                <span
                  className="badge-chip card-badge-extra"
                  style={{
                    background: 'var(--sb-btn-soft-bg)',
                    border: '1px solid var(--sb-line)',
                    color: 'var(--sb-text-2)',
                  }}
                >
                  {cc.slice(0, 3).map(function (cl: any, i: any) {
                    var isCustom = $.CLASSI_DEFAULT.indexOf(cl) < 0;
                    var ccc = isCustom ? $.classeColor(cl, $.classiCustom) : '#4f46e5';
                    return (
                      <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: ccc,
                            display: 'inline-block',
                          }}
                        />
                        {cl}
                        {i < Math.min(cc.length, 3) - 1 ? ', ' : ''}
                      </span>
                    );
                  })}
                  {cc.length > 3 && '…'}
                </span>
              )}
              {$.isProf && cc.length === 0 && (
                <span
                  className="badge-chip card-badge-extra"
                  style={{
                    background: 'var(--sb-danger-soft-bg)',
                    color: 'var(--sb-danger-fg)',
                  }}
                >
                  Solo prof
                </span>
              )}
              {$.isProf && chipEsclusioni !== '' && (
                <span
                  className="badge-chip card-badge-extra"
                  style={{
                    background: 'var(--sb-warn-soft-bg)',
                    color: 'var(--sb-warn-fg)',
                  }}
                >
                  {chipEsclusioni}
                </span>
              )}
            </div>

            {$.isProf && !$.simulaSt && (
              <div className="card-ctrl-quiet" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                <span
                  className="card-drag-hint"
                  title="Trascina per riordinare"
                  aria-hidden="true"
                  style={{
                    fontSize: 13,
                    color: testoSecondario(isLight),
                    cursor: 'grab',
                    userSelect: 'none',
                    padding: '0 3px',
                    lineHeight: 1,
                  }}
                >
                  ⋮⋮
                </span>
                <button
                  type="button"
                  aria-label={nascosta ? 'Rendi visibile' : 'Nascondi'}
                  title={nascosta ? 'Rendi visibile' : 'Nascondi'}
                  className="icon-btn"
                  onClick={function (e: any) {
                    e.stopPropagation();
                    $.toggleVisibile(c, e);
                  }}
                >
                  {nascosta ? '🚫' : '👁️'}
                </button>
              </div>
            )}
          </div>

          <div
            className="card-title-serif"
            style={{
              color: nascosta ? 'var(--sb-text-3)' : 'var(--sb-text-1)',
              marginBottom: 6,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {c.titolo}
          </div>

          {c.testo && (
            <div
              style={{
                fontSize: 12.5,
                color: 'var(--sb-text-2)',
                lineHeight: 1.55,
                overflow: 'hidden',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                marginTop: 2,
              }}
            >
              {c.testo}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
            {c.scadenza && <Countdown scadenza={c.scadenza} />}
            {scadenzaCol && (
              <span
                className="urgency-badge"
                style={{ background: scadenzaCol.bg, color: scadenzaCol.fg, borderColor: scadenzaCol.bd }}
              >
                ⏰ {labelScadenza(scadenzaStato)}
              </span>
            )}
          </div>

          {cardLinks.length > 0 && (
            <div style={{ marginTop: 6, fontSize: 11.5, color: 'var(--sb-info-fg)', fontWeight: 600 }}>
              {'🔗 ' + cardLinks.length + ' link'}
            </div>
          )}

          {!$.isProf && cRes && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: 'var(--sb-primary-soft-bg)',
                border: '1px solid var(--sb-primary-soft-border)',
                borderRadius: 999,
                padding: '2px 9px',
                fontSize: 11,
                color: 'var(--sb-primary-fg)',
                fontWeight: 700,
                marginTop: 6,
              }}
            >
              🤖 Analisi disponibile
            </div>
          )}

          {c.tipo === 'sondaggio' && c.opzioni && (
            <div style={{ marginTop: 10 }}>
              {c.opzioni
                .map(function (o: any) {
                  var pct = totV > 0 ? Math.round((votiDi(o).length / totV) * 100) : 0;
                  return (
                    <div key={o.id} style={{ marginBottom: 6 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 11.5,
                          color: 'var(--sb-text-2)',
                          marginBottom: 3,
                          fontWeight: 600,
                        }}
                      >
                        <span>{o.testo}</span>
                        <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--sb-text-3)' }}>
                          {pct + '%'}
                        </span>
                      </div>
                      <div style={{ height: 5, background: 'var(--sb-track-bg)', borderRadius: 999, overflow: 'hidden' }}>
                        <div
                          style={{
                            height: 5,
                            background: 'var(--sb-accent-grad)',
                            borderRadius: 999,
                            width: pct + '%',
                            transition: 'width .3s ease',
                          }}
                        />
                      </div>
                    </div>
                  );
                })
                .concat([
                  <div key="voti" style={{ fontSize: 11, color: testoSecondario(isLight), marginTop: 4 }}>
                    {totV + ' voti'}
                  </div>,
                ])}
            </div>
          )}

          {(c.tipo === 'quiz' || (c.quizDomande && c.quizDomande.length > 0)) && c.quizDomande && (
            <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  fontSize: 11,
                  color: 'var(--sb-primary-fg)',
                  background: 'var(--sb-primary-soft-bg)',
                  border: '1px solid var(--sb-primary-soft-border)',
                  padding: '2px 8px',
                  borderRadius: 999,
                  fontWeight: 700,
                }}
              >
                {'🧩 ' + c.quizDomande.length + ' domande'}
              </span>
              {c.quizTimer && (
                <span style={{ fontSize: 11, color: 'var(--sb-text-3)', fontWeight: 600 }}>
                  {'⏱ ' + c.quizTimer + ' min'}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Barra azioni separata da una linea tratteggiata editoriale */}
      <div
        style={{
          padding: '9px 16px 11px',
          background: 'var(--sb-bubble)',
          borderTop: '2px solid var(--sb-line)',
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{ position: 'relative', display: 'inline-flex' }}
          onMouseEnter={function () {
            if (c.likesBy && c.likesBy.length) $.setLikeHoverCard(c.id);
          }}
          onMouseLeave={function () {
            $.setLikeHoverCard(null);
          }}
        >
          <button
            type="button"
            aria-label={liked ? 'Rimuovi like' : 'Aggiungi like'}
            className={($.likeAnimCard === c.id ? 'like-btn-active ' : '') + 'card-action-ghost'}
            onClick={function (e: any) {
              e.stopPropagation();
              $.toggleLike(c.id);
            }}
            style={{
              order: 1,
              background: liked ? 'var(--sb-primary-soft-bg)' : 'transparent',
              border: '1px solid ' + (liked ? 'var(--sb-primary-soft-border)' : 'transparent'),
              color: liked ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
            }}
          >
            👍<span style={{ fontSize: 11.5, fontVariantNumeric: 'tabular-nums' }}>{c.likes || 0}</span>
          </button>

          {$.likeHoverCard === c.id && c.likesBy && c.likesBy.length > 0 && (
            <div
              style={{
                position: 'absolute',
                bottom: 'calc(100% + 8px)',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'var(--sb-menu-bg)',
                border: '1px solid var(--sb-menu-border)',
                borderRadius: 12,
                padding: '9px 12px',
                zIndex: 200,
                minWidth: 130,
                maxWidth: 220,
                boxShadow: 'var(--sb-menu-shadow)',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  color: 'var(--sb-primary-fg)',
                  letterSpacing: 0.9,
                  marginBottom: 6,
                  textAlign: 'center',
                }}
              >
                👍 LIKE DI
              </div>
              {c.likesBy.map(function (nome: any, i: any) {
                return (
                  <div
                    key={i}
                    style={{
                      fontSize: 12,
                      color: 'var(--sb-text-2)',
                      padding: '2px 0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: 'var(--c-primary, #38bdf8)',
                        display: 'inline-block',
                        flexShrink: 0,
                      }}
                    />
                    {nome}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {azioniOpen && $.isProf && !$.simulaSt && (
          <button
            type="button"
            aria-label={c.pinned ? 'Togli il pin' : 'Fissa in cima'}
            title={c.pinned ? 'Togli il pin' : 'Fissa in cima'}
            className="pill-btn"
            onClick={function (e: any) {
              e.stopPropagation();
              $.togglePin(c.id);
            }}
            style={{
              order: 8,
              background: c.pinned ? 'rgba(180,120,20,.22)' : 'var(--sb-btn-soft-bg)',
              border: '1px solid ' + (c.pinned ? 'rgba(180,120,20,.44)' : 'var(--sb-btn-soft-border)'),
              padding: '4px 9px',
              fontSize: 12,
              color: c.pinned ? 'var(--sb-pin-fg)' : 'var(--sb-text-2)',
            }}
          >
            📌
          </button>
        )}

        {azioniOpen && (
          <div style={{ display: 'flex', gap: 4, order: 9 }}>
            {['🤔', '💡', '🔥'].map(function (emoji) {
              var lista = (c.reazioni && c.reazioni[emoji]) || [];
              var hasMe = lista.indexOf($.myName($.user)) >= 0;
              return (
                <button
                  type="button"
                  key={emoji}
                  onClick={function (e: any) {
                    e.stopPropagation();
                    $.toggleReazione(c.id, emoji);
                  }}
                  title={lista.length > 0 ? lista.join(', ') : emoji}
                  aria-label={'Reagisci con ' + emoji}
                  className="pill-btn"
                  style={{
                    background: hasMe ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                    border: '1px solid ' + (hasMe ? 'var(--sb-primary-soft-border)' : 'var(--sb-btn-soft-border)'),
                    padding: '4px 8px',
                    fontSize: 12,
                    color: hasMe ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                  }}
                >
                  {emoji}
                  {lista.length > 0 && <span style={{ fontSize: 11, fontWeight: 700 }}>{lista.length}</span>}
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          aria-label="Apri commenti"
          className="card-action-ghost"
          onClick={function (e: any) {
            e.stopPropagation();
            $.openCard(c);
            setTimeout(function () {
              var ta = document.getElementById('cm-textarea');
              if (ta) {
                ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
                ta.focus();
              }
            }, 150);
          }}
          style={{
            order: 2,
            color: nCommentiVisibili > 0 ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
            gap: 5,
            fontWeight: 700,
          }}
        >
          💬 Commenta
          <span style={{ fontSize: 11, fontVariantNumeric: 'tabular-nums', opacity: 0.85 }}>
            {nCommentiVisibili || '0'}
          </span>
        </button>

        {azioniOpen && $.isProf && !$.simulaSt && nCommentiVisibili >= 3 && (
          <button
            type="button"
            className="pill-btn"
            onClick={function (e: any) {
              e.stopPropagation();
              $.setShowSommario(c.id);
              if (!$.sommarioResult[c.id]) $.riassuntiCommentiRun(c);
            }}
            style={{
              order: 10,
              background: 'var(--sb-success-soft-bg)',
              border: '1px solid var(--sb-success-soft-border)',
              color: 'var(--sb-success-fg)',
              fontWeight: 700,
            }}
          >
            📝<span>Riassumi</span>
          </button>
        )}

        {!$.isProf && !$.simulaSt && (
          <button
            type="button"
            className="card-action-ghost"
            onClick={function (e: any) {
              e.stopPropagation();
              $.togglePreferito(c.id);
            }}
            style={{
              order: 3,
              background: $.preferiti.indexOf(String(c.id)) >= 0 ? 'var(--sb-warn-soft-bg)' : 'transparent',
              border:
                '1px solid ' +
                ($.preferiti.indexOf(String(c.id)) >= 0 ? 'var(--sb-warn-soft-border)' : 'transparent'),
              fontSize: 13,
              color: $.preferiti.indexOf(String(c.id)) >= 0 ? 'var(--sb-warn-fg)' : testoSecondario(isLight),
            }}
          >
            {$.preferiti.indexOf(String(c.id)) >= 0 ? '★' : '☆'}
          </button>
        )}

        <button
          type="button"
          aria-label="Altre azioni"
          title="Altre azioni"
          aria-expanded={azioniOpen}
          className="card-action-ghost"
          onClick={function (e: any) {
            e.stopPropagation();
            setAzioniOpen(function (v: boolean) {
              return !v;
            });
          }}
          style={{
            order: 4,
            background: azioniOpen ? 'var(--sb-primary-soft-bg)' : 'transparent',
            border: '1px solid ' + (azioniOpen ? 'var(--sb-primary-soft-border)' : 'transparent'),
            color: azioniOpen ? 'var(--sb-primary-fg)' : 'var(--sb-text-3)',
            fontWeight: 800,
          }}
        >
          {azioniOpen ? '×' : '⋯'}
        </button>

        <span style={{ flex: 1, order: 5 }} />

        <span title={$.fmt(c.data)} style={{ order: 6, fontSize: 11, color: testoSecondario(isLight), fontWeight: 500 }}>
          {$.timeAgo(c.data)}
        </span>

        <span aria-hidden="true" style={{ order: 7, flexBasis: '100%', height: 0, marginTop: azioniOpen ? 4 : 0 }} />

        {azioniOpen && $.isProf && !$.simulaSt && (
          <button
            type="button"
            aria-label="Copia link"
            className="pill-btn"
            onClick={function (e: any) {
              e.stopPropagation();
              var url = window.location.href.split('#')[0] + '#card-' + c.id;
              navigator.clipboard &&
                navigator.clipboard
                  .writeText(url)
                  .then(function () {
                    $.showToast('Link copiato 🔗', 'ok');
                  })
                  .catch(function () {
                    $.showToast('Link: ' + url, 'ok');
                  });
            }}
            style={{
              order: 11,
              background: 'var(--sb-btn-soft-bg)',
              border: '1px solid var(--sb-btn-soft-border)',
              color: 'var(--sb-text-2)',
              fontWeight: 700,
            }}
          >
            🔗
          </button>
        )}

        {azioniOpen && $.isProf && !$.simulaSt && (
          <button
            type="button"
            aria-label="Modifica card"
            className="pill-btn"
            onClick={function (e: any) {
              e.stopPropagation();
              $.editCard(c);
            }}
            style={{
              order: 12,
              background: 'var(--sb-info-soft-bg)',
              border: '1px solid var(--sb-info-soft-border)',
              color: 'var(--sb-info-fg)',
              fontWeight: 700,
            }}
          >
            ✏️
          </button>
        )}

        {azioniOpen && $.isProf && !$.simulaSt && (
          <button
            type="button"
            aria-label="Duplica card"
            className="pill-btn"
            onClick={function (e: any) {
              $.apriDuplica(c, e);
            }}
            style={{
              order: 13,
              background: 'var(--sb-warn-soft-bg)',
              border: '1px solid var(--sb-warn-soft-border)',
              color: 'var(--sb-warn-fg)',
              fontWeight: 700,
            }}
          >
            📋
          </button>
        )}

        {azioniOpen && $.isProf && !$.simulaSt && (
          <button
            type="button"
            draggable={false}
            aria-label="Copia in altro anno"
            className="pill-btn"
            onMouseDown={function (e: any) {
              e.stopPropagation();
            }}
            onClick={function (e: any) {
              e.stopPropagation();
              $.apriCopiaAnno(c, e);
            }}
            style={{
              order: 14,
              background: 'var(--sb-primary-soft-bg)',
              border: '1px solid var(--sb-primary-soft-border)',
              color: 'var(--sb-primary-fg)',
              fontWeight: 700,
            }}
          >
            📅
          </button>
        )}

        {azioniOpen && $.isProf && !$.simulaSt && (
          <button
            type="button"
            aria-label="Elimina"
            className="pill-btn"
            onClick={function (e: any) {
              e.stopPropagation();
              $.chiediEliminazione(c.id);
            }}
            style={{
              order: 15,
              background: 'var(--sb-danger-soft-bg)',
              border: '1px solid var(--sb-danger-soft-border)',
              color: 'var(--sb-danger-fg)',
              fontWeight: 700,
            }}
          >
            🗑️
          </button>
        )}
      </div>
    </div>
  );
}

/** Campi di `$` confrontati: se ne cambia l'identità, la card si ri-renderizza. */
export var CAMPI_CARD_ITEM: string[] = [
  'isLight',
  'segnaleAnnunci',
  'isProf',
  'simulaSt',
  'bulkMode',
  'bulkSelected',
  'likeHoverCard',
  'likeAnimCard',
  'myLikes',
  'seenRef',
  'user',
  'classiCustom',
  'preferiti',
  'aiMap',
  'sommarioResult',
  'classeCorrente',
  'filterClasse',
  'previewClasse',
];

/** Campi di `$` letti ma NON confrontati (handler stabili e utility pure). */
export var CAMPI_NON_CONFRONTATI: string[] = [
  'openCard',
  'editCard',
  'toggleLike',
  'togglePin',
  'toggleVisibile',
  'togglePreferito',
  'toggleReazione',
  'riassuntiCommentiRun',
  'apriDuplica',
  'apriCopiaAnno',
  'chiediEliminazione',
  'riprovaAnnuncio',
  'setShowSommario',
  'setLightbox',
  'setLikeHoverCard',
  'showToast',
  'onDragStart',
  'onDragOver',
  'onDragLeave',
  'onDragEnd',
  'onDrop',
  'classeColor',
  'timeAgo',
  'fmt',
  'myName',
  'CLASSI_DEFAULT',
];

export function cardItemAreEqual(prev: any, next: any) {
  if (prev.c !== next.c) return false;
  if (prev.idx !== next.idx) return false;
  var a = prev.$;
  var b = next.$;
  for (var i = 0; i < CAMPI_CARD_ITEM.length; i++) {
    var campo = CAMPI_CARD_ITEM[i];
    if (a[campo] !== b[campo]) return false;
  }
  return true;
}

export default memo(CardItem__, cardItemAreEqual);
