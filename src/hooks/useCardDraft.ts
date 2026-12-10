// useCardDraft.ts · gestione bozza autosalvata in localStorage per la modale Nuova Card
import { useState } from 'react';
import { CardDraft, CardLink, UserRef } from '../types.ts';

/**
 * Riduce il form ai soli campi leggeri da persistere in localStorage (niente base64).
 */
export function formToDraft(f: any): CardDraft {
  return {
    tipo: f.tipo,
    titolo: f.titolo || '',
    testo: f.testo || '',
    opzioni: (f.opzioni || []).slice(),
    links: (f.links || []).map(function (l: any): CardLink {
      return { url: l.url || '', label: l.label || '' };
    }),
    classi: Array.isArray(f.classi) ? f.classi.slice() : [],
    quizDomande: (f.quizDomande || []).slice(),
    quizTimer: f.quizTimer,
    salvata: Date.now(),
  };
}

/**
 * Ricostruisce il form dalla bozza salvata (campi assenti -> default form0).
 */
export function draftToForm(d: Partial<CardDraft> | null | undefined, form0: Record<string, any>): Record<string, any> {
  var base: any = Object.assign({}, form0);
  (['tipo', 'titolo', 'testo', 'opzioni', 'links', 'classi', 'quizDomande', 'quizTimer'] as const).forEach(function (k) {
    if (d && d[k] != null) base[k] = d[k];
  });
  return base;
}

export default function useCardDraft(opts: {
  user: UserRef | null | undefined;
  form0: Record<string, any>;
  setForm: (_f: any) => void;
  setEditMode: (_v: any) => void;
  setShowModal: (_v: boolean) => void;
  showToast: (_msg: string, _tipo?: string) => void;
  draftStorage?: { get: (_uid: string) => any; rm: (_uid: string) => void } | null;
}) {
  var [bozzaAttiva, setBozzaAttiva] = useState(false);

  // Apre la modale NUOVA card; se esiste una bozza per questo utente la
  // ripristina nel form (con toast) invece di partire da form0 vuoto.
  function apriNuovaCard() {
    opts.setEditMode(null);
    var d = null;
    try {
      if (opts.user && opts.user.uid && opts.draftStorage) d = opts.draftStorage.get(opts.user.uid);
    } catch (e) {}
    if (d && (String(d.titolo || '').trim() || String(d.testo || '').trim())) {
      opts.setForm(draftToForm(d, opts.form0));
      setBozzaAttiva(true);
      opts.showToast('📋 Bozza caricata', 'ok');
    } else {
      opts.setForm(Object.assign({}, opts.form0));
      setBozzaAttiva(false);
    }
    opts.setShowModal(true);
  }

  // Scarta la bozza salvata e azzera il form (chip ✕ nella modale).
  function scartaBozza() {
    try {
      if (opts.user && opts.user.uid && opts.draftStorage) opts.draftStorage.rm(opts.user.uid);
    } catch (e) {}
    setBozzaAttiva(false);
    opts.setForm(Object.assign({}, opts.form0));
    opts.showToast('Bozza scartata', 'warn');
  }

  return {
    bozzaAttiva: bozzaAttiva,
    setBozzaAttiva: setBozzaAttiva,
    formToDraft: formToDraft,
    draftToForm: draftToForm,
    apriNuovaCard: apriNuovaCard,
    scartaBozza: scartaBozza,
  };
}
