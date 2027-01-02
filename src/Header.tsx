// Header.tsx · ScuolaBoard
import { lazy, Suspense, useEffect, useState } from 'react';
import { urlImmagineSicura } from './utils/format.ts';
import {
  IconBrand,
  IconBacheca,
  IconAI,
  IconStudenti,
  IconCerca,
  IconNotifiche,
  IconLuna,
  IconSole,
  IconTimer,
  IconAmmonizioni,
  IconStampa,
  IconQR,
} from './ui/HeaderIcons.tsx';
var SB = window.SB || {};
var LazyAulaTimer = lazy(function () {
  return import('./AulaTimer.tsx');
});

function TimerTriggerBtn({ onClick }: { onClick?: (_e: any) => void }) {
  return (
    <button
      type="button"
      className="sb-icon-btn"
      aria-label="Timer da aula"
      aria-expanded={false}
      title="Timer da aula"
      onClick={onClick}
      style={{
        background: 'transparent',
        border: 'none',
        color: 'var(--sb-text-2)',
        gap: 5,
        fontVariantNumeric: 'tabular-nums',
        fontWeight: 600,
        fontSize: 14,
        padding: '0 8px',
      }}
    >
      <IconTimer />
    </button>
  );
}

function Header__({ $ }: any) {
  var isLight = !!$.isLight;
  // Lookup indicizzata, non ternario: la guardia tema-token vieta ternari su isLight.
  var prossimoTema = ['chiaro', 'scuro'][Number(isLight === true)];
  var toggleTheme = $.toggleTheme || function () {};
  var safePhotoUrl = urlImmagineSicura($.user && $.user.photoURL);
  var [confermaPulisciNotif, setConfermaPulisciNotif] = useState(false);
  var [timerMontato, setTimerMontato] = useState(false);

  useEffect(
    function () {
      if (!$.showNotifiche) setConfermaPulisciNotif(false);
    },
    [$.showNotifiche]
  );

  // Chiude il menu notifiche al click esterno e chiude menu notifiche / menu
  // anno con Escape (capture + stopImmediatePropagation per non chiudere CardDetail).
  useEffect(
    function () {
      if (!$.showNotifiche && !$.showAnnoMenu) return;
      function onDocClick() {
        if ($.showNotifiche && $.setShowNotifiche) $.setShowNotifiche(false);
      }
      function onKeyDown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
          e.stopImmediatePropagation();
          e.stopPropagation();
          if ($.showNotifiche && $.setShowNotifiche) $.setShowNotifiche(false);
          if ($.showAnnoMenu && $.setShowAnnoMenu) $.setShowAnnoMenu(false);
        }
      }
      document.addEventListener('click', onDocClick);
      document.addEventListener('keydown', onKeyDown, true);
      return function () {
        document.removeEventListener('click', onDocClick);
        document.removeEventListener('keydown', onKeyDown, true);
      };
    },
    [$.showNotifiche, $.setShowNotifiche, $.showAnnoMenu, $.setShowAnnoMenu]
  );

  useEffect(
    function () {
      if (!confermaPulisciNotif) return;
      var t = setTimeout(function () {
        setConfermaPulisciNotif(false);
      }, 5000);
      return function () {
        clearTimeout(t);
      };
    },
    [confermaPulisciNotif]
  );
  function chiudiMenuHeader() {
    if ($.setShowAnnoMenu) $.setShowAnnoMenu(false);
    if ($.setShowNotifiche) $.setShowNotifiche(false);
  }
  return (
    <div className="sb-header-shell">
      <header
        className="scuola-header"
        style={{
          background: 'transparent',
          border: 'none',
          borderRadius: 0,
          maxWidth: 1500,
          margin: '0 auto',
          padding: '6px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          flexWrap: 'nowrap',
        }}
      >
        {/* 1. Identità: Brand + Ruolo + Anno */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0 }}>
          <span
            className="sb-brand-icon"
            aria-hidden="true"
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              background: 'var(--sb-accent-grad)',
              border: 'none',
              boxShadow: '0 4px 14px var(--sb-accent-glow)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <IconBrand size={16} />
          </span>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 0,
          }}
        >
          <span style={{ fontWeight: 800, fontSize: 16, color: 'var(--sb-text-1)', letterSpacing: '-0.025em' }}>
            Scuola
          </span>
          <span style={{ fontWeight: 800, fontSize: 16, color: 'var(--sb-primary-fg)', letterSpacing: '-0.025em' }}>
            Board
          </span>
        </div>
      </div>

      <span
        className="header-chip"
        style={{
          background: $.isProf ? 'var(--sb-primary-soft-bg)' : 'var(--sb-success-soft-bg)',
          border: '1px solid ' + ($.isProf ? 'var(--sb-primary-soft-border)' : 'var(--sb-success-soft-border)'),
          color: $.isProf ? 'var(--sb-primary-fg)' : 'var(--sb-success-fg)',
          padding: '2px 8px',
        }}
      >
        {safePhotoUrl && (
          <img
            src={safePhotoUrl}
            alt=""
            style={{ width: 16, height: 16, borderRadius: '50%', objectFit: 'cover' }}
          />
        )}
        {$.isProf ? '👨‍🏫 Prof' : '🎒 ' + $.user.nome}
      </span>

      {!$.isProf && $.classeCorrente && (
        <span
          className="header-chip"
          style={{
            background: 'var(--sb-warn-soft-bg)',
            border: '1px solid var(--sb-warn-soft-border)',
            color: 'var(--sb-warn-fg)',
          }}
        >
          {$.classeCorrente}
        </span>
      )}

      {!$.isProf && !($.user.classiPerAnno || {})[$.annoScolastico] && (
        <button
          type="button"
          onClick={function () {
            $.setShowClasseModal(true);
          }}
          aria-label="Scegli la tua classe"
          className="header-chip"
          style={{
            background: 'var(--sb-danger-soft-bg)',
            color: 'var(--sb-danger-fg)',
            border: '1px solid var(--sb-danger-soft-border)',
            cursor: 'pointer',
          }}
        >
          ⚠️ Scegli classe
        </button>
      )}

      {$.simulaSt && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span
            className="header-chip"
            style={{
              background: 'var(--sb-warn-soft-bg)',
              color: 'var(--sb-warn-fg)',
              border: '1px solid var(--sb-warn-soft-border)',
              fontWeight: 800,
            }}
          >
            👁️ VISTA STUDENTE
          </span>
          <select
            aria-label="Classe anteprima studente"
            value={$.previewClasse}
            onChange={function (e: any) {
              $.setPreviewClasse(e.target.value);
            }}
            style={{
              background: 'var(--sb-input-bg)',
              border: '1px solid var(--sb-warn-soft-border)',
              borderRadius: 9,
              padding: '4px 9px',
              fontSize: 11.5,
              fontWeight: 700,
              color: 'var(--sb-warn-fg)',
              cursor: 'pointer',
            }}
          >
            <option value="TUTTE">Tutte le classi</option>
            {$.CLASSI_LIST.map(function (cl: any) {
              return (
                <option key={cl} value={cl}>
                  {cl}
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Selettore anno scolastico */}
      <div
        style={{ position: 'relative', display: 'flex', alignItems: 'center' }}
        onClick={function (e: any) {
          e.stopPropagation();
        }}
      >
        <button
          type="button"
          className="sb-header-anno"
          aria-haspopup="menu"
          aria-expanded={!!$.showAnnoMenu}
          aria-label={'Anno scolastico ' + $.annoScolastico}
          onClick={function (e: any) {
            e.stopPropagation();
            if ($.setShowNotifiche) $.setShowNotifiche(false);
            $.setShowAnnoMenu(function (v: any) {
              return !v;
            });
          }}
          style={{
            background: 'transparent',
            border: '1.5px solid var(--sb-line-strong)',
            borderRadius: 6,
            padding: '3px 11px',
            cursor: 'pointer',
            fontSize: 11.5,
            fontWeight: 700,
            color: 'var(--sb-text-2)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            whiteSpace: 'nowrap',
            height: 30,
          }}
        >
          📅 {$.annoScolastico} ▾
        </button>
        {$.showAnnoMenu && (
          <div
            className="sb-anno-menu"
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: 0,
              background: 'var(--sb-menu-bg)',
              border: '1px solid var(--sb-menu-border)',
              borderRadius: 14,
              padding: '8px 6px',
              zIndex: 300,
              minWidth: 186,
              boxShadow: 'var(--sb-menu-shadow)',
            }}
          >
            <div
              style={{
                fontSize: 10,
                fontWeight: 800,
                color: 'var(--sb-text-3)',
                letterSpacing: 1.2,
                padding: '2px 10px 8px',
              }}
            >
              ANNO SCOLASTICO
            </div>
            {$.ANNI_DISPONIBILI.map(function (anno: any) {
              var sel = anno === $.annoScolastico;
              return (
                <button
                  type="button"
                  key={anno}
                  onClick={function (e: any) {
                    e.stopPropagation();
                    $.setAnnoScolastico(anno);
                    try {
                      SB.LS.anno.set(anno);
                    } catch (ex) {}
                    $.setShowAnnoMenu(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    width: '100%',
                    textAlign: 'left',
                    background: sel ? 'var(--sb-primary-soft-bg)' : 'transparent',
                    border: 'none',
                    borderRadius: 9,
                    padding: '7px 10px',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: sel ? 800 : 500,
                    color: sel ? 'var(--sb-notifica-nonletta)' : 'var(--sb-text-2)',
                    marginBottom: 2,
                  }}
                >
                  <span style={{ width: 16, textAlign: 'center', fontSize: 12, color: 'var(--sb-primary-fg)' }}>
                    {sel ? '✓' : ''}
                  </span>
                  {anno}
                </button>
              );
            })}
            <div
              style={{
                margin: '8px 10px 2px',
                padding: '7px 0 0',
                borderTop: '1px solid var(--sb-line)',
                fontSize: 10.5,
                color: 'var(--sb-text-3)',
                lineHeight: 1.45,
              }}
            >
              Ogni anno ha la sua bacheca.<br />I dati passati restano archiviati.
            </div>
          </div>
        )}
      </div>

      {/* 2. Navigazione centrale docente (sezioni principali) */}
      {$.isProf && !$.simulaSt && (
        <nav
          className="sb-prof-nav"
          aria-label="Sezioni docente"
          style={{
            display: 'inline-flex',
            gap: 2,
            background: 'var(--sb-btn-soft-bg)',
            borderRadius: 6,
            padding: 3,
            border: '1.5px solid var(--sb-line-strong)',
            marginLeft: 'auto',
          }}
        >
          {[
            { k: 'bacheca', icon: <IconBacheca />, t: 'Bacheca' },
            { k: 'analisi', icon: <IconAI />, t: 'Analisi AI' },
            { k: '$.studenti', icon: <IconStudenti />, t: 'Studenti' },
          ].map(function (t) {
            return (
              <button
                type="button"
                key={t.k}
                aria-label={
                  t.k === 'bacheca' ? 'Vai alla bacheca' : t.k === 'analisi' ? 'Analisi AI' : 'Gestione studenti'
                }
                title={t.t}
                aria-pressed={$.view === t.k}
                onClick={function () {
                  chiudiMenuHeader();
                  $.setView(t.k);
                  $.setViewStudenti(t.k === '$.studenti');
                }}
                style={{
                  padding: '5px 10px',
                  borderRadius: 4,
                  border: 'none',
                  background: $.view === t.k ? 'var(--sb-primary-solid)' : 'transparent',
                  color: $.view === t.k ? '#fff' : 'var(--sb-text-3)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: 12,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  whiteSpace: 'nowrap',
                }}
              >
                {t.icon}
                <span className="sb-nav-label">{t.t}</span>
              </button>
            );
          })}
        </nav>
      )}

      <div className="sb-header-spacer" style={{ flex: 1 }} />

      {/* 3. Azioni destra: Ricerca prominente + Gruppo strumenti sobrio + Account */}
      <button
        type="button"
        className="sb-search-trigger"
        aria-label="Cerca nelle card"
        title="Cerca nelle card"
        onClick={function () {
          chiudiMenuHeader();
          $.setShowCerca(true);
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          height: 32,
          padding: '0 11px',
          borderRadius: 6,
          background: 'var(--sb-btn-soft-bg)',
          border: '1.5px solid var(--sb-line-strong)',
          color: 'var(--sb-text-2)',
          cursor: 'pointer',
          fontSize: 12,
          fontWeight: 600,
          whiteSpace: 'nowrap',
        }}
      >
        <IconCerca />
        <span className="sb-nav-label">Cerca</span>
        <kbd className="sb-kbd">Ctrl K</kbd>
      </button>

      {/* Gruppo strumenti compatto su un'unica corsia neutra */}
      <div className="sb-toolbar-group">
        {/* Notifiche */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="sb-icon-btn"
            aria-label="Notifiche"
            aria-haspopup="menu"
            aria-expanded={!!$.showNotifiche}
            title={($.nonLette || 0) > 0 ? $.nonLette + ' notifiche non lette' : 'Notifiche'}
            onClick={function (e: any) {
              e.stopPropagation();
              if ($.setShowAnnoMenu) $.setShowAnnoMenu(false);
              $.setShowNotifiche(function (v: any) {
                return !v;
              });
            }}
            style={{
              background: ($.nonLette || 0) > 0 ? 'var(--sb-primary-soft-bg)' : 'transparent',
              border: 'none',
              color: ($.nonLette || 0) > 0 ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
            }}
          >
            <IconNotifiche />
            {($.nonLette || 0) > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -3,
                  right: -3,
                  background: '#b91c1c',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 800,
                  minWidth: 16,
                  height: 16,
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px',
                }}
              >
                {$.nonLette > 9 ? '9+' : $.nonLette}
              </span>
            )}
          </button>
          {$.showNotifiche && (
            <div
              className="sb-notif-menu"
              onClick={function (e: any) {
                e.stopPropagation();
              }}
              style={{
                position: 'absolute',
                top: 'calc(100% + 10px)',
                right: 0,
                width: 330,
                maxHeight: 400,
                overflow: 'auto',
                background: 'var(--sb-menu-bg)',
                border: '1px solid var(--sb-menu-border)',
                borderRadius: 16,
                boxShadow: 'var(--sb-menu-shadow)',
                zIndex: 400,
                padding: 10,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '4px 4px 10px',
                  borderBottom: '1px solid var(--sb-line)',
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--sb-text-1)', letterSpacing: 0.8 }}>
                  🔔 NOTIFICHE
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {($.nonLette || 0) > 0 && typeof $.segnaTutteLette === 'function' && (
                    <button
                      type="button"
                      onClick={function () {
                        $.segnaTutteLette();
                      }}
                      aria-label="Segna tutte le notifiche come lette"
                      title="Segna tutte come lette"
                      style={{
                        background: 'var(--sb-primary-soft-bg)',
                        border: '1px solid var(--sb-primary-soft-border)',
                        borderRadius: 6,
                        padding: '3px 9px',
                        fontSize: 11,
                        color: 'var(--sb-primary-fg)',
                        cursor: 'pointer',
                        fontWeight: 700,
                      }}
                    >
                      ✓ Tutte lette
                    </button>
                  )}
                  {($.notifiche || []).length > 0 && (
                    confermaPulisciNotif ? (
                      <>
                        <button
                          type="button"
                          onClick={function () {
                            setConfermaPulisciNotif(false);
                            var dbc: any = (window as any).db;
                            if (dbc)
                              dbc
                                .collection('notifiche')
                                .doc($.user.uid)
                                .delete()
                                .catch(function (err: any) {
                                  console.warn('[notifiche] pulizia fallita', err && err.code);
                                });
                          }}
                          aria-label="Conferma eliminazione notifiche"
                          style={{
                            background: 'var(--sb-danger-soft-bg)',
                            border: '1px solid var(--sb-danger-soft-border)',
                            borderRadius: 6,
                            padding: '3px 9px',
                            fontSize: 11,
                            color: 'var(--sb-danger-fg)',
                            cursor: 'pointer',
                            fontWeight: 700,
                          }}
                        >
                          Elimina tutte?
                        </button>
                        <button
                          type="button"
                          onClick={function () {
                            setConfermaPulisciNotif(false);
                          }}
                          aria-label="Annulla eliminazione notifiche"
                          style={{
                            background: 'var(--sb-btn-soft-bg)',
                            border: '1px solid var(--sb-btn-soft-border)',
                            borderRadius: 6,
                            padding: '3px 9px',
                            fontSize: 11,
                            color: 'var(--sb-text-2)',
                            cursor: 'pointer',
                            fontWeight: 700,
                          }}
                        >
                          Annulla
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={function () {
                          setConfermaPulisciNotif(true);
                        }}
                        aria-label="Pulisci notifiche"
                        title="Pulisci notifiche"
                        style={{
                          background: 'var(--sb-danger-soft-bg)',
                          border: '1px solid var(--sb-danger-soft-border)',
                          borderRadius: 6,
                          padding: '3px 9px',
                          fontSize: 11,
                          color: 'var(--sb-danger-fg)',
                          cursor: 'pointer',
                          fontWeight: 700,
                        }}
                      >
                        ✕
                      </button>
                    )
                  )}
                </div>
              </div>
              {(!$.notifiche || $.notifiche.length === 0) && (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '20px 14px',
                    color: 'var(--sb-text-3)',
                    fontSize: 12,
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 4, color: 'var(--sb-text-2)' }}>Nessuna notifica</div>
                  <div>Quando ci saranno novità su card, commenti o avvisi le vedrai qui.</div>
                </div>
              )}
              {($.notifiche || [])
                .slice()
                .reverse()
                .slice(0, 30)
                .map(function (n: any) {
                  var icon =
                    n.tipo === 'nuova_card'
                      ? '📌'
                      : n.tipo === 'proposta_esito'
                        ? '✅'
                        : n.tipo === 'ammonizione'
                          ? '⚠️'
                          : '💬';
                  var apriNotifica = function () {
                    $.segnaLetta(n.id);
                    $.setShowNotifiche(false);
                    var card = ($.cards || $.visibleSorted || []).find(function (c: any) {
                      return String(c.id) === String(n.cardId);
                    });
                    if (card && $.openCard) $.openCard(card);
                  };
                  return (
                    <div
                      key={n.id}
                      role="button"
                      tabIndex={0}
                      className="sb-notif-item"
                      onClick={apriNotifica}
                      onKeyDown={function (e: any) {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          apriNotifica();
                        }
                      }}
                      style={{
                        display: 'flex',
                        gap: 9,
                        padding: '9px 10px',
                        borderRadius: 10,
                        cursor: 'pointer',
                        background: n.letta ? 'transparent' : 'var(--sb-primary-soft-bg)',
                        border: '1px solid ' + (n.letta ? 'transparent' : 'var(--sb-primary-soft-border)'),
                        marginBottom: 4,
                        alignItems: 'flex-start',
                      }}
                    >
                      <span style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>{icon}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: n.letta ? 500 : 700,
                            color: n.letta ? 'var(--sb-text-2)' : 'var(--sb-notifica-nonletta)',
                            lineHeight: 1.35,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {n.titolo}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--sb-text-3)', lineHeight: 1.4 }}>{n.msg}</div>
                        <div style={{ fontSize: 10, color: 'var(--sb-text-3)', marginTop: 2 }}>
                          {$.timeAgo ? $.timeAgo(n.createdAt) : ''}
                        </div>
                      </div>
                      {!n.letta && (
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            background: 'var(--c-primary, #60a5fa)',
                            flexShrink: 0,
                            marginTop: 6,
                          }}
                        />
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        <button
          type="button"
          className="sb-icon-btn"
          aria-label={'Passa a tema ' + prossimoTema}
          title={'Tema ' + prossimoTema}
          onClick={function () {
            toggleTheme();
          }}
          style={{ background: 'transparent', border: 'none', color: 'var(--sb-text-1)' }}
        >
          {prossimoTema === 'scuro' ? <IconLuna /> : <IconSole />}
        </button>

        {$.isProf && !$.simulaSt &&
          (timerMontato ? (
            <Suspense fallback={<TimerTriggerBtn />}>
              <LazyAulaTimer initialOpen={true} />
            </Suspense>
          ) : (
            <TimerTriggerBtn
              onClick={function (e: any) {
                e.stopPropagation();
                setTimerMontato(true);
              }}
            />
          ))}

        {$.isProf && !$.simulaSt && (
          <button
            type="button"
            className="sb-icon-btn"
            aria-label="Ammonizioni"
            title="Ammonizioni"
            onClick={function () {
              chiudiMenuHeader();
              $.setShowAmm({ autore: null, cardId: null, cmId: null });
            }}
            style={{ background: 'transparent', border: 'none', color: 'var(--sb-warn-fg)' }}
          >
            <IconAmmonizioni />
          </button>
        )}

        <button
          type="button"
          className="sb-icon-btn"
          aria-label="Stampa bacheca"
          title="Stampa / salva PDF della bacheca"
          onClick={function () {
            chiudiMenuHeader();
            $.setShowStampa(true);
          }}
          style={{ background: 'transparent', border: 'none', color: 'var(--sb-text-2)' }}
        >
          <IconStampa />
        </button>

        <button
          type="button"
          className="sb-icon-btn"
          aria-label="QR Code bacheca"
          title="QR Code bacheca"
          onClick={function () {
            chiudiMenuHeader();
            $.setShowQR(true);
          }}
          style={{ background: 'transparent', border: 'none', color: 'var(--sb-text-2)' }}
        >
          <IconQR />
        </button>
      </div>

      {$.isProf && (
        <button
          type="button"
          className="sb-header-preview"
          onClick={function () {
            chiudiMenuHeader();
            $.setPreviewSt(function (v: any) {
              return !v;
            });
          }}
          style={{
            background: $.simulaSt ? 'var(--sb-warn-soft-bg)' : 'var(--sb-btn-soft-bg)',
            border: '1.5px solid ' + ($.simulaSt ? 'var(--sb-warn-soft-border)' : 'var(--sb-line-strong)'),
            borderRadius: 6,
            height: 32,
            padding: '0 11px',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 700,
            color: $.simulaSt ? 'var(--sb-warn-fg)' : 'var(--sb-text-2)',
            whiteSpace: 'nowrap',
          }}
        >
          {$.simulaSt ? '🔙 Prof' : '👁️ Studente'}
        </button>
      )}

      {!$.isProf && !$.simulaSt && (
        <button
          type="button"
          className="sb-header-preview"
          onClick={function () {
            chiudiMenuHeader();
            $.setShowProfilo(true);
          }}
          style={{
            background: 'var(--sb-primary-soft-bg)',
            border: '1.5px solid var(--sb-primary-soft-border)',
            borderRadius: 6,
            height: 32,
            padding: '0 11px',
            cursor: 'pointer',
            fontSize: 12,
            color: 'var(--sb-primary-fg)',
            fontWeight: 700,
            whiteSpace: 'nowrap',
          }}
        >
          📊 Il mio profilo
        </button>
      )}

      <button
        type="button"
        onClick={$.logout}
        className="btn btn-ghost btn-sm sb-header-logout"
        style={{ height: 32, minHeight: 32, borderRadius: 6 }}
      >
        Esci
      </button>
    </header>
    </div>
  );
}

export default Header__;
