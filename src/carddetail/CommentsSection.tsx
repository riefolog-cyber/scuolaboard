// CommentsSection.tsx · ScuolaBoard · pannello estratto da CardDetail
import { memo, useMemo } from 'react';
import { classeContestoCommenti, commentiVisibili, mostraTuttiCommenti } from '../commenti-classe.ts';

function CommentsSection({ $, c }: any) {
  var isLight = !!$.isLight;
  // I commenti sono indipendenti per classe: la stessa card mostra discussioni
  // diverse in classi diverse. Il contesto è la classe di chi guarda (studente:
  // la sua; prof: il filtro bacheca; simulaSt: l'anteprima). Il docente senza
  // filtro vede tutto con l'etichetta della classe; gli altri vedono solo la
  // propria classe + i commenti legacy senza classe (visibili a tutti).
  var contesto = classeContestoCommenti($);
  var tutti = mostraTuttiCommenti($);
  var visibili = useMemo(
    function () {
      return commentiVisibili(c.commenti, contesto, tutti);
    },
    [c.commenti, contesto, tutti]
  );
  // Rendering ricorsivo di un commento e delle sue risposte (thread nidificato).
  // parentId = id dell'item GENITORE (usato da executeDelReply per cancellare
  // una risposta dalla lista del genitore, a qualsiasi profondità).
  // idx = posizione tra i fratelli (fallback key per item legacy senza id).
  function renderItem(item: any, depth: number, parentId: any, idx: any) {
    var vn = $.user ? $.myName($.user) : '';
    var isMyCm = item.autore && vn && String(item.autore).trim() === String(vn).trim();
    // Modifica/elimina: sempre sul proprio commento; il prof (non in
    // simulazione studente) può farlo anche sui commenti altrui.
    var canManage = isMyCm || ($.isProf && !$.simulaSt);
    var isEditing = $.editingCm && String($.editingCm.id) === String(item.id);
    var isReplying = $.replyTo && String($.replyTo.id) === String(item.id);
    var isReply = depth > 0;
    var itemKey = item.id != null ? String(item.id) : 'it-' + depth + '-' + (idx == null ? 'x' : idx);
    var bubbleBg = isReply ? 'var(--sb-bubble-reply)' : 'var(--sb-bubble)';
    var bubbleBorder = isReply ? 'rgba(var(--c-primary-rgb),.15)' : 'var(--sb-bubble-border)';
    return (
      <div
        key={itemKey}
        style={{
          marginLeft: isReply ? 12 : 0,
          borderLeft: isReply ? '2px solid rgba(var(--c-primary-rgb),.18)' : 'none',
          paddingLeft: isReply ? 10 : 0,
          marginTop: isReply ? 6 : 0,
        }}
      >
        <div
          style={{
            background: bubbleBg,
            border: '1px solid ' + bubbleBorder,
            borderRadius: 14,
            padding: '10px 14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 4,
            }}
          >
            <span style={{ fontWeight: 700, fontSize: isReply ? 11.5 : 12.5, color: 'var(--sb-primary-fg)' }}>
              {isReply && <span style={{ color: 'var(--sb-primary-fg)', opacity: 0.7, marginRight: 4 }}>↳</span>}
              {item.autore || 'Anonimo'}
              {item.modificato ? ' ✎' : ''}
              {tutti && item.classe && (
                <span
                  title={'Classe ' + item.classe}
                  style={{
                    marginLeft: 6,
                    fontSize: 10,
                    fontWeight: 800,
                    background: 'var(--sb-warn-soft-bg)',
                    border: '1px solid var(--sb-warn-soft-border)',
                    color: 'var(--sb-warn-fg)',
                    borderRadius: 999,
                    padding: '1px 7px',
                  }}
                >
                  {item.classe}
                </span>
              )}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 10.5, color: 'var(--sb-text-3)' }}>{$.timeAgo(item.data)}</span>
              {!isEditing && (
                <button
                  type="button"
                  onClick={function (e: any) {
                    e.stopPropagation();
                    $.setReplyTo({ id: item.id, autore: item.autore });
                    $.setReplyTesto('');
                  }}
                  aria-label="Rispondi"
                  title="Rispondi"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--sb-primary-fg)',
                    cursor: 'pointer',
                    fontSize: 12,
                    minWidth: 26,
                    minHeight: 26,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 8,
                    padding: '2px 4px',
                    lineHeight: 1,
                  }}
                >
                  ↩️
                </button>
              )}
              {canManage && !isEditing && (
                <button
                  type="button"
                  onClick={function (e: any) {
                    e.stopPropagation();
                    $.setEditingCm({ id: item.id, testo: item.testo });
                  }}
                  aria-label="Modifica commento"
                  title="Modifica commento"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--sb-primary-fg)',
                    cursor: 'pointer',
                    fontSize: 12,
                    minWidth: 26,
                    minHeight: 26,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 8,
                    padding: '2px 4px',
                    lineHeight: 1,
                  }}
                >
                  ✏️
                </button>
              )}
              {canManage && !isEditing && (
                <button
                  type="button"
                  onClick={function (e: any) {
                    e.stopPropagation();
                    $.setConfirmDel(
                      isReply
                        ? { type: 'reply', cardId: c.id, cmId: parentId, id: item.id }
                        : { type: 'comment', cardId: c.id, id: item.id }
                    );
                  }}
                  aria-label="Elimina commento"
                  title="Elimina commento"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--sb-danger-fg)',
                    cursor: 'pointer',
                    fontSize: 12,
                    minWidth: 26,
                    minHeight: 26,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 8,
                    padding: '2px 4px',
                    lineHeight: 1,
                  }}
                >
                  🗑️
                </button>
              )}
            </span>
          </div>
          {isEditing ? (
            <div>
              <textarea
                value={$.editingCm.testo}
                onInput={function (e: any) {
                  $.setEditingCm(function (p: any) {
                    return Object.assign({}, p, { testo: e.target.value });
                  });
                  try {
                    e.target.style.height = 'auto';
                    e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
                  } catch (err) {}
                }}
                rows={5}
                maxLength={2000}
                onKeyDown={function (e: any) {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && ($.editingCm.testo || '').trim()) {
                    e.preventDefault();
                    $.saveEditCm(c.id);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    $.setEditingCm(null);
                  }
                }}
                placeholder="Modifica il commento… (Ctrl+Invio per salvare, Esc per annullare)"
                aria-label="Testo del commento da modificare"
                style={{
                  width: '100%',
                  minHeight: 110,
                  maxHeight: 200,
                  padding: '12px 14px',
                  background: 'var(--sb-input-bg)',
                  border: '1.5px solid var(--sb-primary-soft-border)',
                  borderRadius: 12,
                  fontSize: 14,
                  lineHeight: 1.6,
                  color: 'var(--sb-text-1)',
                  resize: 'vertical',
                  overflowY: 'auto',
                  marginBottom: 6,
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={function () {
                    $.saveEditCm(c.id);
                  }}
                  disabled={!($.editingCm.testo || '').trim()}
                  aria-label="Salva commento"
                  style={{
                    flex: 1,
                    padding: '7px 10px',
                    background:
                      $.editingCm.testo && $.editingCm.testo.trim() ? 'var(--sb-accent-grad)' : 'var(--sb-btn-soft-bg)',
                    border: 'none',
                    borderRadius: 999,
                    color: $.editingCm.testo && $.editingCm.testo.trim() ? '#fff' : 'var(--sb-text-3)',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: $.editingCm.testo && $.editingCm.testo.trim() ? 'pointer' : 'not-allowed',
                  }}
                >
                  💾 Salva
                </button>
                <button
                  type="button"
                  onClick={function () {
                    $.setEditingCm(null);
                  }}
                  aria-label="Annulla modifica"
                  style={{
                    padding: '7px 12px',
                    background: 'var(--sb-btn-soft-bg)',
                    border: '1px solid var(--sb-btn-soft-border)',
                    borderRadius: 999,
                    color: 'var(--sb-text-2)',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Annulla
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{
                fontSize: isReply ? 11 : 12,
                color: 'var(--sb-text-2)',
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap',
              }}
            >
              {item.testo}
            </div>
          )}
          {isReplying && (
            <div
              style={{
                marginTop: 6,
                background: 'rgba(var(--c-primary-rgb),.07)',
                borderRadius: 14,
                padding: 10,
                border: '1px solid rgba(var(--c-primary-rgb),.18)',
              }}
            >
              <div style={{ fontSize: 11.5, color: 'var(--sb-primary-fg)', marginBottom: 4, fontWeight: 700 }}>
                {'↩️ Rispondi a ' + ($.replyTo.autore || '')}
              </div>
              <textarea
                value={$.replyTesto}
                onInput={function (e: any) {
                  $.setReplyTesto(e.target.value);
                  try {
                    e.target.style.height = 'auto';
                    e.target.style.height = Math.min(e.target.scrollHeight, 180) + 'px';
                  } catch (err) {}
                }}
                rows={5}
                maxLength={2000}
                onKeyDown={function (e: any) {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    if (($.replyTesto || '').trim()) {
                      e.preventDefault();
                      $.addReply(item.id);
                    }
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    $.setReplyTo(null);
                    $.setReplyTesto('');
                  }
                }}
                placeholder="Scrivi una risposta…"
                title="Invio per inviare, Shift+Invio per nuova riga, Esc per annullare"
                aria-label="Testo della risposta"
                style={{
                  width: '100%',
                  minHeight: 110,
                  maxHeight: 180,
                  padding: '12px 14px',
                  background: 'var(--sb-input-bg)',
                  border: '1.5px solid var(--sb-primary-soft-border)',
                  borderRadius: 12,
                  fontSize: 14,
                  lineHeight: 1.6,
                  color: 'var(--sb-text-1)',
                  resize: 'vertical',
                  overflowY: 'auto',
                  marginBottom: 6,
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={function () {
                    $.addReply(item.id);
                  }}
                  disabled={!($.replyTesto || '').trim()}
                  aria-label="Invia risposta"
                  style={{
                    flex: 1,
                    padding: '7px 10px',
                    background:
                      $.replyTesto && $.replyTesto.trim() ? 'var(--sb-accent-grad)' : 'var(--sb-btn-soft-bg)',
                    border: 'none',
                    borderRadius: 999,
                    color: $.replyTesto && $.replyTesto.trim() ? '#fff' : 'var(--sb-text-3)',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: $.replyTesto && $.replyTesto.trim() ? 'pointer' : 'not-allowed',
                  }}
                >
                  Invia
                </button>
                <button
                  type="button"
                  onClick={function () {
                    $.setReplyTo(null);
                    $.setReplyTesto('');
                  }}
                  aria-label="Annulla risposta"
                  style={{
                    padding: '7px 12px',
                    background: 'var(--sb-btn-soft-bg)',
                    border: '1px solid var(--sb-btn-soft-border)',
                    borderRadius: 999,
                    color: 'var(--sb-text-2)',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Annulla
                </button>
              </div>
            </div>
          )}
          {!isReply && $.isProf && !$.simulaSt && (
            <button
              type="button"
              onClick={function (e: any) {
                e.stopPropagation();
                $.setShowAmm({ autore: item.autore, cardId: c.id, cmId: item.id });
              }}
              style={{
                marginTop: 4,
                background: 'none',
                border: 'none',
                // Colore di AVVISO (testo di ammonizione), non una superficie: ambra scura sul
                // chiaro, secondario sul scuro. Resta un ternario di proposito (tema-token.test).
                color: isLight ? '#8a4b0f' : 'var(--sb-text-3)',
                cursor: 'pointer',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              ⚠️ Ammonisci
            </button>
          )}
        </div>
        {(item.risposte || []).length > 0 && (
          <div>
            {(item.risposte || []).map(function (r: any, ri: any) {
              return renderItem(r, depth + 1, item.id, ri);
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ borderTop: '1px solid var(--sb-line)', padding: '14px 18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontWeight: 800, fontSize: 13, color: 'var(--sb-text-1)' }}>
          💬 Commenti ({visibili.length})
        </span>
        {$.isProf && !$.simulaSt && visibili.length >= 2 && (
          <button
            type="button"
            onClick={function (e: any) {
              e.stopPropagation();
              $.setShowSommario(c.id);
              if (!$.sommarioResult[c.id]) $.riassuntiCommentiRun(c);
            }}
            style={{
              background: 'var(--sb-success-soft-bg)',
              border: '1px solid var(--sb-success-soft-border)',
              borderRadius: 20,
              padding: '3px 9px',
              cursor: 'pointer',
              fontSize: 11,
              color: 'var(--sb-success-fg)',
              fontWeight: 700,
            }}
          >
            📝 Riassumi
          </button>
        )}
      </div>

      {/* Ogni classe ha la sua discussione: chi guarda filtrato vede solo la
          propria, il docente su 'tutte' le vede tutte con l'etichetta. */}
      {!tutti && contesto && (
        <div style={{ fontSize: 11, color: 'var(--sb-text-3)', marginBottom: 10 }}>
          Solo i commenti della {contesto} · le altre classi hanno una discussione separata
        </div>
      )}

      {/* Comment list (thread nidificati) */}
      {visibili.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          {visibili.map(function (cm: any, i: any) {
            return renderItem(cm, 0, cm.id, i);
          })}
        </div>
      )}
      {visibili.length === 0 && (
        <div style={{ textAlign: 'center', padding: 18, color: 'var(--sb-text-3)', fontSize: 12.5 }}>
          {!tutti && contesto ? 'Nessun commento della ' + contesto + '. Scrivi il primo!' : 'Nessun commento. Scrivi il primo!'}
        </div>
      )}

      {/* Comment input - id="cm-textarea" usato da CardItem ("Commenta") per scroll+focus */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <textarea
          id="cm-textarea"
          value={$.nc.testo || ''}
          onInput={function (e: any) {
            $.setNc({ testo: e.target.value });
            try {
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 220) + 'px';
            } catch (err) {}
          }}
          onKeyDown={function (e: any) {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              $.addCom(c.id);
            }
          }}
          placeholder="Scrivi un commento…"
          title="Invio per inviare, Shift+Invio per nuova riga"
          rows={5}
          maxLength={2000}
          aria-label="Scrivi un commento"
          style={{
            flex: '1 1 220px',
            minHeight: 120,
            maxHeight: 220,
            padding: '14px 16px',
            background: 'var(--sb-input-bg)',
            border: '1.5px solid var(--sb-primary-soft-border)',
            borderRadius: 14,
            fontSize: 15,
            lineHeight: 1.6,
            color: 'var(--sb-text-1)',
            resize: 'vertical',
            overflowY: 'auto',
            boxSizing: 'border-box',
          }}
        />
        <button
          type="button"
          onClick={function () {
            $.addCom(c.id);
          }}
          disabled={!($.nc.testo || '').trim()}
          style={{
            padding: '14px 22px',
            height: 52,
            minWidth: 80,
            alignSelf: 'flex-end',
            background:
              $.nc.testo && $.nc.testo.trim() ? 'var(--sb-accent-grad)' : 'var(--sb-btn-soft-bg)',
            border: 'none',
            borderRadius: 14,
            color: $.nc.testo && $.nc.testo.trim() ? '#fff' : 'var(--sb-text-3)',
            fontSize: 14,
            fontWeight: 800,
            cursor: $.nc.testo && $.nc.testo.trim() ? 'pointer' : 'not-allowed',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          Invia
        </button>
      </div>
    </div>
  );
}
export default memo(CommentsSection);
