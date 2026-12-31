// NuovaCardModal.tsx  ·  estratto da Modals.tsx (split Fase 2a)
// filterBtn ora vive in src/modals/filterBtn.ts (estratto con lo split):
// il vecchio monolite lo esponeva come globale di script; in un ES module
// va importato esplicitamente.
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { CARD_TEMPLATES, applicaTemplateCard } from '../utils/card-templates.ts';
import filterBtn from './filterBtn.ts';
import { S as SGlobal } from '../app-utils.tsx';
import { imgUsageKB, CARD_SIZE_LIMIT, cardJsonSize } from '../app-provider-helpers.ts';
import { metadati } from '../allegati-card-servizio.ts';
import { sbSafeUrl } from '../utils/format.ts';
import AllegatiPanel from './AllegatiPanel.tsx';
import OpzioniSondaggio from './OpzioniSondaggio.tsx';
import FocusTrap from './focusTrap.tsx';

var LazyQuizBuilder = lazy(function () {
  return import('./QuizBuilder.tsx');
});

function NuovaCardModal(props: any) {
  var showModal = !!props.showModal;
  var showAiQuizGen = !!props.showAiQuizGen;
  var setShowModal = props.setShowModal,
    editMode = props.editMode,
    setEditMode = props.setEditMode;
  var [pendingTpl, setPendingTpl] = useState<string | null>(null);

  useEffect(
    function () {
      if (!showModal) setPendingTpl(null);
    },
    [showModal]
  );

  useEffect(
    function () {
      if (!showModal || showAiQuizGen || typeof setShowModal !== 'function') return;
      function onKeyDown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
          e.stopImmediatePropagation();
          e.stopPropagation();
          setShowModal(false);
          if (editMode && typeof setEditMode === 'function') setEditMode(null);
        }
      }
      document.addEventListener('keydown', onKeyDown, true);
      return function () {
        document.removeEventListener('keydown', onKeyDown, true);
      };
    },
    [showModal, showAiQuizGen, setShowModal, editMode, setEditMode]
  );

  var form = props.form;
  var copertina = form ? form.copertina || null : null;
  var copertinaThumb = form ? form.copertinaThumb || null : null;
  var immagini = form ? form.immagini || [] : [];
  var allegatiRaw = form ? form.allegati : null;
  var tipo = form ? form.tipo : undefined;
  var titolo = form ? form.titolo || '' : '';
  var testo = form ? form.testo || '' : '';
  var links = form ? form.links || [] : [];
  var classi = form ? form.classi || [] : [];
  var opzioni = form ? form.opzioni || [] : [];
  var quizDomande = form ? form.quizDomande || [] : [];

  // Memoizza i calcoli pesanti su base64/JSON prima dell'early return (Rules of Hooks):
  // digitare nel titolo o nel testo non ri-serializza più ~900 KB di immagini a ogni tasto.
  var hasForm = !!form;
  var imgKb = useMemo(
    function () {
      if (!showModal || !hasForm) return 0;
      return Math.round(imgUsageKB(copertina, immagini, copertinaThumb));
    },
    [showModal, hasForm, copertina, immagini, copertinaThumb]
  );
  var mediaBytes = useMemo(
    function () {
      if (!showModal || !hasForm) return 0;
      return cardJsonSize({
        copertina: copertina,
        copertinaThumb: copertinaThumb,
        immagini: immagini,
      });
    },
    [showModal, hasForm, copertina, copertinaThumb, immagini]
  );
  var allegatiMeta = useMemo(
    function () {
      if (!showModal || !Array.isArray(allegatiRaw)) return [];
      return allegatiRaw.map(metadati);
    },
    [showModal, allegatiRaw]
  );
  var textBytes = useMemo(
    function () {
      if (!showModal || !form) return 0;
      return cardJsonSize({
        tipo: tipo,
        titolo: titolo,
        testo: testo,
        links: links,
        classi: classi,
        opzioni: opzioni,
        quizDomande: quizDomande,
        allegati: allegatiMeta,
      });
    },
    [showModal, form, tipo, titolo, testo, links, classi, opzioni, quizDomande, allegatiMeta]
  );

  if (!showModal) return null;
  var isProf = props.isProf,
    setForm = props.setForm;
  var S = props.S || SGlobal,
    CLASSI_LIST = props.CLASSI_LIST || [];
  var addCard = props.addCard,
    handleImgUpload = props.handleImgUpload;
  var rimuoviImmagine = props.rimuoviImmagine,
    setDidascalia = props.setDidascalia;
  var imgUploading = props.imgUploading;
  var handleAllegatiUpload = props.handleAllegatiUpload,
    handleRimuoviAllegato = props.handleRimuoviAllegato;
  var allegatiUploading = props.allegatiUploading;
  // KB del DOCUMENTO (base64), non del file: stessa unità del guard ~900KB.
  var imgKbColor = imgKb > 750 ? 'var(--sb-danger-fg)' : imgKb > 500 ? 'var(--sb-warn-fg)' : 'var(--sb-text-3)';
  var imgKbWarn = imgKb > 750 ? ' ⚠️ vicino al limite card' : imgKb > 500 ? ' — qualità ridotta' : '';
  var allegatiLista = Array.isArray(allegatiRaw) ? allegatiRaw : [];
  var limiteKB = Math.round(CARD_SIZE_LIMIT / 1024);
  // len("{A,B}") === len("{A}") + len("{B}") - 1: identico al byte a cardJsonSize(docStimato).
  var pesoBytes = textBytes > 0 && mediaBytes > 0 ? textBytes + mediaBytes - 1 : textBytes + mediaBytes;
  var pesoKB = Math.round(pesoBytes / 1024);
  var pesoPct = Math.min(100, Math.round((pesoBytes / CARD_SIZE_LIMIT) * 100));
  var oltreLimite = pesoBytes > CARD_SIZE_LIMIT;
  var mostraRiepilogo = imgKb > 0 || allegatiLista.length > 0 || pesoPct >= 50 || !!imgUploading || !!allegatiUploading;
  var salvaDisabilitato = !form.titolo.trim() || oltreLimite || !!imgUploading || !!allegatiUploading;
  return (
    <div
      className="sb-sheet-backdrop"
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
        padding: 16,
      }}
      onPointerDown={function (e: any) {
        // Solo un click che PARTE dal backdrop può chiuderla. Se parte dentro la
        // modale (es. selezione testo mentre si scrive) e finisce sul backdrop,
        // il click si risolve sull'antenato comune (il backdrop): senza questo
        // flag la modale si chiuderebbe da sola perdendo il testo scritto.
        if (e.target === e.currentTarget) e.currentTarget.dataset.sbDismiss = '1';
        else delete e.currentTarget.dataset.sbDismiss;
      }}
      onClick={function (e: any) {
        if (e.currentTarget.dataset.sbDismiss !== '1') return;
        delete e.currentTarget.dataset.sbDismiss;
        setShowModal(false);
        if (editMode) setEditMode(null);
      }}
    >
      <FocusTrap>
        <div
          className="modal-inner"
          role="dialog"
          aria-modal="true"
          aria-labelledby="nuova-card-modal-title"
          style={{
            background: 'var(--sb-dialog-bg)',
            borderRadius: 10,
            padding: 20,
            width: '100%',
            maxWidth: 540,
            maxHeight: '90vh',
            overflow: 'auto',
            border: '1px solid var(--sb-line-strong)',
            boxShadow: 'var(--sb-panel-shadow)',
          }}
          onClick={function (e: any) {
            e.stopPropagation();
          }}
        >
          {
            <div
              className="sb-mobile-handle"
              style={{
                width: 32,
                height: 3,
                background: 'var(--sb-line-strong)',
                borderRadius: 4,
                margin: '0 auto 16px',
              }}
            />
          }
          <div className="sb-modal-header" style={{ marginBottom: 4 }}>
            <h3 id="nuova-card-modal-title" className="sb-modal-title" style={{ fontSize: 15 }}>
              {editMode ? '✏️ Modifica card' : !isProf ? '💡 Proponi una card' : '➕ Nuova card'}
            </h3>
            <button
              type="button"
              className="sb-modal-close"
              aria-label="Chiudi modale"
              onClick={function () {
                setShowModal(false);
                if (editMode) setEditMode(null);
              }}
            >
              ✕
            </button>
          </div>
          {!editMode && props.bozzaAttiva && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: 'var(--sb-primary-soft-bg)',
                border: '1px solid var(--sb-primary-soft-border)',
                borderRadius: 6,
                padding: '4px 12px',
                fontSize: 11,
                color: 'var(--sb-primary-fg)',
                fontWeight: 700,
                marginBottom: 12,
              }}
            >
              <span>📋 Bozza attiva</span>
              <span style={{ flex: 1 }} />
              <button
                type="button"
                aria-label="Scarta bozza"
                title="Scarta la bozza e ricomincia da zero"
                onClick={function () {
                  if (props.scartaBozza) props.scartaBozza();
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--sb-text-3)',
                  cursor: 'pointer',
                  fontSize: 13,
                  lineHeight: 1,
                  padding: '1px 4px',
                }}
              >
                ✕
              </button>
            </div>
          )}
          {!isProf && !editMode && (
            <p style={{ margin: '0 0 14px', color: 'var(--sb-text-3)', fontSize: 11 }}>
              La tua proposta sarà visibile dopo l'approvazione del prof
            </p>
          )}
          {isProf && !editMode && (
            <div style={{ marginBottom: 12 }} aria-label="Modelli rapidi">
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: 'var(--sb-text-3)',
                  marginBottom: 5,
                  letterSpacing: 0.4,
                }}
              >
                ⚡ MODELLI RAPIDI
              </div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {CARD_TEMPLATES.map(function (tpl) {
                  var attivo = pendingTpl === tpl.id;
                  return (
                    <button
                      type="button"
                      key={tpl.id}
                      onClick={function () {
                        var hasContent = !!(String(form.titolo || '').trim() || String(form.testo || '').trim());
                        if (hasContent) {
                          setPendingTpl(tpl.id);
                          return;
                        }
                        setPendingTpl(null);
                        setForm(function (p: any) {
                          return applicaTemplateCard(p, tpl.id);
                        });
                      }}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 6,
                        border: '1px solid ' + (attivo ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                        background: attivo ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                        color: attivo ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {tpl.icon + ' ' + tpl.label}
                    </button>
                  );
                })}
              </div>
              {pendingTpl && (function () {
                var tpl = CARD_TEMPLATES.find(function (t) {
                  return t.id === pendingTpl;
                });
                if (!tpl) return null;
                var tplId = tpl.id;
                return (
                  <div
                    role="status"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                      marginTop: 7,
                      padding: '6px 10px',
                      borderRadius: 8,
                      background: 'var(--sb-warn-soft-bg)',
                      border: '1px solid var(--sb-warn-soft-border)',
                      fontSize: 11,
                      color: 'var(--sb-warn-fg)',
                    }}
                  >
                    <span style={{ flex: 1, minWidth: 150 }}>
                      Sostituire titolo e testo con &ldquo;{tpl.label}&rdquo;?
                    </span>
                    <button
                      type="button"
                      onClick={function () {
                        setForm(function (p: any) {
                          return applicaTemplateCard(p, tplId);
                        });
                        setPendingTpl(null);
                      }}
                      style={{
                        padding: '3px 9px',
                        borderRadius: 6,
                        border: '1px solid var(--sb-primary-soft-border)',
                        background: 'var(--sb-primary-soft-bg)',
                        color: 'var(--sb-primary-fg)',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Applica
                    </button>
                    <button
                      type="button"
                      onClick={function () {
                        setPendingTpl(null);
                      }}
                      style={{
                        padding: '3px 9px',
                        borderRadius: 6,
                        border: '1px solid var(--sb-line)',
                        background: 'var(--sb-btn-soft-bg)',
                        color: 'var(--sb-text-2)',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Annulla
                    </button>
                  </div>
                );
              })()}
            </div>
          )}
          {isProf && (
            <div style={{ display: 'flex', gap: 5, marginBottom: 14, flexWrap: 'wrap' }}>
              {[
                { v: 'domanda', i: '💬' },
                { v: 'sondaggio', i: '🗳️' },
                { v: 'quiz', i: '🧩' },
              ].map(function (t: any) {
                var sel = (form.tipo || 'domanda') === t.v;
                return (
                  <button
                    type="button"
                    key={t.v}
                    aria-pressed={sel}
                    onClick={function () {
                      setForm(function (p: any) {
                        return Object.assign({}, p, { tipo: t.v });
                      });
                    }}
                    style={{
                      flex: '1 1 auto',
                      minWidth: 70,
                      padding: '8px 4px',
                      border: '1px solid ' + (sel ? 'var(--sb-primary-soft-border)' : 'var(--sb-line)'),
                      borderRadius: 6,
                      background: sel ? 'var(--sb-primary-soft-bg)' : 'var(--sb-btn-soft-bg)',
                      cursor: 'pointer',
                      fontWeight: 700,
                      fontSize: 11,
                      color: sel ? 'var(--sb-primary-fg)' : 'var(--sb-text-2)',
                    }}
                  >
                    {t.i + ' ' + t.v}
                  </button>
                );
              })}
            </div>
          )}
          {
            <div style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <label className="u-label">TITOLO *</label>
                {form.titolo && form.titolo.length >= 180 && (
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: form.titolo.length >= 240 ? 'var(--sb-warn-fg)' : 'var(--sb-text-3)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {form.titolo.length + '/250'}
                  </span>
                )}
              </div>
              {
                <input
                  value={form.titolo}
                  maxLength={250}
                  onChange={function (e: any) {
                    var val = e.target.value;
                    setForm(function (p: any) {
                      return Object.assign({}, p, { titolo: val });
                    });
                  }}
                  placeholder="Es. Riflessione su…"
                  aria-label="Titolo della card"
                  style={S.input}
                />
              }
            </div>
          }
          {
            <div style={{ marginBottom: 10 }}>
              {
                <label className="u-label" style={{ display: 'block', marginBottom: 4 }}>
                  TESTO
                </label>
              }
              {
                <textarea
                  value={form.testo}
                  onChange={function (e: any) {
                    var val = e.target.value;
                    setForm(function (p: any) {
                      return Object.assign({}, p, { testo: val });
                    });
                  }}
                  rows={3}
                  placeholder="Descrizione, spunti…"
                  aria-label="Testo della card"
                  style={Object.assign({}, S.input, { resize: 'vertical', minHeight: 74, minWidth: '100%' })}
                />
              }
            </div>
          }
          {isProf && (
            <div style={{ marginBottom: 10 }}>
              {
                <label className="u-label" style={{ display: 'block', marginBottom: 6 }}>
                  🏫 VISIBILE A
                </label>
              }
              {
                <p style={{ fontSize: 11, color: 'var(--sb-text-3)', marginBottom: 8 }}>
                  Nessuna selezione = visibile solo al prof.
                </p>
              }
              {
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {
                    <button
                      type="button"
                      aria-pressed={!!(form.classi && form.classi.indexOf('TUTTE') >= 0)}
                      onClick={function () {
                        setForm(function (f: any) {
                          var isAll = f.classi && f.classi.indexOf('TUTTE') >= 0;
                          return Object.assign({}, f, { classi: isAll ? [] : ['TUTTE'] });
                        });
                      }}
                      style={Object.assign({}, filterBtn(form.classi && form.classi.indexOf('TUTTE') >= 0), {
                        fontSize: 11,
                        padding: '3px 9px',
                      })}
                    >
                      {(form.classi && form.classi.indexOf('TUTTE') >= 0 ? '✓ ' : '') + 'TUTTE LE CLASSI'}
                    </button>
                  }
                  {CLASSI_LIST.map(function (cl: any) {
                    var sel = form.classi && form.classi.indexOf(cl) >= 0 && form.classi.indexOf('TUTTE') < 0;
                    return (
                      <button
                        type="button"
                        key={cl}
                        aria-pressed={!!sel}
                        onClick={function () {
                          setForm(function (f: any) {
                            var cur = (f.classi || []).filter(function (x: any) {
                              return x !== 'TUTTE';
                            });
                            var idx = cur.indexOf(cl);
                            var next =
                              idx >= 0
                                ? cur.filter(function (x: any) {
                                    return x !== cl;
                                  })
                                : cur.concat([cl]);
                            // Selezionare una classe che era esclusa vale come «sì»:
                            // tenere l'esclusione la renderebbe invisibile proprio alla
                            // classe appena scelta, con la card che sparisce dalla bacheca
                            // e nessun avviso (nel criterio l'esclusione vince).
                            var escluse =
                              idx >= 0
                                ? f.classiEscluse || []
                                : (f.classiEscluse || []).filter(function (x: any) {
                                    return x !== cl;
                                  });
                            return Object.assign({}, f, { classi: next, classiEscluse: escluse });
                          });
                        }}
                        style={Object.assign({}, filterBtn(sel), { fontSize: 11, padding: '3px 9px' })}
                      >
                        {(sel ? '✓ ' : '') + cl}
                      </button>
                    );
                  })}
                </div>
              }
              {form.classi && form.classi.length === 0 && (
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 11,
                    color: 'var(--sb-danger-fg)',
                    background: 'var(--sb-danger-soft-bg)',
                    padding: '5px 10px',
                    borderRadius: 8,
                  }}
                >
                  ⚠️ Nessuna classe: visibile solo al prof
                </div>
              )}
              {
                // Classi escluse: nate da "Solo dalla classe X" nella bacheca.
                // Devono essere visibili e rimuovibili qui, altrimenti
                // l'esclusione è irreversibile dalla UI: il docente esclude per
                // errore, corregge le classi, e la card resta esclusa per sempre
                // senza nessun modo per recuperarla.
                (form.classiEscluse || []).length > 0 && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--sb-danger-soft-bg)',
                      border: '1px solid var(--sb-danger-soft-border)',
                    }}
                  >
                    <div style={{ fontSize: 10, color: 'var(--sb-text-2)', marginBottom: 4 }}>
                      🚫 NON PER QUESTE CLASSI (toccate ✕ per rimetterle)
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {form.classiEscluse.map(function (cl: any) {
                        return (
                          <button
                            type="button"
                            key={'ex-' + cl}
                            aria-label={'Rimuovi esclusione ' + cl}
                            onClick={function () {
                              setForm(function (f: any) {
                                return Object.assign({}, f, {
                                  classiEscluse: (f.classiEscluse || []).filter(function (x: any) {
                                    return x !== cl;
                                  }),
                                });
                              });
                            }}
                            style={{
                              fontSize: 11,
                              padding: '2px 9px',
                              borderRadius: 6,
                              background: 'var(--sb-danger-soft-bg)',
                              border: '1px solid var(--sb-danger-soft-border)',
                              color: 'var(--sb-danger-fg)',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {cl} ✕
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )
              }
            </div>
          )}
{
            <div style={{ marginBottom: 10 }}>
              {
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}
                >
                  {<label className="u-label">🔗 LINK</label>}
                  {(form.links || []).length < 10 && (
                    <button
                      type="button"
                      onClick={function () {
                        setForm(function (p: any) {
                          return Object.assign({}, p, { links: (p.links || []).concat([{ url: '', label: '' }]) });
                        });
                      }}
                      style={{
                        background: 'var(--sb-primary-soft-bg)',
                        border: '1px solid var(--sb-primary-soft-border)',
                        borderRadius: 6,
                        padding: '3px 11px',
                        cursor: 'pointer',
                        fontSize: 11,
                        color: 'var(--sb-primary-fg)',
                        fontWeight: 700,
                      }}
                    >
                      + Aggiungi
                    </button>
                  )}
                </div>
              }
              {(form.links || []).map(function (l: any, i: number) {
                return (
                  <div
                    key={i}
                    style={{
                      background: 'var(--sb-surface)',
                      border: '1px solid var(--sb-line)',
                      borderRadius: 8,
                      padding: '8px 10px',
                      marginBottom: 6,
                    }}
                  >
                    {
                      <div style={{ display: 'flex', gap: 5, marginBottom: 5 }}>
                        {
                          <input
                            value={l.url}
                            onChange={function (e: any) {
                              var val = e.target.value;
                              setForm(function (p: any) {
                                var ls = p.links.map(function (x: any, j: number) {
                                  return j === i ? Object.assign({}, x, { url: val }) : x;
                                });
                                return Object.assign({}, p, { links: ls });
                              });
                            }}
                            placeholder="https://…"
                            aria-label="URL del link"
                            style={Object.assign({}, S.input, { flex: 1 })}
                          />
                        }
                        {(form.links || []).length > 1 && (
                          <button
                            type="button"
                            aria-label="Rimuovi link"
                            onClick={function () {
                              setForm(function (p: any) {
                                return Object.assign({}, p, {
                                  links: p.links.filter(function (_: any, j: number) {
                                    return j !== i;
                                  }),
                                });
                              });
                            }}
                            className="icon-del"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    }
                    {
                      <input
                        value={l.label}
                        onChange={function (e: any) {
                          var val = e.target.value;
                          setForm(function (p: any) {
                            var ls = p.links.map(function (x: any, j: number) {
                              return j === i ? Object.assign({}, x, { label: val }) : x;
                            });
                            return Object.assign({}, p, { links: ls });
                          });
                        }}
                        placeholder="Etichetta (es. Wikipedia, Video…)"
                        aria-label="Etichetta del link"
                        style={Object.assign({}, S.input, { fontSize: 11 })}
                      />
                    }
                    {(function () {
                      var urlTrim = String((l && l.url) || '').trim();
                      if (!urlTrim || sbSafeUrl(urlTrim)) return null;
                      var senzaSchema = !/^[a-z][a-z0-9+.-]*:/i.test(urlTrim);
                      return (
                        <div
                          role="alert"
                          style={{
                            marginTop: 5,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                            fontSize: 11,
                            color: 'var(--sb-danger-fg)',
                            fontWeight: 600,
                          }}
                        >
                          <span>⚠️ URL non valido: usa un indirizzo http:// o https://</span>
                          {senzaSchema && (
                            <button
                              type="button"
                              onClick={function () {
                                setForm(function (p: any) {
                                  var ls = p.links.map(function (x: any, j: number) {
                                    return j === i ? Object.assign({}, x, { url: 'https://' + urlTrim }) : x;
                                  });
                                  return Object.assign({}, p, { links: ls });
                                });
                              }}
                              style={{
                                background: 'var(--sb-primary-soft-bg)',
                                border: '1px solid var(--sb-primary-soft-border)',
                                borderRadius: 6,
                                padding: '2px 9px',
                                fontSize: 10.5,
                                fontWeight: 700,
                                color: 'var(--sb-primary-fg)',
                                cursor: 'pointer',
                              }}
                            >
                              + https://
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          }
          {
            <div style={{ marginBottom: 10 }}>
              {
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}
                >
                  {<label className="u-label">🖼️ IMMAGINI</label>}
                  {imgKb > 0 ? (
                    <span style={{ fontSize: 11, color: imgKbColor, fontWeight: 700 }}>{imgKb + ' KB' + imgKbWarn}</span>
                  ) : (
                    <span style={{ fontSize: 11, color: 'var(--sb-text-3)' }}>
                      Budget card ~900KB · qualità automatica
                    </span>
                  )}
                </div>
              }
              {
                <div style={{ marginBottom: 8 }}>
                  {
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--sb-text-2)', marginBottom: 5 }}>
                      {form.copertina ? '✅ Copertina caricata' : '📌 Copertina card (opzionale)'}
                    </div>
                  }
                  {form.copertina ? (
                    <div style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', marginBottom: 4 }}>
                      {
                        <img
                          src={form.copertina}
                          alt="copertina"
                          style={{
                            width: '100%',
                            maxHeight: 140,
                            objectFit: 'cover',
                            display: 'block',
                            borderRadius: 8,
                          }}
                        />
                      }
                      {
                        <button
                          type="button"
                          aria-label="Rimuovi copertina"
                          onClick={function () {
                            setForm(function (p: any) {
                              return Object.assign({}, p, { copertina: null, copertinaThumb: null });
                            });
                          }}
                          style={{
                            position: 'absolute',
                            top: 6,
                            right: 6,
                            background: 'rgba(0,0,0,.7)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '50%',
                            width: 36,
                            height: 36,
                            cursor: 'pointer',
                            fontSize: 13,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                          }}
                        >
                          ×
                        </button>
                      }
                    </div>
                  ) : (
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        background: 'var(--sb-surface)',
                        border: '1px dashed var(--sb-line-strong)',
                        borderRadius: 8,
                        padding: '9px 12px',
                        cursor: 'pointer',
                      }}
                    >
                      {<span style={{ fontSize: 18 }}>🖼️</span>}
                      {
                        <span style={{ fontSize: 12, color: 'var(--sb-text-2)' }}>
                          Clicca per scegliere immagine di copertina
                        </span>
                      }
                      {
                        <input
                          type="file"
                          className="sr-only"
                          accept="image/*"
                          onChange={function (e: any) {
                            handleImgUpload(e, true);
                          }}
                        />
                      }
                    </label>
                  )}
                </div>
              }
              {(form.immagini || []).length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                  {(form.immagini || []).map(function (img: any) {
                    return (
                      <div key={img.id} style={{ position: 'relative', width: 72, flexShrink: 0 }}>
                        {
                          <img
                            src={img.url}
                            alt=""
                            style={{
                              width: 72,
                              height: 56,
                              objectFit: 'cover',
                              borderRadius: 7,
                              display: 'block',
                              border: '1px solid var(--sb-line)',
                            }}
                          />
                        }
                        {
                          <input
                            value={img.didascalia || ''}
                            onChange={function (e: any) {
                              setDidascalia(img.id, e.target.value);
                            }}
                            placeholder="Didascalia"
                            aria-label="Didascalia immagine"
                            style={{
                              width: '100%',
                              padding: '2px 4px',
                              fontSize: 11,
                              background: 'var(--sb-input-bg)',
                              border: '1px solid var(--sb-input-border)',
                              color: 'var(--sb-text-1)',
                              borderRadius: '0 0 7px 7px',
                              marginTop: -1,
                            }}
                          />
                        }
                        {
                          <button
                            type="button"
                            aria-label="Rimuovi immagine"
                            onClick={function () {
                              rimuoviImmagine(img.id);
                            }}
                            style={{
                              position: 'absolute',
                              top: 2,
                              right: 2,
                              background: 'rgba(0,0,0,.7)',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '50%',
                              width: 24,
                              height: 24,
                              cursor: 'pointer',
                              fontSize: 13,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              lineHeight: 1,
                            }}
                          >
                            ×
                          </button>
                        }
                      </div>
                    );
                  })}
                </div>
              )}
              {(form.immagini || []).length < 5 && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'var(--sb-surface)',
                    border: '1px dashed var(--sb-line-strong)',
                    borderRadius: 8,
                    padding: '6px 10px',
                    cursor: 'pointer',
                    fontSize: 11,
                    color: 'var(--sb-text-2)',
                  }}
                >
                  {imgUploading ? (
                    <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⚙️</span>
                  ) : (
                    '📎'
                  )}
                  {imgUploading
                    ? 'Caricamento…'
                    : '+ Aggiungi immagine' +
                      (form.immagini && form.immagini.length > 0
                        ? ' (' + (5 - (form.immagini || []).length) + ' rimaste)'
                        : '')}
                  {
                    <input
                      type="file"
                      className="sr-only"
                      accept="image/*"
                      multiple={true}
                      disabled={imgUploading}
                      onChange={function (e: any) {
                        handleImgUpload(e, false);
                      }}
                    />
                  }
                </label>
              )}
            </div>
          }
          {isProf && (
            <AllegatiPanel
              form={form}
              allegatiUploading={allegatiUploading}
              handleAllegatiUpload={handleAllegatiUpload}
              handleRimuoviAllegato={handleRimuoviAllegato}
            />
          )}
          {form.tipo === 'sondaggio' && <OpzioniSondaggio form={form} setForm={setForm} S={S} />}
          {/* Solo docente: le regole non vietano `quizDomande` in una proposta, quindi senza
              questo gate lo studente potrebbe proporre un quiz — e farlo comparire con il
              badge "🤖 Supporto IA" su domande scritte a mano (il flag `ai` è suo). Il
              tipo di card `quiz` è già sceltabile solo dal docente (i gate isProf qui e
              in CardDetail), ma il pannello andava protetto per lo stesso motivo di
              `allegati`. NOTA: questo è un commento JSX, non un `//`: un `//` fra i
              figli di un elemento React viene RENDUTO come testo e la nota
              compariva in pagina. Non riproporre qui la forma `//`. */}
          {isProf && form.tipo === 'quiz' && (
            <Suspense fallback={null}>
              <LazyQuizBuilder form={form} setForm={setForm} S={S} setShowAiQuizGen={props.setShowAiQuizGen} />
            </Suspense>
          )}
          {mostraRiepilogo && (
            <div
              style={{
                marginTop: 6,
                marginBottom: 8,
                padding: '10px 12px',
                borderRadius: 8,
                background: oltreLimite ? 'var(--sb-danger-soft-bg)' : 'var(--sb-surface)',
                border: '1px solid ' + (oltreLimite ? 'var(--sb-danger-soft-border)' : 'var(--sb-line)'),
                fontSize: 11.5,
                color: 'var(--sb-text-2)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontWeight: 700, color: oltreLimite ? 'var(--sb-danger-fg)' : 'var(--sb-text-1)' }}>
                  {'📦 Peso card: ' + pesoKB + ' / ' + limiteKB + ' KB'}
                </span>
                <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700, color: oltreLimite ? 'var(--sb-danger-fg)' : pesoPct >= 75 ? 'var(--sb-warn-fg)' : 'var(--sb-text-3)' }}>
                  {pesoPct + '%'}
                </span>
              </div>
              <div
                style={{
                  height: 6,
                  borderRadius: 6,
                  background: 'var(--sb-track-bg)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: pesoPct + '%',
                    borderRadius: 6,
                    background: oltreLimite
                      ? 'var(--sb-danger-fg)'
                      : pesoPct >= 75
                        ? 'var(--sb-warn-fg)'
                        : 'var(--sb-primary-fg)',
                    transition: 'width .2s ease',
                  }}
                />
              </div>
              {oltreLimite && (
                <div role="alert" style={{ marginTop: 6, color: 'var(--sb-danger-fg)', fontWeight: 700 }}>
                  ⚠️ Superato il limite di ~900 KB: riduci o rimuovi qualche immagine prima di salvare.
                </div>
              )}
              {isProf && (allegatiLista.length > 0 || allegatiUploading) && (
                <div style={{ marginTop: 6, color: 'var(--sb-text-3)' }}>
                  {allegatiUploading
                    ? '📎 Caricamento allegati in corso…'
                    : allegatiLista.length === 1
                      ? '📎 1 allegato pronto (salvato separatamente)'
                      : '📎 ' + allegatiLista.length + ' allegati pronti (salvati separatamente)'}
                </div>
              )}
            </div>
          )}
          {
            <button
              type="button"
              onClick={addCard}
              disabled={salvaDisabilitato}
              style={{
                width: '100%',
                padding: 13,
                marginTop: 4,
                background: !salvaDisabilitato ? 'var(--sb-accent-grad)' : 'var(--sb-btn-soft-bg)',
                color: !salvaDisabilitato ? '#fff' : 'var(--sb-text-3)',
                border: 'none',
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 800,
                cursor: !salvaDisabilitato ? 'pointer' : 'not-allowed',
              }}
            >
              {editMode ? '💾 Salva modifiche' : !isProf ? '📤 Invia proposta' : '✅ Crea card'}
            </button>
          }
        </div>
      </FocusTrap>
    </div>
  );
}

export default NuovaCardModal;
