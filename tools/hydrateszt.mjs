// Firestore-szabályok tesztje: Hydra „AI” (eszkozok/hydra) – hydra/{uid}, hydra/{uid}/msgs, meta/hydra.
// Futtatás a repó gyökeréből:
//   npm i --no-save @firebase/rules-unit-testing firebase
//   firebase emulators:exec --only firestore --project demo-hgws "node tools/hydrateszt.mjs"
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore';

const OWNER = 'bzKz3gAS55hLmf3pru7Ljw0NETN2';
const ZERO = 'JTOz7H2at9SYP6ARzMorWlaVhpw2';   // ő is válaszolhat a Hydra nevében
const env = await initializeTestEnvironment({ projectId: 'demo-hgws', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
await env.clearFirestore();
await env.withSecurityRulesDisabled(async c => {
  const db = c.firestore();
  await setDoc(doc(db, 'users', 'anna'), { name: 'anna', role: 'user', banned: false });
  await setDoc(doc(db, 'users', 'tiltott'), { name: 'tiltott', role: 'user', banned: true });
  await setDoc(doc(db, 'users', OWNER), { name: 'Hgery', role: 'owner', banned: false });
  // béla 1 perce írt utoljára (a 2 mp-es korlát nem fogja meg)
  await setDoc(doc(db, 'hydra', 'bela'), { lastAt: Timestamp.fromMillis(Date.now() - 60e3), lastText: 'szia', unread: true, t: 0 });
});
const as = id => env.authenticatedContext(id, { email_verified: true }).firestore();
const guest = id => env.authenticatedContext(id, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
let n = 0, bad = 0;
const t = async (name, p) => { n++; try { await p; console.log('✅', name); } catch (e) { bad++; console.log('❌', name, '–', e.message?.split('\n')[0]); } };

// látogatói üzenet: üzenet + fő dokumentum egy batch-ben
function send(db, uid, text, { t: th = 0, role = 'user', head = true, extra = {}, notif = null } = {}) {
  const b = writeBatch(db);
  if (notif) b.set(doc(collection(db, 'users', OWNER, 'notifs')), { type: 'hydra', text: 'Hydra – ' + text, link: '#/eszkozok/hydra', by: uid, at: serverTimestamp(), read: false, ...notif });
  b.set(doc(collection(db, 'hydra', uid, 'msgs')), { role, text, at: serverTimestamp(), t: th });
  if (head) b.set(doc(db, 'hydra', uid), { lastAt: serverTimestamp(), lastText: text.slice(0, 160), unread: true, model: 'Hydra 8 Ultra', name: 'x', t: th, ...extra });
  return b.commit();
}

const anna = as('anna'), bela = guest('bela'), csaba = guest('csaba'), owner = as(OWNER), tiltott = as('tiltott');
const anon = env.unauthenticatedContext().firestore();

await t('tag első üzenete', assertSucceeds(send(anna, 'anna', 'Mi a PLC?')));
await t('tag 2 mp-en belül újra → tiltva', assertFails(send(anna, 'anna', 'hahó')));
await t('vendég üzenete (1 perc után)', assertSucceeds(send(bela, 'bela', 'Szia Hydra!')));
await t('új vendég, új szál (t=3)', assertSucceeds(send(csaba, 'csaba', 'helló', { t: 3 })));
await t('üzenet fő dokumentum nélkül → tiltva', assertFails(send(guest('dani'), 'dani', 'x', { head: false })));
await t('más nevében írni → tiltva', assertFails(send(csaba, 'anna', 'én vagyok anna')));
await t('látogató „ai” üzenetet ír → tiltva', assertFails(send(guest('eva'), 'eva', 'Hamis AI', { role: 'ai' })));
await t('szálszám eltér a fő dokumentumtól → tiltva', assertFails((() => { const f = guest('feri'), b = writeBatch(f);
  b.set(doc(collection(f, 'hydra', 'feri', 'msgs')), { role: 'user', text: 'x', at: serverTimestamp(), t: 1 });
  b.set(doc(f, 'hydra', 'feri'), { lastAt: serverTimestamp(), lastText: 'x', unread: true, t: 2 }); return b.commit(); })()));
await t('túl hosszú üzenet → tiltva', assertFails(send(guest('gabi'), 'gabi', 'a'.repeat(4001))));
await t('ismeretlen mező → tiltva', assertFails(send(guest('hedi'), 'hedi', 'x', { extra: { admin: true } })));
await t('olvasatlanság hamisítása (unread: false) → tiltva', assertFails(send(guest('ivan'), 'ivan', 'x', { extra: { unread: false } })));
await t('tiltott tag → tiltva', assertFails(send(tiltott, 'tiltott', 'hali')));
await t('kijelentkezve → tiltva', assertFails(send(anon, 'x', 'hali')));

await t('vendég üzenet + értesítés a tulajnak', assertSucceeds(send(guest('jani'), 'jani', 'Hahó', { notif: {} })));
await t('értesítés Hydra-üzenet nélkül → tiltva', assertFails(setDoc(doc(collection(guest('kati'), 'users', OWNER, 'notifs')), { type: 'hydra', text: 'spam', link: '#/eszkozok/hydra', by: 'kati', at: serverTimestamp(), read: false })));
await t('értesítés más linkkel → tiltva', assertFails(send(guest('laci'), 'laci', 'x', { notif: { link: '#/rossz' } })));
await t('hydra-értesítés nem a tulajnak → tiltva', assertFails((() => { const m = guest('mari'), b = writeBatch(m);
  b.set(doc(collection(m, 'hydra', 'mari', 'msgs')), { role: 'user', text: 'x', at: serverTimestamp(), t: 0 });
  b.set(doc(m, 'hydra', 'mari'), { lastAt: serverTimestamp(), lastText: 'x', unread: true, t: 0 });
  b.set(doc(collection(m, 'users', 'anna', 'notifs')), { type: 'hydra', text: 'x', link: '#/eszkozok/hydra', by: 'mari', at: serverTimestamp(), read: false }); return b.commit(); })()));
await t('tulaj olvassa a Hydra-értesítést', assertSucceeds(getDocs(collection(owner, 'users', OWNER, 'notifs'))));

await t('saját beszélgetés olvasása', assertSucceeds(getDocs(collection(bela, 'hydra', 'bela', 'msgs'))));
await t('saját fő dokumentum olvasása', assertSucceeds(getDoc(doc(bela, 'hydra', 'bela'))));
await t('más beszélgetésének olvasása → tiltva', assertFails(getDocs(collection(anna, 'hydra', 'bela', 'msgs'))));
await t('más fő dokumentuma → tiltva', assertFails(getDoc(doc(anna, 'hydra', 'bela'))));
await t('listázás látogatóként → tiltva', assertFails(getDocs(collection(anna, 'hydra'))));
await t('látogató nem törölhet', assertFails(deleteDoc(doc(bela, 'hydra', 'bela'))));

await t('tulaj listázza a beszélgetéseket', assertSucceeds(getDocs(collection(owner, 'hydra'))));
await t('tulaj olvassa bárkiét', assertSucceeds(getDocs(collection(owner, 'hydra', 'bela', 'msgs'))));
await t('tulaj „ai” választ ír', assertSucceeds(setDoc(doc(collection(owner, 'hydra', 'bela', 'msgs')), { role: 'ai', text: 'Szia! Én a Hydra vagyok.', at: serverTimestamp(), t: 0 })));
await t('tulaj olvasottnak jelöli', assertSucceeds(updateDoc(doc(owner, 'hydra', 'bela'), { unread: false, lastText: '🤖 Szia!' })));
await t('tulaj más mezőt nem írhat át (t)', assertFails(updateDoc(doc(owner, 'hydra', 'bela'), { t: 5 })));
await t('tulaj nem létező beszélgetésbe nem válaszol', assertFails(setDoc(doc(collection(owner, 'hydra', 'senki', 'msgs')), { role: 'ai', text: 'x', at: serverTimestamp(), t: 0 })));
await t('tulaj törli a beszélgetést', assertSucceeds(deleteDoc(doc(owner, 'hydra', 'csaba'))));

const zero = as(ZERO);
await t('Zero listázza a beszélgetéseket', assertSucceeds(getDocs(collection(zero, 'hydra'))));
await t('Zero „ai” választ ír (by: saját)', assertSucceeds(setDoc(doc(collection(zero, 'hydra', 'bela', 'msgs')), { role: 'ai', text: 'Itt a Hydra!', at: serverTimestamp(), t: 0, by: ZERO })));
await t('Zero nem írhat a tulaj nevében (by: tulaj)', assertFails(setDoc(doc(collection(zero, 'hydra', 'bela', 'msgs')), { role: 'ai', text: 'x', at: serverTimestamp(), t: 0, by: OWNER })));
await t('Zero olvasottnak jelöl', assertSucceeds(updateDoc(doc(zero, 'hydra', 'bela'), { unread: false, lastText: '🤖 Itt a Hydra!' })));
await t('Zero jelenléte (meta/hydra)', assertSucceeds(setDoc(doc(zero, 'meta', 'hydra'), { online: true, at: serverTimestamp() })));
await t('Zero jelenléte automata válasszal (ai)', assertSucceeds(setDoc(doc(zero, 'meta', 'hydra'), { online: true, at: serverTimestamp(), ai: true })));
await t('az ai mező csak logikai lehet', assertFails(setDoc(doc(zero, 'meta', 'hydra'), { online: true, at: serverTimestamp(), ai: 'igen' })));
await t('Zero személyiséget ment (meta/hydraszem)', assertSucceeds(setDoc(doc(zero, 'meta', 'hydraszem'), { ultra: 'Hydra vagy.', csepp: '', neptun: '', at: serverTimestamp() })));
await t('látogató nem írhat személyiséget', assertFails(setDoc(doc(guest('kati'), 'meta', 'hydraszem'), { ultra: 'x', csepp: '', neptun: '', at: serverTimestamp() })));
await t('túl hosszú személyiség → tiltva', assertFails(setDoc(doc(zero, 'meta', 'hydraszem'), { ultra: 'x'.repeat(2001), csepp: '', neptun: '', at: serverTimestamp() })));
await t('a személyiségbe más mező nem kerülhet', assertFails(setDoc(doc(zero, 'meta', 'hydraszem'), { ultra: '', csepp: '', neptun: '', at: serverTimestamp(), gep: 'x' })));
await t('a jelenlétbe más mező nem kerülhet', assertFails(setDoc(doc(zero, 'meta', 'hydra'), { online: true, at: serverTimestamp(), ai: true, gep: 'x' })));
await t('főkapcsoló: mi válaszolunk (mod: ember, összefésülve)', assertSucceeds(setDoc(doc(zero, 'meta', 'hydra'), { online: true, at: serverTimestamp(), mod: 'ember' }, { merge: true })));
await t('főkapcsoló: AI válaszol (mod: ai)', assertSucceeds(setDoc(doc(owner, 'meta', 'hydra'), { online: true, at: serverTimestamp(), mod: 'ai' }, { merge: true })));
await t('a főkapcsoló csak ember / ai lehet', assertFails(setDoc(doc(owner, 'meta', 'hydra'), { online: true, at: serverTimestamp(), mod: 'robot' }, { merge: true })));
await t('modellt futtató lap szívverése (ai + aiAt)', assertSucceeds(setDoc(doc(zero, 'meta', 'hydra'), { online: true, at: serverTimestamp(), ai: true, aiAt: serverTimestamp() }, { merge: true })));
await t('a másik lap szívverése nem nyúl az aiAt-hez', assertSucceeds(setDoc(doc(owner, 'meta', 'hydra'), { online: true, at: serverTimestamp() }, { merge: true })));
await t('az aiAt nem hamisítható régebbire', assertFails(setDoc(doc(owner, 'meta', 'hydra'), { online: true, at: serverTimestamp(), aiAt: Timestamp.fromMillis(Date.now() - 60e3) }, { merge: true })));
await t('más nem kapcsolhatja át a főkapcsolót', assertFails(setDoc(doc(anna, 'meta', 'hydra'), { online: true, at: serverTimestamp(), mod: 'ember' }, { merge: true })));
await t('Zero értesítést kap (batch-ben)', assertSucceeds(send(guest('nora'), 'nora', 'Szia Zero', { notif: {} }).then(() => null) ));
await t('látogató értesítése Zerónak', assertSucceeds((() => { const g = guest('olga'), b = writeBatch(g);
  b.set(doc(collection(g, 'hydra', 'olga', 'msgs')), { role: 'user', text: 'x', at: serverTimestamp(), t: 0 });
  b.set(doc(g, 'hydra', 'olga'), { lastAt: serverTimestamp(), lastText: 'x', unread: true, t: 0 });
  b.set(doc(collection(g, 'users', OWNER, 'notifs')), { type: 'hydra', text: 'x', link: '#/eszkozok/hydra', by: 'olga', at: serverTimestamp(), read: false });
  b.set(doc(collection(g, 'users', ZERO, 'notifs')), { type: 'hydra', text: 'x', link: '#/eszkozok/hydra', by: 'olga', at: serverTimestamp(), read: false }); return b.commit(); })()));
await t('látogató „by” mezővel nem írhat másnak', assertFails(send(guest('pali'), 'pali', 'x', { extra: {} }).then(() => setDoc(doc(collection(guest('pali'), 'hydra', 'pali', 'msgs')), { role: 'user', text: 'x', at: serverTimestamp(), t: 0, by: ZERO }))));
await t('más tag nem válaszolhat a Hydra nevében', assertFails(setDoc(doc(collection(anna, 'hydra', 'bela', 'msgs')), { role: 'ai', text: 'x', at: serverTimestamp(), t: 0 })));

await t('tulaj jelenléte (meta/hydra)', assertSucceeds(setDoc(doc(owner, 'meta', 'hydra'), { online: true, at: serverTimestamp() })));
await t('jelenlét olvasható kijelentkezve is', assertSucceeds(getDoc(doc(anon, 'meta', 'hydra'))));
await t('más nem írhatja a jelenlétet', assertFails(setDoc(doc(anna, 'meta', 'hydra'), { online: false, at: serverTimestamp() })));

await env.cleanup();
console.log(`\n${n - bad}/${n} zöld`); process.exit(bad ? 1 : 0);
