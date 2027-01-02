// CardGrid.tsx · ScuolaBoard
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import CardItem from './CardItem.tsx';
import { FORM0 } from './app-utils.tsx';
import { temaTipo, etichettaTipo } from './card-tipo-tema.ts';
import { etichettaClassi } from './card-classi.ts';
import { totaleVoti } from './sondaggi.ts';
import { statoScadenza, labelScadenza, coloreScadenza } from './urgenza.ts';
import { scrollInVista } from './utils/scroll.ts';
import { testoSecondario } from './grafica-testi.ts';
import { plurale } from './utils/format.ts';
import { scaricaScadenzeIcs } from './utils/ical.ts';
import {
  classeContestoCommenti,
  commentiVisibili,
  mostraTuttiCommenti,
} from './commenti-classe.ts';
import { badgeStato } from './stato-card.ts';

export const CARD_PAGE_SIZE = 30;

// Griglia ROW-MAJOR (riga per riga, da sinistra a destra).
export const GRID_STYLE = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))',
  gap: 20,
  alignItems: 'start',
  paddingBottom: 32,
} as const;

function fmtDataBreve(d: any) {
  try {
    return new Date(d).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' });
  } catch (e) {
    return '';
  }
}

function UrgencyBadge({ scadenza, isLight }: any) {
  var st = statoScadenza(scadenza);
  if (st === 'none' || st === 'ok') return null;
  var c = coloreScadenza(st, isLight);
  var txt = labelScadenza(st);
  return (
    <span className="urgency-badge" style={{ background: c.bg, color: c.fg, borderColor: c.bd }}>
      ⏰ {txt}
    </span>
  );
}

var ListRow = memo(
  function ListRowBase({ $, c }: any) {
  var tema = temaTipo(c.tipo);
  var isLight = !!$.isLight;
  var nuova = !($.seenRef && $.seenRef.current && $.seenRef.current.has(String(c.id)));
  var nascosta = c.visibile === false;
  var nCommenti = commentiVisibili(c.commenti, classeContestoCommenti($), mostraTuttiCommenti($)).length;
  var statoBadges = badgeStato({
    pinned: !!c.pinned,
    nascosta: nascosta,
    nuova: nuova,
    isProf: !!$.isProf && !$.simulaSt,
  });
  var totV = totaleVoti(c);
  var metaParts: string[] = [];
  if (c.autore) metaParts.push(c.autore);
  if ($.timeAgo) metaParts.push($.timeAgo(c.data));
  var destinazione = etichettaClassi(c);
  if (destinazione !== 'Tutte le classi') metaParts.push(destinazione);
  if (nCommenti) metaParts.push(plurale(nCommenti, 'commento', 'commenti'));
  if (c.tipo === 'sondaggio') metaParts.push(totV + ' voti');
  if ((c.tipo === 'quiz' || (c.quizDomande && c.quizDomande.length)) && c.quizDomande)
    metaParts.push(c.quizDomande.length + ' domande');
  if (c.allegati && c.allegati.length) metaParts.push('📎 ' + c.allegati.length);
  if (c.scadenza) metaParts.push('Scad. ' + fmtDataBreve(c.scadenza));

  return (
    <div
      className={'list-row' + (c.pinned ? ' pinned' : '') + (nuova ? ' nuova' : '')}
      style={{
        width: '100%',
        border: '1px solid var(--sb-line)',
        borderLeft: '3px solid ' + (nascosta ? 'var(--sb-line-strong)' : tema.color),
        borderRadius: 12,
        padding: '14px 16px',
        background: 'var(--sb-surface)',
        display: 'flex',
        gap: 14,
        alignItems: 'center',
        color: 'inherit',
        boxShadow: c.pinned
          ? '0 0 0 1px rgba(var(--c-primary-rgb),.32), 0 8px 22px rgba(var(--c-primary-rgb),.10)'
          : 'var(--sb-card-shadow)',
        opacity: nascosta ? 0.55 : 1,
      }}
    >
      <button
        type="button"
        onClick={function () {
          $.openCard(c);
        }}
        style={{
          all: 'unset',
          cursor: 'pointer',
          display: 'flex',
          gap: 13,
          alignItems: 'center',
          flex: 1,
          minWidth: 0,
          textAlign: 'left',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 42,
            height: 42,
            borderRadius: 10,
            background: tema.soft,
            border: '1px solid ' + tema.border,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 18,
            flexShrink: 0,
          }}
        >
          {tema.icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', gap: 7, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
            <span
              className="list-pill"
              style={{ background: tema.chipBg, color: '#fff', letterSpacing: 0.4 }}
            >
              {etichettaTipo(c.tipo)}
            </span>
            {statoBadges.map(function (b) {
              return (
                <span
                  key={b.key}
                  className="list-pill"
                  title={b.title}
                  style={{ background: b.bg, color: b.fg, border: b.bd ? '1px solid ' + b.bd : undefined }}
                >
                  {b.label}
                </span>
              );
            })}
            <UrgencyBadge scadenza={c.scadenza} isLight={isLight} />
            <span
              style={{
                fontWeight: 800,
                fontSize: 15,
                color: 'var(--sb-text-1)',
                lineHeight: 1.3,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: '100%',
              }}
            >
              {c.titolo || '(senza titolo)'}
            </span>
          </div>
          {c.testo ? (
            <div
              style={{
                fontSize: 12.5,
                color: 'var(--sb-text-2)',
                lineHeight: 1.45,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {c.testo}
            </div>
          ) : null}
          <div style={{ marginTop: 5, fontSize: 11.5, color: testoSecondario(isLight), display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {metaParts.map(function (p, i) {
              return <span key={i}>{p}</span>;
            })}
          </div>
        </div>
      </button>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {$.isProf && $.togglePin && !$.simulaSt && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            title={c.pinned ? 'Sblocca' : 'Fissa in alto'}
            onClick={function (e: any) {
              e.stopPropagation();
              $.togglePin(c.id);
            }}
            style={{ padding: '4px 9px', minWidth: 0 }}
          >
            {c.pinned ? '📌' : '📍'}
          </button>
        )}
        <div aria-hidden="true" style={{ color: 'var(--sb-text-3)', fontSize: 18, fontWeight: 700 }}>
          ›
        </div>
      </div>
    </div>
  );
  },
  function (prev: any, next: any) {
    return (
      prev.c === next.c &&
      prev.$.isLight === next.$.isLight &&
      prev.$.isProf === next.$.isProf &&
      prev.$.simulaSt === next.$.simulaSt &&
      prev.$.filterClasse === next.$.filterClasse &&
      prev.$.classeCorrente === next.$.classeCorrente &&
      prev.$.previewClasse === next.$.previewClasse
    );
  }
);

function groupCards(cards: any[], $: any) {
  var seen = $.seenRef && $.seenRef.current;
  var groups: any = { fissate: [], nuove: [], scadenza: [], altre: [] };
  cards.forEach(function (c) {
    if (c.pinned) groups.fissate.push(c);
    else if (seen && !seen.has(String(c.id))) groups.nuove.push(c);
    else {
      var st = statoScadenza(c.scadenza);
      if (st === 'soon' || st === 'today' || st === 'expired') groups.scadenza.push(c);
      else groups.altre.push(c);
    }
  });
  var out: any[] = [];
  if (groups.fissate.length) out.push({ key: 'fissate', title: 'Fissate', items: groups.fissate });
  if (groups.nuove.length) out.push({ key: 'nuove', title: 'Nuove', items: groups.nuove });
  if (groups.scadenza.length) out.push({ key: 'scadenza', title: 'In scadenza', items: groups.scadenza });
  if (groups.altre.length) out.push({ key: 'altre', title: 'Altre', items: groups.altre });
  return out.length ? out : [{ key: 'tutte', title: 'Tutte', items: cards }];
}

// Chiave YYYY-MM-DD nel fuso LOCALE (evita lo slittamento al giorno precedente di toISOString() per scadenze serali 23:59).
export function chiaveGiornoLocale(d: Date): string {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

function TimelineView({ $, cards }: any) {
  var grouped = useMemo(
    function () {
      // Un solo passaggio: parse di new Date(c.scadenza) memorizzato per evitare 4 parse per card.
      var withDate: { c: any; ts: number }[] = [];
      var noDate: any[] = [];
      cards.forEach(function (c: any) {
        var ts = c.scadenza ? new Date(c.scadenza).getTime() : NaN;
        if (!isNaN(ts)) withDate.push({ c: c, ts: ts });
        else noDate.push(c);
      });
      withDate.sort(function (a, b) {
        return a.ts - b.ts;
      });
      var byDay: Record<string, any[]> = {};
      withDate.forEach(function (item) {
        var key = chiaveGiornoLocale(new Date(item.ts));
        if (!byDay[key]) byDay[key] = [];
        byDay[key].push(item.c);
      });
      return {
        noDate: noDate,
        byDay: byDay,
        days: Object.keys(byDay).sort(),
      };
    },
    [cards]
  );
  var noDate = grouped.noDate;
  var byDay = grouped.byDay;
  var days = grouped.days;
  var todayKey = chiaveGiornoLocale(new Date());
  var hasToday = byDay[todayKey] && byDay[todayKey].length > 0;
  var baseUrl =
    typeof window !== 'undefined' && window.location
      ? window.location.origin + window.location.pathname
      : '';
  return (
    <div className="timeline-wrap view-fade-in">
      {days.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
          {hasToday && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={function () {
                var el = document.getElementById('timeline-day-' + todayKey);
                if (el) scrollInVista(el);
              }}
            >
              Vai a oggi
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Esporta scadenze in formato calendario (.ics)"
            onClick={function () {
              var annoSuffix = $.annoScolastico ? '-' + String($.annoScolastico).replace(/\//g, '-') : '';
              var ok = scaricaScadenzeIcs(cards, 'scuolaboard-scadenze' + annoSuffix + '.ics', {
                calName: 'ScuolaBoard' + ($.annoScolastico ? ' ' + $.annoScolastico : ''),
                baseUrl: baseUrl,
              });
              if (ok && typeof $.showToast === 'function') $.showToast('📅 Calendario .ics esportato');
            }}
          >
            📅 Esporta .ics
          </button>
        </div>
      )}
      {days.length === 0 && (
        <div className="empty-state-sub" style={{ textAlign: 'left', maxWidth: 'none' }}>
          Nessuna card con scadenza: usa Griglia o Elenco per vedere tutti i contenuti.
        </div>
      )}
      {days.map(function (dayKey) {
        var d = new Date(dayKey + 'T12:00:00');
        var label = d.toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: 'short' });
        var isToday = dayKey === todayKey;
        return (
          <div key={dayKey} id={'timeline-day-' + dayKey} className="timeline-group">
            <div className="timeline-group-title" style={isToday ? { color: 'var(--sb-warn-fg)', fontWeight: 900 } : undefined}>
              {isToday ? 'Oggi · ' : ''}
              {label}
            </div>
            {byDay[dayKey].map(function (c: any) {
              var tema = temaTipo(c.tipo);
              var st = statoScadenza(c.scadenza);
              var dot = st === 'expired' ? '#ef4444' : st === 'today' || st === 'soon' ? '#f59e0b' : tema.color;
              return (
                <div key={c.id} className="timeline-item">
                  <div className="timeline-date">
                    <span className="day">{fmtDataBreve(c.scadenza)}</span>
                    <span className="meta">{etichettaTipo(c.tipo)}</span>
                  </div>
                  <div className="timeline-dot" style={{ background: dot }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <ListRow $={$} c={c} />
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
      {noDate.length > 0 && (
        <div className="timeline-group">
          <div className="timeline-group-title">Senza scadenza ({noDate.length})</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {noDate.map(function (c: any) {
              return <ListRow key={c.id} $={$} c={c} />;
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function CardGrid__({ $ }: any) {
  var [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  var [limiteCard, setLimiteCard] = useState(CARD_PAGE_SIZE);
  var sentinelRef = useRef<HTMLDivElement | null>(null);
  var raggruppa = !!$.bachecaRaggruppa && $.bachecaVista !== 'timeline';
  var groups = useMemo(
    function () {
      return raggruppa ? groupCards($.visibleSorted, $) : null;
    },
    [raggruppa, $.visibleSorted, $.seenRef]
  );
  useEffect(
    function () {
      setLimiteCard(CARD_PAGE_SIZE);
    },
    [$.filterClasse, $.bachecaVista, $.quickFilterActive]
  );
  var haAltre = !raggruppa && $.bachecaVista !== 'timeline' && $.visibleSorted.length > limiteCard;
  useEffect(
    function () {
      if (!haAltre || typeof IntersectionObserver === 'undefined') return;
      var el = sentinelRef.current;
      if (!el) return;
      var observer = new IntersectionObserver(
        function (entries) {
          if (entries && entries.some(function (en) { return en.isIntersecting; })) {
            setLimiteCard(function (n) {
              return n + CARD_PAGE_SIZE;
            });
          }
        },
        { rootMargin: '320px' }
      );
      observer.observe(el);
      return function () {
        observer.disconnect();
      };
    },
    [haAltre, limiteCard]
  );
  if ($.cards.length === 0 && $.cardsLoaded !== true) {
    return (
      <div style={{ padding: '8px 0 18px' }}>
        <div className="card-grid" style={GRID_STYLE}>
          {Array.from(
            { length: Math.max(6, Math.ceil((typeof window !== 'undefined' ? window.innerWidth : 1200) / 320) * 2) },
            function (_, i) {
              return i + 1;
            }
          ).map(function (i: number) {
            return (
              <div
                key={i}
                style={{
                  borderRadius: 10,
                  overflow: 'hidden',
                  border: '1px solid var(--sb-line)',
                  background: 'var(--sb-surface)',
                  borderTop: '3px solid var(--sb-line-strong)',
                  boxShadow: 'var(--sb-card-shadow)',
                }}
              >
                <div style={{ padding: '16px 16px 10px' }}>
                  <div className="skeleton" style={{ height: 20, width: 82, borderRadius: 6, marginBottom: 12 }} />
                  <div className="skeleton" style={{ height: 17, width: '82%', marginBottom: 8 }} />
                  <div className="skeleton" style={{ height: 12, width: '94%', marginBottom: 5 }} />
                  <div className="skeleton" style={{ height: 12, width: '58%' }} />
                </div>
                <div style={{ padding: '10px 16px 12px', borderTop: '1px solid var(--sb-line)', display: 'flex', gap: 8 }}>
                  <div className="skeleton" style={{ height: 26, width: 48, borderRadius: 6 }} />
                  <div className="skeleton" style={{ height: 26, width: 88, borderRadius: 6 }} />
                  <div className="skeleton" style={{ height: 26, width: 30, borderRadius: 6 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if ($.visibleSorted.length === 0) {
    var filtroAttivo = $.filterClasse !== 'tutte';
    var quick = !!$.quickFilterActive;
    return (
      <div
        className="empty-state surface-card"
        style={{ padding: '52px 24px 58px', gap: 12, borderRadius: 10, borderStyle: 'dashed' }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 82,
            height: 82,
            borderRadius: 22,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--sb-primary-soft-bg)',
            border: '1px solid var(--sb-primary-soft-border)',
            marginBottom: 4,
            boxShadow: '0 10px 28px var(--sb-accent-glow)',
          }}
        >
          <svg width={40} height={40} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect
              x={8}
              y={12}
              width={64}
              height={52}
              rx={8}
              stroke="rgba(var(--c-primary-rgb),.85)"
              strokeWidth={2.5}
              fill="rgba(var(--c-primary-rgb),.08)"
            />
            <rect x={18} y={24} width={30} height={3.5} rx={2} fill="rgba(var(--c-primary-rgb),.65)" />
            <rect x={18} y={33} width={44} height={3.5} rx={2} fill="rgba(var(--c-primary-rgb),.40)" />
            <rect x={18} y={42} width={36} height={3.5} rx={2} fill="rgba(var(--c-primary-rgb),.24)" />
            <circle cx={60} cy={52} r={10} fill="rgba(var(--c-primary-rgb),.18)" stroke="rgba(var(--c-primary-rgb),.5)" strokeWidth={1.5} />
            <path d="M56 52h8M60 48v8" stroke="rgba(var(--c-primary-rgb),.85)" strokeWidth={2} strokeLinecap="round" />
          </svg>
        </div>
        <div className="empty-state-title" style={{ textAlign: 'center' }}>
          {quick
            ? 'Nessun risultato con i filtri selezionati'
            : filtroAttivo
              ? 'Nessuna card per la classe ' + $.filterClasse
              : 'Nessun contenuto visibile'}
        </div>
        <div className="empty-state-sub" style={{ marginBottom: 8 }}>
          {quick
            ? 'Prova a cambiare tipo, stato o contenuto: i filtri rapidi si combinano con la classe selezionata.'
            : filtroAttivo
              ? 'Prova un’altra classe oppure torna alla vista completa della bacheca.'
              : $.isProf
                ? 'Crea la prima card per condividere materiali, compiti o avvisi con la classe.'
                : 'Le card appariranno qui quando verranno pubblicate.'}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 4 }}>
          {filtroAttivo && !quick && (
            <button
              type="button"
              onClick={function () {
                $.setFilterClasse('tutte');
              }}
              className="btn btn-ghost btn-sm"
            >
              Mostra tutte le classi
            </button>
          )}
          {$.isProf && !quick && (
            <button
              type="button"
              onClick={function () {
                if ($.apriNuovaCard) $.apriNuovaCard();
                else {
                  $.setEditMode(null);
                  $.setForm(Object.assign({}, FORM0));
                  $.setShowModal(true);
                }
              }}
              className="btn btn-primary"
            >
              + Aggiungi la prima card
            </button>
          )}
        </div>
      </div>
    );
  }

  var renderList = function (items: any[]) {
    if ($.bachecaVista === 'elenco') {
      return (
        <div className="card-list view-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map(function (c: any) {
            return <ListRow key={c.id} $={$} c={c} />;
          })}
        </div>
      );
    }
    return (
      <div
        className="card-grid view-fade-in"
        style={GRID_STYLE}
        onDragOver={function (e: any) {
          if ($.onGridDragOver) $.onGridDragOver(e);
        }}
        onDrop={function (e: any) {
          if ($.onGridDrop) $.onGridDrop(e);
        }}
      >
        {items.map(function (c: any, i: number) {
          return <CardItem key={c.id} $={$} c={c} idx={i} />;
        })}
      </div>
    );
  };

  if ($.bachecaVista === 'timeline') {
    return <TimelineView $={$} cards={$.visibleSorted} />;
  }

  if (raggruppa) {
    return (
      <div className="view-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {(groups || []).map(function (g) {
          var isCollapsed = !!collapsed[g.key];
          return (
            <section key={g.key} className="group-section">
              <button
                type="button"
                className="group-title"
                onClick={function () {
                  setCollapsed(function (prev) {
                    var n = Object.assign({}, prev);
                    n[g.key] = !prev[g.key];
                    return n;
                  });
                }}
                aria-expanded={!isCollapsed}
                style={{ width: '100%', background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}
              >
                <span>
                  {isCollapsed ? '▸' : '▾'} {g.title}
                </span>
                <span className="count">{g.items.length}</span>
              </button>
              {!isCollapsed && renderList(g.items)}
            </section>
          );
        })}
      </div>
    );
  }

  if ($.visibleSorted.length <= limiteCard) {
    return renderList($.visibleSorted);
  }
  var visibiliPagina = $.visibleSorted.slice(0, limiteCard);
  var rimanenti = $.visibleSorted.length - visibiliPagina.length;
  return (
    <>
      {renderList(visibiliPagina)}
      <div
        ref={sentinelRef}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          flexWrap: 'wrap',
          marginTop: 18,
          padding: '10px 14px',
          borderRadius: 10,
          background: 'var(--sb-surface)',
          border: '1px solid var(--sb-line)',
        }}
      >
        <span style={{ fontSize: 12, color: 'var(--sb-text-3)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
          {'Mostrate ' + visibiliPagina.length + ' di ' + $.visibleSorted.length + ' card'}
        </span>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ borderRadius: 6, minHeight: 30 }}
          onClick={function () {
            setLimiteCard(function (n) {
              return n + CARD_PAGE_SIZE;
            });
          }}
        >
          {'Mostra altre ' + Math.min(CARD_PAGE_SIZE, rimanenti)}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ borderRadius: 6, minHeight: 30 }}
          onClick={function () {
            setLimiteCard($.visibleSorted.length);
          }}
        >
          Mostra tutte
        </button>
      </div>
    </>
  );
}

function cardGridEqual(prev: any, next: any): boolean {
  var a = prev.$;
  var b = next.$;
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.cards === b.cards &&
    a.cardsLoaded === b.cardsLoaded &&
    a.visibleSorted === b.visibleSorted &&
    a.filterClasse === b.filterClasse &&
    a.bachecaVista === b.bachecaVista &&
    a.bachecaRaggruppa === b.bachecaRaggruppa &&
    a.quickFilterActive === b.quickFilterActive &&
    a.isLight === b.isLight &&
    a.isProf === b.isProf &&
    a.simulaSt === b.simulaSt &&
    a.user === b.user &&
    a.likeHoverCard === b.likeHoverCard &&
    a.likeAnimCard === b.likeAnimCard &&
    a.preferiti === b.preferiti &&
    a.segnaleAnnunci === b.segnaleAnnunci &&
    a.aiMap === b.aiMap &&
    a.sommarioResult === b.sommarioResult &&
    a.annoScolastico === b.annoScolastico &&
    a.classeCorrente === b.classeCorrente &&
    a.previewClasse === b.previewClasse &&
    a.classiCustom === b.classiCustom
  );
}

var CardGrid = memo(CardGrid__, cardGridEqual);

export default CardGrid;
