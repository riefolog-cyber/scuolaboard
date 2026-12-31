// app-services.js · ScuolaBoard · Firebase / I/O helpers

var SB = window.SB || {};
window.SB = SB;

var db = SB.db;

// ── Atomically get next card order ──────────────────────────────────────
async function getNewCardOrder() {
  var configRef = db.collection('_internal_').doc('counters');
  return db.runTransaction(async function (t: any) {
    var doc = await t.get(configRef);
    var currentOrder = doc.exists ? doc.data().nextCardOrder || 0 : 0;
    var newOrder = currentOrder + 1;
    t.set(configRef, { nextCardOrder: newOrder }, { merge: true });
    return newOrder;
  });
}

async function createCardWithOrder(card: any) {
  var newOrder = await getNewCardOrder();
  var cardWithOrder = Object.assign({}, card, { ordine: newOrder });
  return saveCard(cardWithOrder);
}

function saveCard(card: any) {
  try {
    if (SB.fbSave) return SB.fbSave(card);
    return db.collection('cards').doc(String(card.id)).set(card);
  } catch (e) {
    return Promise.reject(e);
  }
}

function updateCard(id: any, patch: any, fallbackCard: any) {
  try {
    return db
      .collection('cards')
      .doc(String(id))
      .update(patch)
      .catch(function () {
        if (SB.fbSave && fallbackCard) return SB.fbSave(fallbackCard);
        return Promise.reject(new Error('updateCard fallback failed'));
      });
  } catch (e) {
    return Promise.reject(e);
  }
}

function addAmmonizione(autore: any, nuova: any) {
  try {
    return db
      .collection('ammonizioni')
      .doc(autore)
      .set(
        {
          lista: firebase.firestore.FieldValue.arrayUnion(nuova),
          aggiornato: new Date().toISOString(),
        },
        { merge: true }
      );
  } catch (e) {
    return Promise.reject(e);
  }
}

if (!SB.services) SB.services = {};
SB.services.saveCard = saveCard;
SB.services.updateCard = updateCard;
SB.services.addAmmonizione = addAmmonizione;
SB.services.getNewCardOrder = getNewCardOrder;
SB.services.createCardWithOrder = createCardWithOrder;
