// immagini-card-servizio.test.ts — test unitari del servizio sottocollezione immagini (P0-1).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  COVER_DOC_ID,
  salvaImmagini,
  caricaImmagini,
  eliminaTutteImmagini,
  copiaImmagini,
} from './immagini-card-servizio.ts';

function fakeDb(opts?: { failCode?: string }) {
  var store: Record<string, Record<string, any>> = {};
  return {
    _store: store,
    collection: function (name: string) {
      return {
        doc: function (cardId: string) {
          var key = name + '/' + cardId + '/immagini';
          if (!store[key]) store[key] = {};
          return {
            collection: function () {
              return {
                doc: function (imgId: string) {
                  return {
                    set: function (doc: any) {
                      if (opts && opts.failCode) {
                        return Promise.reject(Object.assign(new Error('fail'), { code: opts.failCode }));
                      }
                      store[key][imgId] = doc;
                      return Promise.resolve();
                    },
                    delete: function () {
                      delete store[key][imgId];
                      return Promise.resolve();
                    },
                  };
                },
                get: function () {
                  var items = Object.keys(store[key]).map(function (id) {
                    return { id: id, data: () => store[key][id] };
                  });
                  return Promise.resolve({
                    forEach: function (cb: any) {
                      items.forEach(cb);
                    },
                  });
                },
              };
            },
          };
        },
      };
    },
  };
}

describe('immagini-card-servizio', function () {
  var prevDb: any;
  beforeEach(function () {
    prevDb = (window as any).db;
  });
  afterEach(function () {
    if (prevDb === undefined) delete (window as any).db;
    else (window as any).db = prevDb;
  });

  it('salva copertina e galleria in sottocollezione restituendo solo metadati leggeri', async function () {
    var db = fakeDb();
    (window as any).db = db;
    var res = await salvaImmagini('c1', {
      copertina: 'data:image/webp;base64,COVER',
      immagini: [
        { id: 'i1', url: 'data:image/png;base64,IMG1', caption: 'Schema' },
        { id: 'i2', url: 'https://example.com/foto.png', caption: 'Esterna' },
      ],
    });
    expect(res.ok).toBe(true);
    expect(res.copertinaId).toBe(COVER_DOC_ID);
    expect(res.immaginiMeta).toEqual([
      { id: 'i1', caption: 'Schema' },
      { id: 'i2', url: 'https://example.com/foto.png', caption: 'Esterna' },
    ]);
    var lette = await caricaImmagini('c1');
    expect(lette.copertina).toBe('data:image/webp;base64,COVER');
    expect(lette.mappa).toEqual({ i1: 'data:image/png;base64,IMG1' });
  });

  it('espone codice permission-denied se Firestore rifiuta la scrittura', async function () {
    (window as any).db = fakeDb({ failCode: 'permission-denied' });
    var res = await salvaImmagini('c2', { copertina: 'data:image/png;base64,X', immagini: [] });
    expect(res.ok).toBe(false);
    expect(res.codice).toBe('permission-denied');
  });

  it('non tocca Firestore quando non ci sono data URL da spostare', async function () {
    delete (window as any).db;
    var res = await salvaImmagini('c3', { copertina: null, immagini: [] });
    expect(res.ok).toBe(true);
    expect(res.copertinaId).toBeNull();
    expect(res.immaginiMeta).toEqual([]);
  });

  it('copia ed elimina tutte le immagini di una card (anche card legacy inline)', async function () {
    var db = fakeDb();
    (window as any).db = db;
    var copyRes = await copiaImmagini('srcLegacy', 'dst1', {
      copertina: 'data:image/png;base64,LEGACYCOVER',
      immagini: [{ id: 'lg1', url: 'data:image/png;base64,LGIMG', caption: 'Vecchia' }],
    });
    expect(copyRes.ok).toBe(true);
    expect(copyRes.copertinaId).toBe(COVER_DOC_ID);
    var lette = await caricaImmagini('dst1');
    expect(lette.copertina).toBe('data:image/png;base64,LEGACYCOVER');
    expect(lette.mappa.lg1).toBe('data:image/png;base64,LGIMG');

    await eliminaTutteImmagini('dst1');
    var dopo = await caricaImmagini('dst1');
    expect(dopo.copertina).toBeNull();
    expect(dopo.mappa).toEqual({});
  });
});
