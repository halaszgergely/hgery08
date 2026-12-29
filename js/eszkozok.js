// HGWS – Online eszközeink (#/eszkozok): a lista az eszkozok/lista.js-ből jön, az eszközök az eszkozok/<id>/ mappákban vannak.
// Leírás és új eszköz felvétele: eszkozok/README.md
import { $, esc } from './core.js?v=202612290758';
import { ESZKOZOK } from '../eszkozok/lista.js?v=202612290758';

const STATUSZ = { uj: 'ÚJ', frissitve: 'FRISSÍTVE', beta: 'BÉTA', hamarosan: 'HAMAROSAN' };
const kulso = e => /^https?:/.test(e.link || '');
// a verziószám a lap címébe is bekerül, különben a böngésző és a Cloudflare a régi eszközoldalt adja vissza egy kiadás után
const V = new URL(import.meta.url).search;
const cimOf = e => e.link || 'eszkozok/' + e.id + '/index.html' + V;

function kartya(e) {
  const var_ = e.statusz === 'hamarosan', uj = !var_ && (e.ujlap || kulso(e)), jel = STATUSZ[e.statusz] ? `<span class="eszj">${STATUSZ[e.statusz]}</span>` : '';
  const bel = `<span class="eszi"><i class="ic ic-${esc(e.ikon || 'wrench')}"></i></span>${jel}<b>${esc(e.cim)}</b><p>${esc(e.rovid || '')}</p>`;
  if (var_) return `<div class="eszk var" style="--c:${esc(e.szin || '#e8b656')}">${bel}</div>`;
  return `<a class="eszk" style="--c:${esc(e.szin || '#e8b656')}" href="${uj ? esc(cimOf(e)) : '#/eszkozok/' + esc(e.id)}"${uj ? ' target="_blank" rel="noopener"' : ''}>${bel}</a>`;
}

// látogatóként mit lát: a rejtett csak adminnak, a zárt csak béta-tesztelőnek nyílik meg
const nyithato = (e, ctx) => (!e.rejtett || ctx.admin) && (!e.zart || ctx.beta || ctx.admin);
const listaban = (e, ctx) => !e.unl && !e.rejtett && (!e.zart || ctx.beta || ctx.admin);

// az Unlisted oldal alja: a linkkel elérhető, de a listában nem szereplő eszközök
export function unlistedHtml(ctx = {}) {
  const l = ESZKOZOK.filter(e => e.unl && (!e.zart || ctx.beta || ctx.admin));
  return l.length ? `<section class="eszunl"><h2><i class="ic ic-wrench"></i> Online eszközök</h2><div class="eszgrid">${l.map(kartya).join('')}</div></section>` : '';
}

// az Arcade-ba költözött eszközök régi címe oda visz
const ATKOLTOZOTT = { tozsde: '#/arcade/tozsde' };

export function render(id, ctx = {}) {
  const [eid, ...rest] = String(id || '').split('/'), sub = rest.join('/'); id = eid;   // #/eszkozok/<id>/<al-cím> → az eszköz a „#<al-cím>”-et kapja
  const e = id ? ESZKOZOK.find(x => x.id === id && x.statusz !== 'hamarosan' && !x.ujlap && !kulso(x)) : null;
  if (id && !e) { location.replace(ATKOLTOZOTT[id] || '#/eszkozok'); return; }
  if (e && !nyithato(e, ctx)) {
    document.title = 'Online eszközeink · HGWS';
    $('#page').innerHTML = '<div class="full"><div><div class="big"><i class="ic ic-lock"></i></div><h2>Ez az eszköz most nem érhető el</h2><p><a href="#/eszkozok">Vissza az Online eszközeinkhez</a></p></div></div>';
    return;
  }
  if (e && e.id === 'hydra') {   // a Hydra önálló oldalon fut (csak így lehet többszálú – a főoldal nem lehet elszigetelt mód); a vissza gomb az előző oldalra visz
    location.replace(cimOf(e) + (sub ? '#' + encodeURIComponent(sub) : '')); return;
  }
  if (e) {   // egy eszköz, az oldalba ágyazva
    document.title = e.cim + ' · HGWS';
    $('#page').innerHTML = `<div class="eszfut"><div class="eszfej"><a href="#/eszkozok"><i class="ic ic-chevron-left"></i> Online eszközeink</a><b>${esc(e.cim)}</b></div><iframe src="${esc(cimOf(e) + (sub ? '#' + encodeURIComponent(sub) : ''))}" title="${esc(e.cim)}" allow="clipboard-write; fullscreen; microphone; autoplay"></iframe></div>`;
    return;
  }
  document.title = 'Online eszközeink · HGWS';
  $('#page').innerHTML = `<div class="pg eszpage"><div class="eyebrow">// HGWS</div><h1 class="gold">Online eszközeink</h1>
    <div class="eszgrid">${ESZKOZOK.filter(e => listaban(e, ctx)).map(kartya).join('') || '<p class="lead">Hamarosan.</p>'}</div></div>`;
}
