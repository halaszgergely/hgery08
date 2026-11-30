// Fájlküldő (transfers, transfers/*/ice) szabálytesztje a Firebase Emulatorral.
//   firebase emulators:exec --only firestore --project demo-hgws "node tools/fajlkuldoteszt.mjs"
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteDoc, getDoc, getDocs, addDoc, collection, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-hgws', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
await env.withSecurityRulesDisabled(async c => { const db = c.firestore();
  for (const p of ['anna', 'bela', 'csaba']) await setDoc(doc(db, 'users', p), { name: p[0].toUpperCase() + p.slice(1), role: 'user', banned: false });
  await setDoc(doc(db, 'users', 'tiltott'), { name: 'Tiltott', role: 'user', banned: true }); });
const as = id => env.authenticatedContext(id, { email_verified: true }).firestore();
const guest = env.authenticatedContext('vendeg', { firebase: { sign_in_provider: 'anonymous' } }).firestore();
let n = 0, bad = 0; const t = async (name, p) => { n++; try { await p; console.log('✅', name); } catch (e) { bad++; console.log('❌', name, '–', e.message?.split('\n')[0]); } };
const anna = as('anna'), bela = as('bela'), csaba = as('csaba'), tiltott = as('tiltott'), nobody = env.unauthenticatedContext().firestore();
const ID = 'A'.repeat(32), ID2 = 'B'.repeat(32), ID3 = 'C'.repeat(32), ID4 = 'D'.repeat(32);
const X = (db, id = ID) => doc(db, 'transfers', id), ICE = (db, id = ID) => collection(db, 'transfers', id, 'ice');
const xfer = (sender, name, x = {}) => ({ sender, senderName: name, receiver: null, receiverName: null, files: [{ n: 'a.txt', s: 5, t: 'text/plain' }], total: 5, enc: false,
  state: 'open', rAccept: false, sAccept: false, createdAt: serverTimestamp(), ...x });

console.log('--- létrehozás');
await t('vendég nem hozhat létre', assertFails(setDoc(X(guest), xfer('vendeg', 'Vendég'))));
await t('kijelentkezve nem', assertFails(setDoc(X(nobody), xfer('x', 'X'))));
await t('tiltott tag nem', assertFails(setDoc(X(tiltott), xfer('tiltott', 'Tiltott'))));
await t('más nevében nem', assertFails(setDoc(X(anna), xfer('bela', 'Bela'))));
await t('hamis küldőnévvel nem', assertFails(setDoc(X(anna), xfer('anna', 'Admin'))));
await t('előre megadott fogadóval nem', assertFails(setDoc(X(anna), xfer('anna', 'Anna', { receiver: 'bela', receiverName: 'Bela' }))));
await t('előre elfogadva nem', assertFails(setDoc(X(anna), xfer('anna', 'Anna', { rAccept: true }))));
await t('ismeretlen mezővel nem', assertFails(setDoc(X(anna), xfer('anna', 'Anna', { admin: true }))));
await t('rövid azonosítóval nem', assertFails(setDoc(doc(anna, 'transfers', 'rovid'), xfer('anna', 'Anna'))));
await t('hamis időbélyeggel nem', assertFails(setDoc(X(anna), xfer('anna', 'Anna', { createdAt: Timestamp.fromMillis(Date.now() + 3600e3) }))));
await t('szabályos szoba', assertSucceeds(setDoc(X(anna), xfer('anna', 'Anna'))));
await t('listázni senki nem tud', assertFails(getDocs(query(collection(anna, 'transfers'), where('sender', '==', 'anna')))));

console.log('--- csatlakozás');
await t('idegen nem olvashatja a csatlakozás előtt', assertFails(getDoc(X(bela))));
await t('a küldő nem lehet a saját fogadója', assertFails(updateDoc(X(anna), { receiver: 'anna', receiverName: 'Anna' })));
await t('más nevében nem csatlakozhat', assertFails(updateDoc(X(bela), { receiver: 'csaba', receiverName: 'Csaba' })));
await t('hamis névvel nem', assertFails(updateDoc(X(bela), { receiver: 'bela', receiverName: 'Anna' })));
await t('vendég nem csatlakozhat', assertFails(updateDoc(X(guest), { receiver: 'vendeg', receiverName: 'Vendég' })));
await t('csatlakozás közben mást nem írhat', assertFails(updateDoc(X(bela), { receiver: 'bela', receiverName: 'Bela', rAccept: true })));
await t('az első csatlakozó beléphet', assertSucceeds(updateDoc(X(bela), { receiver: 'bela', receiverName: 'Bela' })));
await t('harmadik fél már nem', assertFails(updateDoc(X(csaba), { receiver: 'csaba', receiverName: 'Csaba' })));
await t('harmadik fél nem olvashatja', assertFails(getDoc(X(csaba))));
await t('a fogadó olvashatja', assertSucceeds(getDoc(X(bela))));
await t('a küldő olvashatja', assertSucceeds(getDoc(X(anna))));

console.log('--- bemutatkozás és elfogadás');
await t('a fogadó nem írhat ajánlatot', assertFails(updateDoc(X(bela), { offer: 'v=0' })));
await t('a fogadó nem válaszolhat ajánlat előtt', assertFails(updateDoc(X(bela), { answer: 'v=0' })));
await t('a fogadó nem fogadhat el válasz előtt', assertFails(updateDoc(X(bela), { rAccept: true })));
await t('a küldő ajánlata', assertSucceeds(updateDoc(X(anna), { offer: 'v=0 offer' })));
await t('az ajánlat nem írható felül', assertFails(updateDoc(X(anna), { offer: 'v=0 masik' })));
await t('a küldő nem írhat választ', assertFails(updateDoc(X(anna), { answer: 'v=0' })));
await t('túl hosszú válasz nem', assertFails(updateDoc(X(bela), { answer: 'x'.repeat(20001) })));
await t('a fogadó válasza', assertSucceeds(updateDoc(X(bela), { answer: 'v=0 answer' })));
await t('ICE: a küldő ír', assertSucceeds(addDoc(ICE(anna), { from: 'anna', c: '{}', at: serverTimestamp() })));
await t('ICE: más nevében nem', assertFails(addDoc(ICE(bela), { from: 'anna', c: '{}', at: serverTimestamp() })));
await t('ICE: harmadik fél nem ír', assertFails(addDoc(ICE(csaba), { from: 'csaba', c: '{}', at: serverTimestamp() })));
await t('ICE: harmadik fél nem olvas', assertFails(getDocs(ICE(csaba))));
await t('ICE: a fogadó olvas', assertSucceeds(getDocs(query(ICE(bela), where('from', '==', 'anna')))));
await t('a küldő nem hagyhatja jóvá a fogadó elfogadása előtt', assertFails(updateDoc(X(anna), { sAccept: true })));
await t('a küldő nem fogadhat el a fogadó helyett', assertFails(updateDoc(X(anna), { rAccept: true })));
await t('a fogadó nem hagyhat jóvá a küldő helyett', assertFails(updateDoc(X(bela), { sAccept: true })));
await t('a fogadó elfogad', assertSucceeds(updateDoc(X(bela), { rAccept: true })));
await t('az elfogadás nem vonható vissza mezővel', assertFails(updateDoc(X(bela), { rAccept: false })));
await t('a küldő jóváhagy', assertSucceeds(updateDoc(X(anna), { sAccept: true })));
await t('ismeretlen állapot nem', assertFails(updateDoc(X(bela), { state: 'open2' })));
await t('a fogadó lezárja (kész)', assertSucceeds(updateDoc(X(bela), { state: 'done' })));
await t('lezárt szobába nem írható semmi', assertFails(updateDoc(X(anna), { state: 'cancel' })));
await t('lezárt szobába nem írható ICE', assertFails(addDoc(ICE(anna), { from: 'anna', c: '{}', at: serverTimestamp() })));
await t('harmadik fél nem törölhet', assertFails(deleteDoc(X(csaba))));
await t('a küldő törli az ICE-t', assertSucceeds(getDocs(ICE(anna)).then(s => Promise.all(s.docs.map(d => deleteDoc(doc(anna, d.ref.path)))))));
await t('a küldő törli a szobát', assertSucceeds(deleteDoc(X(anna))));

console.log('--- megszakítás, lejárat');
await t('új szoba', assertSucceeds(setDoc(X(anna, ID2), xfer('anna', 'Anna'))));
await t('a küldő lemondja csatlakozás előtt', assertSucceeds(updateDoc(X(anna, ID2), { state: 'cancel' })));
await t('lemondott szobába nem lehet csatlakozni', assertFails(updateDoc(X(bela, ID2), { receiver: 'bela', receiverName: 'Bela' })));
await env.withSecurityRulesDisabled(async c => setDoc(doc(c.firestore(), 'transfers', ID3), xfer('anna', 'Anna', { createdAt: Timestamp.fromMillis(Date.now() - 16 * 60e3) })));
await t('lejárt szobába nem lehet csatlakozni', assertFails(updateDoc(X(bela, ID3), { receiver: 'bela', receiverName: 'Bela' })));
await t('lejárt szobába a küldő sem írhat', assertFails(updateDoc(X(anna, ID3), { state: 'cancel' })));
await t('lejárt szobát a küldő törölhet', assertSucceeds(deleteDoc(X(anna, ID3))));
await t('új szoba 2', assertSucceeds(setDoc(X(anna, ID4), xfer('anna', 'Anna'))));
await t('csatlakozás 2', assertSucceeds(updateDoc(X(bela, ID4), { receiver: 'bela', receiverName: 'Bela' })));
await t('a fogadó megszakítja', assertSucceeds(updateDoc(X(bela, ID4), { state: 'cancel' })));
await t('a fogadó törölheti', assertSucceeds(deleteDoc(X(bela, ID4))));

console.log(`\n${n - bad} / ${n} rendben`); await env.cleanup(); process.exit(bad ? 1 : 0);
