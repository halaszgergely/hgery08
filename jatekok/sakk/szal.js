/* HGWS Sakk – a gépi ellenfél munkaszála: a keresés itt fut, hogy a tábla közben is folyamatosan mozogjon. */
import { Sakk, legjobbLepes } from './sakk.js?v=202612111633';
onmessage = e => { const { id, fen, lepesek, opt } = e.data, g = new Sakk(fen); for (const u of lepesek) g.jatssz(g.uciLepes(u)); const r = legjobbLepes(g, opt); postMessage({ id, uci: r ? g.uci(r.m) : null, pont: r ? r.pont : 0, melyseg: r ? r.melyseg : 0 }); };
