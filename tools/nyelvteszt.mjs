// Firestore-szabályok tesztje: a felhasználó nyelve (users/{uid}.lang) és az ünnepi téma (meta/tema).
// Futtatás a repó gyökeréből:
//   npm i --no-save @firebase/rules-unit-testing firebase
//   firebase emulators:exec --only firestore --project demo-hgws "node tools/nyelvteszt.mjs"
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, getDoc, deleteField } from 'firebase/firestore';

const OWNER = 'bzKz3gAS55hLmf3pru7Ljw0NETN2';
const env = await initializeTestEnvironment({ projectId: 'demo-hgws', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
await env.clearFirestore();
await env.withSecurityRulesDisabled(async c => {
  const db = c.firestore(), u = (id, x = {}) => setDoc(doc(db, 'users', id), { name: id, nameLower: id, role: 'user', banned: false, ...x });
  await u('anna'); await u(OWNER, { name: 'Tulaj', nameLower: 'tulaj', role: 'owner' }); await u('admin1', { role: 'admin' });
  await setDoc(doc(db, 'roles', 'admin'), { perms: ['manageTags'], rank: 90 });
});
const as = id => env.authenticatedContext(id, { email_verified: true, email: id + '@x.hu' }).firestore();
const guest = env.unauthenticatedContext().firestore();
let ok = 0, bad = 0;
const t = async (name, p) => { try { await p; ok++; console.log('✓', name); } catch (e) { bad++; console.log('✗', name, '–', e.message?.split('\n')[0]); } };

await t('saját nyelv: en', assertSucceeds(updateDoc(doc(as('anna'), 'users', 'anna'), { lang: 'en' })));
await t('saját nyelv: hu', assertSucceeds(updateDoc(doc(as('anna'), 'users', 'anna'), { lang: 'hu' })));
await t('érvénytelen nyelv: de', assertFails(updateDoc(doc(as('anna'), 'users', 'anna'), { lang: 'de' })));
await t('nyelv törlése', assertSucceeds(updateDoc(doc(as('anna'), 'users', 'anna'), { lang: deleteField() })));
await t('más nyelvét nem állíthatja', assertFails(updateDoc(doc(as('anna'), 'users', OWNER), { lang: 'en' })));
await t('tulaj nyelve: en', assertSucceeds(updateDoc(doc(as(OWNER), 'users', OWNER), { lang: 'en' })));
await t('tulaj érvénytelen nyelv', assertFails(updateDoc(doc(as(OWNER), 'users', OWNER), { lang: 'xx' })));
await t('meta/tema olvasása vendégként', assertSucceeds(getDoc(doc(guest, 'meta', 'tema'))));
await t('meta/tema írása sima tagként', assertFails(setDoc(doc(as('anna'), 'meta', 'tema'), { mod: 'be' })));
await t('meta/tema írása tulajként', assertSucceeds(setDoc(doc(as(OWNER), 'meta', 'tema'), { mod: 'be' })));
await t('meta/tema érvénytelen érték', assertFails(setDoc(doc(as(OWNER), 'meta', 'tema'), { mod: 'mindig' })));
await t('meta/tema extra mező', assertFails(setDoc(doc(as(OWNER), 'meta', 'tema'), { mod: 'ki', x: 1 })));
console.log(`\n${ok} sikeres, ${bad} hibás`);
await env.cleanup();
process.exit(bad ? 1 : 0);
