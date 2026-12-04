// HGWS – Online eszközeink (#/eszkozok): a lista az eszkozok/lista.js-ből jön, az eszközök az eszkozok/<id>/ mappákban vannak.
// Leírás és új eszköz felvétele: eszkozok/README.md
import { $, esc } from './core.js?v=202612041228';
import { ESZKOZOK } from '../eszkozok/lista.js?v=202612041228';

const STATUSZ = { uj: 'ÚJ', beta: 'BÉTA', hamarosan: 'HAMAROSAN' };
const kulso = e => /^https?:/.test(e.link || '');
const cimOf = e => e.link || 'eszkozok/' + e.id + '/index.html';

function kartya(e) {
  const var_ = e.statusz === 'hamarosan', uj = !var_ && (e.ujlap || kulso(e)), jel = STATUSZ[e.statusz] ? `<span class="eszj">${STATUSZ[e.statusz]}</span>` : '';
  const bel = `<span class="eszi"><i class="ic ic-${esc(e.ikon || 'wrench')}"></i></span>${jel}<b>${esc(e.cim)}</b><p>${esc(e.rovid || '')}</p>`;
  if (var_) return `<div class="eszk var" style="--c:${esc(e.szin || '#e8b656')}">${bel}</div>`;
  return `<a class="eszk" style="--c:${esc(e.szin || '#e8b656')}" href="${uj ? esc(cimOf(e)) : '#/eszkozok/' + esc(e.id)}"${uj ? ' target="_blank" rel="noopener"' : ''}>${bel}</a>`;
}

export function render(id) {
  const [eid, ...rest] = String(id || '').split('/'), sub = rest.join('/'); id = eid;   // #/eszkozok/<id>/<al-cím> → az eszköz a „#<al-cím>”-et kapja
  const e = id ? ESZKOZOK.find(x => x.id === id && x.statusz !== 'hamarosan' && !x.ujlap && !kulso(x)) : null;
  if (id && !e) { location.replace('#/eszkozok'); return; }
  if (e) {   // egy eszköz, az oldalba ágyazva
    document.title = e.cim + ' · HGWS';
    $('#page').innerHTML = `<div class="eszfut"><div class="eszfej"><a href="#/eszkozok"><i class="ic ic-chevron-left"></i> Online eszközeink</a><b>${esc(e.cim)}</b></div><iframe src="${esc(cimOf(e) + (sub ? '#' + encodeURIComponent(sub) : ''))}" title="${esc(e.cim)}" allow="clipboard-read; clipboard-write; fullscreen"></iframe></div>`;
    return;
  }
  document.title = 'Online eszközeink · HGWS';
  $('#page').innerHTML = `<div class="pg eszpage"><div class="eyebrow">// HGWS</div><h1 class="gold">Online eszközeink</h1>
    <div class="eszgrid">${ESZKOZOK.map(kartya).join('') || '<p class="lead">Hamarosan.</p>'}</div></div>`;
}
