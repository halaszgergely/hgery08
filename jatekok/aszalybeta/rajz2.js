/* Aszálytúlélő – A Kiszáradt Korona (DLC béta): az új területek ellenségei és bossai (ugyanazzal a rajzkészlettel, mint a rajz.js). */
import { _face as face, _G as G, _O as O, _gr as gr, _S as S, _Y as Y, _L as L, _B as B, _P as P, _R as R, _GL as GL, _st as st, _hood as hood, _robe as robe, _helm as helm } from './rajz.js?v=202612111717';
export const DEFS2 = `${gr('gMi', '#e8f4ff', '#9ab8d8', '#4a5a8a')}${gr('gSa', '#ffffff', '#d8e4ec', '#8a9aa8')}${gr('gSw', '#7a9a6a', '#3e5a3a', '#1c2a1c')}${gr('gBo', '#f0e8d0', '#b8a888', '#6a5a48')}${gr('gIr', '#6a6470', '#34303a', '#141218')}${gr('gPu', '#b08ae0', '#5a3a9a', '#24143e')}${gr('gIc', '#e8fbff', '#8ad8f0', '#2a7aa8')}${gr('gWm', '#8a9ab8', '#46557a', '#1a2240')}${gr('gFr', '#ffffff', '#e4eefa', '#b4c8e4')}${gr('gDr', '#f6fafc', '#c8d6e0', '#7a8c9c')}${gr('gBn', '#fbf4e0', '#d8c8a4', '#8a7858')}${gr('gRo', '#9a2a22', '#4e0e0c', '#1c0404')}${gr('gGd', '#fff0b0', '#e0a838', '#8a5a12')}`;
/* [id, név, terület, szerep, leírás, élet, sebesség, rajz] */
export const EN2 = [
['lidercfeny', 'Lidércfény', 'lap', 'Csaló', 'A láp fölött táncoló kék láng. Közel csal, aztán szétrobban, és égő foltot hagy maga után.', 1, 4,
 S(60, 14, 110) + GL(60, 56, 36, '#6ad8ff', .55) + P('M46 96 Q40 104 46 110 Q52 104 46 96Z', 'url(#gIc)', 'opacity=".7"') + P('M76 98 Q71 106 76 112 Q81 106 76 98Z', 'url(#gIc)', 'opacity=".6"')
 + P('M60 8 Q66 26 80 28 Q74 38 86 54 Q92 80 60 92 Q28 80 34 54 Q46 38 40 28 Q54 26 60 8Z', 'url(#gIc)') + P('M60 30 Q70 46 74 60 Q76 80 60 86 Q44 80 46 60 Q50 46 60 30Z', '#eafcff')
 + P('M48 58 L58 63 L49 68Z', '#0c3e72') + P('M72 58 L62 63 L71 68Z', '#0c3e72') + GL(53, 63, 3, '#fff', .9) + GL(67, 63, 3, '#fff', .9) + B('M52 75 L56 72 L60 76 L64 72 L68 75', 1.6, '#0c3e72') + B('M60 14 Q63 24 60 30', 1.2, '#fff', .7) + R(50, 48, 4, 8, .5) + GL(32, 34, 4, '#bff', .8) + GL(90, 40, 3, '#bff', .8) + GL(86, 88, 3, '#bff', .7)],
['vizihulla', 'Lápi vízihulla', 'lap', 'Horda', 'A szentély elsüllyedt zarándokai. Nád és hínár lóg róluk, lassan, de megállíthatatlanul gázolnak feléd.', 2, 2,
 S(60, 28) + L('M50 82 L44 104', 'url(#gSw)', 6) + L('M66 82 L72 104', 'url(#gSw)', 6) + P('M38 46 Q58 36 78 46 L82 86 L70 80 L60 90 L50 80 L36 88Z', 'url(#gSw)') + B('M44 56 Q52 70 46 84 M70 54 Q64 70 72 82', 1.6, '#9ad06a', .8) + L('M74 52 L92 60 L96 76', '#8ab0a0', 5) + L('M40 52 L26 62 L22 78', '#8ab0a0', 5) + hood(58, 32, 13, 'url(#gSw)', '#9aff9a') + B('M50 20 L44 4 M58 17 L60 0 M66 20 L74 6', 1.8, '#6a9a4a') + P('M42 2 L46 8 L42 12Z', '#5a3a1e')],
['bekasaman', 'Békasámán', 'lap', 'Lövész', 'Csuklyás varangy-varázsló. Távolról mérgező iszapgömböket köp, és hátrál, ha a közelébe érsz.', 2, 2,
 S(60, 32) + L('M94 106 L88 22', 'url(#gW)', 3.4) + GL(88, 16, 10, '#9aff6a', .85) + `<ellipse cx="88" cy="18" rx="6.5" ry="7" fill="url(#gBo)" ${G}/><circle cx="85.6" cy="17" r="1.6" fill="${O}"/><circle cx="90.4" cy="17" r="1.6" fill="${O}"/>` + B('M86 22 L90 22', 1) + P('M84 28 L88 40 L92 28Z', '#9aff6a', 'opacity=".85"')
 + P('M26 102 Q22 70 42 60 L78 60 Q98 70 94 102 Q60 112 26 102Z', 'url(#gPu)') + B('M34 92 Q60 100 86 92', 1.4, '#e8c860', .8) + [[40, 84], [60, 88], [80, 84]].map(([x, y]) => `<polygon points="${st(x, y, 3.4, 1.4, 4, .78)}" fill="#e8c860"/>`).join('')
 + P('M44 62 Q40 84 60 88 Q80 84 76 62Z', '#c8d89a') + B('M50 70 Q60 74 70 70 M52 78 Q60 81 68 78', 1, '#6a8a4a', .8)
 + L('M36 70 L22 82', 'url(#gSw)', 6) + P('M22 80 L12 78 L16 86 L12 92 L22 88Z', 'url(#gSw)') + L('M82 72 L92 62', 'url(#gSw)', 6)
 + P('M36 62 Q34 40 60 36 Q86 40 84 62 Q60 74 36 62Z', 'url(#gSw)') + `<circle cx="46" cy="38" r="8.4" fill="url(#gSw)" ${G}/><circle cx="74" cy="38" r="8.4" fill="url(#gSw)" ${G}/><circle cx="46" cy="38" r="5.4" fill="#ffe86a" ${G}/><circle cx="74" cy="38" r="5.4" fill="#ffe86a" ${G}/>` + B('M42.6 38 L49.4 38 M70.6 38 L77.4 38', 2.4)
 + B('M42 56 Q60 66 78 56', 2) + `<circle cx="56" cy="48" r="1" fill="${O}"/><circle cx="64" cy="48" r="1" fill="${O}"/><circle cx="42" cy="50" r="1.6" fill="#55784a"/><circle cx="80" cy="52" r="1.4" fill="#55784a"/>`
 + P('M30 64 Q28 26 60 18 Q92 26 90 64 Q84 50 80 46 Q82 34 74 30 Q60 24 46 30 Q38 34 40 46 Q36 50 30 64Z', 'url(#gPu)') + P('M56 20 L60 8 L64 20Z', 'url(#gPu)') + B('M34 58 Q34 40 42 32', 1, '#d8b8ff', .5)
 + B('M44 64 Q60 72 76 64', 1.4, '#f4ead6') + [48, 54, 60, 66, 72].map((x, i) => `<circle cx="${x}" cy="${[66, 68.4, 69.4, 68.4, 66][i]}" r="1.8" fill="#f4ead6" stroke="${O}" stroke-width=".8"/>`).join('')],
['mocsartroll', 'Mocsártroll', 'lap', 'Tank', 'Mohával benőtt óriás a láp mélyéről. Lassú, rengeteget kibír, és minden lépése megremegteti a talajt.', 5, 1,
 `<g transform="translate(-7 0)">` + S(60, 42) + L('M106 98 L112 22', 'url(#gW)', 8) + P('M104 30 L96 22 L106 20Z M118 34 L126 26 L116 24Z M106 44 L98 40 L106 36Z', 'url(#gBo)') + B('M108 50 L111 70', 1.2, '#3a2412', .8)
 + L('M46 86 L42 104', 'url(#gSw)', 12) + L('M76 86 L80 104', 'url(#gSw)', 12) + P('M32 102 L52 102 L54 110 L28 110Z M70 102 L90 102 L94 110 L68 110Z', '#3e5a3a')
 + P('M24 54 Q26 20 62 18 Q98 20 100 54 Q102 86 82 92 L42 92 Q22 86 24 54Z', 'url(#gSw)')
 + P('M26 50 Q30 20 62 18 Q92 20 98 46 Q84 30 62 30 Q40 30 26 50Z', '#8ab85a') + B('M40 26 L36 12 M52 20 L52 6 M74 20 L78 8 M88 28 L96 18', 2.2, '#6a9a4a') + P('M30 14 L38 14 L34 6Z', '#c8342a') + `<ellipse cx="82" cy="12" rx="6" ry="3.4" fill="#c8342a" ${G}/><circle cx="80" cy="11" r="1" fill="#fff"/><circle cx="84" cy="12" r="1" fill="#fff"/>` + L('M82 15 L82 22', '#f4ead6', 2)
 + P('M38 82 L86 82 L82 98 L62 104 L42 98Z', 'url(#gU)') + B('M40 84 L84 84', 2.4, '#3a2a18')
 + L('M26 56 L10 80 L16 100', 'url(#gSw)', 12) + `<circle cx="16" cy="102" r="8" fill="url(#gSw)" ${G}/>` + B('M11 100 L21 100 M12 105 L20 105', 1, '#1c2a1c', .7)
 + L('M98 56 L110 76 L106 94', 'url(#gSw)', 12) + `<circle cx="106" cy="96" r="8" fill="url(#gSw)" ${G}/>`
 + P('M40 44 L26 34 L38 58Z', '#55784a') + P('M84 44 L98 34 L86 58Z', '#55784a')
 + P('M40 40 Q62 28 84 40 L82 66 Q62 76 42 66Z', '#55784a') + P('M40 42 Q62 32 84 42 L80 50 Q62 44 44 50Z', '#2e4428')
 + Y(52, 50, '#ffd23f', 7, -1.6) + Y(72, 50, '#ffd23f', 7, 1.6) + P('M58 52 Q62 50 66 52 L65 60 Q62 62 59 60Z', '#3e5a3a') + B('M48 66 Q62 72 76 66', 1.8)
 + P('M49 66 L52 54 L56 67Z', '#f4ead6') + P('M68 67 L72 54 L75 66Z', '#f4ead6') + B('M34 70 Q40 76 38 84 M90 68 Q86 76 88 84', 1.2, '#1c2a1c', .7) + R(44, 30, 8, 4, .25) + '</g>'],
['sobanyasz', 'Sóbányász lidérc', 'so', 'Horda', 'A beomlott tárnákban rekedt törpebányászok. A sisaklámpájuk még mindig ég, a csákányuk még mindig sújt.', 2, 2,
 S(60, 26) + L('M88 100 L74 30', 'url(#gW)', 3) + P('M58 28 Q76 18 94 30 Q76 26 62 36Z', 'url(#gM)') + L('M50 84 L46 104', 'url(#gIr)', 7) + L('M66 84 L70 104', 'url(#gIr)', 7) + P('M36 54 Q58 44 80 54 L82 88 L36 88Z', 'url(#gU)') + B('M40 70 L78 70', 3, '#3a2a18') + `<rect x="54" y="66" width="10" height="8" fill="#d8a030" stroke="${O}" stroke-width="1.4"/>` + L('M78 58 L84 46', 'url(#gSa)', 5) + L('M38 58 L28 74', 'url(#gSa)', 5) + P('M42 48 Q40 60 58 66 Q76 60 74 48 Q58 54 42 48Z', 'url(#gSa)') + helm(58, 36, 15) + GL(58, 22, 7, '#ffe86a', .9) + `<circle cx="58" cy="22" r="3.4" fill="#fff6c0" stroke="${O}" stroke-width="1.2"/>` + Y(52, 36, '#8ad8ff', 4) + Y(64, 36, '#8ad8ff', 4)],
['kristalypok', 'Kristálypók', 'so', 'Falka', 'Sókristályból nőtt pók. Hármasával támad, oldalról kerül, és nagyon gyors.', 1, 4,
 S(60, 34, 102) + [['M46 60 L26 40 L8 62', 'M46 68 L20 66 L6 90', 'M50 76 L34 88 L26 104', 'M48 52 L34 28 L18 30'], ['M74 60 L94 40 L112 62', 'M74 68 L100 66 L114 90', 'M70 76 L86 88 L94 104', 'M72 52 L86 28 L102 30']].flat().map(d => B(d, 5.4, O) + B(d, 3, '#cfeaf8') + B(d, 1, '#fff', .8)).join('')
 + P('M60 92 L40 76 L44 54 L60 44 L76 54 L80 76Z', 'url(#gIc)') + B('M60 44 L60 92 M44 54 L80 76 M76 54 L40 76', 1, '#fff', .6) + P('M52 62 L60 50 L68 62 L60 70Z', '#fff', 'opacity=".5"')
 + P('M48 46 Q60 34 72 46 Q68 56 60 56 Q52 56 48 46Z', 'url(#gSa)') + P('M52 40 L48 24 L57 36Z', 'url(#gIc)') + P('M68 40 L72 24 L63 36Z', 'url(#gIc)') + P('M57 37 L60 20 L63 37Z', 'url(#gIc)')
 + Y(54, 46, '#ff4a8a', 4.4, -1) + Y(66, 46, '#ff4a8a', 4.4, 1) + `<circle cx="50" cy="50" r="1.3" fill="#ff4a8a"/><circle cx="70" cy="50" r="1.3" fill="#ff4a8a"/>` + P('M56 54 L57.5 62 L59 55Z', '#fff') + P('M61 55 L62.5 62 L64 54Z', '#fff') + R(52, 68, 4, 7, .35)],
['sodenever', 'Sódenevér', 'so', 'Raj', 'A tárnák mennyezetéről leszakadó, sóval belepett denevérek. Egyenként gyengék, de sosem jönnek egyedül.', 1, 5,
 S(60, 18, 108) + P('M60 56 Q40 30 8 40 Q22 50 20 66 Q34 58 40 72 Q50 62 60 70 Q70 62 80 72 Q86 58 100 66 Q98 50 112 40 Q80 30 60 56Z', 'url(#gSa)') + B('M60 56 L24 46 M60 56 L40 66 M60 56 L96 46 M60 56 L80 66', 1, '#6a7a88', .8) + P('M50 52 Q50 40 60 38 Q70 40 70 52 Q66 66 60 68 Q54 66 50 52Z', 'url(#gIr)') + P('M52 42 L48 28 L57 38Z', 'url(#gIr)') + P('M68 42 L72 28 L63 38Z', 'url(#gIr)') + Y(56, 50, '#ff5a3a', 3.4) + Y(64, 50, '#ff5a3a', 3.4) + P('M57 58 L58.5 63 L60 58Z', '#fff') + P('M60 58 L61.5 63 L63 58Z', '#fff')],
['sobalvany', 'Sóvá dermedt őr', 'so', 'Rohamozó', 'A törpekirály testőre, akit a só szoborrá dermesztett. Mozdulatlannak tűnik, aztán váratlanul rád ront.', 4, 2,
 S(60, 34) + L('M48 84 L46 104', 'url(#gT)', 10) + L('M72 84 L74 104', 'url(#gT)', 10) + P('M40 100 L54 100 L55 108 L38 108Z M66 100 L80 100 L82 108 L65 108Z', 'url(#gIr)')
 + P('M32 46 Q60 34 88 46 L84 90 L36 90Z', 'url(#gT)') + P('M44 52 L76 52 L72 78 L60 86 L48 78Z', 'url(#gIr)') + P('M60 58 L66 66 L60 76 L54 66Z', 'url(#gIc)') + GL(60, 67, 6, '#8ad8ff', .7) + B('M36 84 L84 84', 3, '#3a2a18') + B('M40 58 L46 70 L42 80 M80 60 L74 72 L78 82', 1.2, '#2a2620', .8)
 + L('M88 52 L100 70 L98 96', 'url(#gT)', 8) + P('M94 104 L102 104 L100 26 L96 26Z', 'url(#gW)') + P('M90 28 L98 4 L106 28 L98 34Z', 'url(#gM)') + B('M98 8 L98 30', 1, '#fff', .6)
 + P('M6 54 L34 48 L36 82 L21 98 L5 84Z', 'url(#gIr)') + P('M11 59 L30 55 L31 80 L21 91 L10 81Z', 'url(#gT)') + P('M20 62 L26 72 L20 82 L14 72Z', 'url(#gIc)')
 + P('M24 46 Q34 30 50 40 L48 54 L28 58Z', 'url(#gT)') + P('M96 46 Q86 30 70 40 L72 54 L92 58Z', 'url(#gT)')
 + P('M26 44 L30 24 L37 40Z', 'url(#gIc)') + P('M34 40 L41 26 L45 40Z', 'url(#gIc)') + P('M84 42 L88 28 L93 44Z', 'url(#gIc)')
 + helm(60, 30, 16) + P('M52 13 L60 -2 L68 13Z', 'url(#gC)') + Y(54, 29, '#8ad8ff', 5) + Y(66, 29, '#8ad8ff', 5)
 + P('M36 86 Q40 78 48 84 Q54 78 60 86 Q52 92 44 90Z', '#f4f9fc', 'opacity=".95"') + P('M66 50 Q74 44 84 50 Q78 56 70 55Z', '#f4f9fc', 'opacity=".95"') + P('M70 100 Q76 94 84 100Z', '#f4f9fc') + R(46, 56, 5, 9, .3)]
];
/* ---------- bossok: karcsú, részletes figurák az alapjáték bossainak arányaival ---------- */
const MIR = s => s + `<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
export const BVB = { kodkiralyno: ['-10 -14 220 314', 220 / 314], inkvizitor: ['-14 -14 228 314', 228 / 314], mordak: ['-50 -26 300 336', 300 / 336], leviatan: ['-40 -26 280 336', 280 / 336] };
export function kodkiralyno() {
  let s = S(100, 70, 290) + GL(100, 262, 80, '#d8f0ff', .4) + GL(100, 120, 70, '#8ad8ff', .16);
  // hosszú, hátul leomló haj
  s += P('M76 56 Q68 20 100 18 Q132 20 124 56 Q140 112 152 176 Q138 164 134 184 Q126 152 118 122 L100 98 L82 122 Q74 152 66 184 Q62 164 48 176 Q60 112 76 56Z', 'url(#gHw)') + B('M70 110 Q62 140 58 168 M130 110 Q138 140 142 168 M78 100 Q72 130 70 160 M122 100 Q128 130 130 160', 1, '#9aa4c0', .7);
  // bot a kristálylámpással
  s += L('M156 288 L154 40', 'url(#gM)', 3.4) + P('M138 44 Q154 4 170 44 Q160 30 154 30 Q148 30 138 44Z', 'url(#gM)') + GL(154, 44, 16, '#8ad8ff', .8) + P('M154 26 L162 42 L154 62 L146 42Z', 'url(#gIc)') + B('M154 30 L154 58 M148 42 L160 42', 1, '#fff', .8) + P('M150 66 L158 66 L156 74 L152 74Z', 'url(#gM)');
  // szoknya: lent ködbe foszlik
  s += P('M78 138 Q50 204 28 286 Q42 278 52 290 Q64 276 76 292 Q88 276 100 292 Q112 276 124 292 Q136 276 148 290 Q158 278 172 286 Q150 204 122 138Z', 'url(#gMi)');
  s += B('M84 150 Q62 216 48 280 M92 150 Q84 220 76 284 M108 150 Q116 220 124 284 M116 150 Q138 216 152 280', 1.2, '#4a5a8a', .55);
  s += [[46, 262], [70, 268], [100, 270], [130, 268], [154, 262]].map(([x, y]) => `<polygon points="${st(x, y, 6, 2, 4, .78)}" fill="#fff" opacity=".8"/>`).join('');
  s += P('M88 140 L112 140 L124 244 L100 262 L76 244Z', 'url(#gNv)') + B('M88 142 L78 242 L100 258 L122 242 L112 142', 1.6, '#dfe8f6') + P('M100 198 L107 212 L100 230 L93 212Z', 'url(#gIc)') + GL(100, 212, 7, '#8ad8ff', .7) + B('M100 150 L100 196', 1.2, '#dfe8f6', .8);
  // míder, nyakkivágás, öv
  s += P('M82 94 Q100 88 118 94 L116 142 L84 142Z', 'url(#gNv)') + P('M90 92 L110 92 L100 112Z', 'url(#gSk)') + B('M90 92 L100 112 L110 92', 1.4, '#dfe8f6') + B('M92 118 L108 124 M108 118 L92 124 M92 128 L108 134 M108 128 L92 134', 1.1, '#dfe8f6', .85);
  s += P('M82 136 L118 136 L118 146 L82 146Z', 'url(#gM)') + P('M100 134 L106 141 L100 149 L94 141Z', 'url(#gIc)');
  // jobb kéz (bal oldalt): felemelve, fölötte lidércláng
  s += L('M72 100 L54 132 L42 112', 'url(#gNv)', 9) + P('M50 138 L62 122 L66 140 L56 150Z', 'url(#gFr)') + `<circle cx="41" cy="108" r="4.6" fill="url(#gSk)" ${G}/>` + GL(38, 82, 14, '#6ad8ff', .7) + P('M38 62 Q46 76 44 88 Q42 98 37 98 Q30 96 30 86 Q30 76 38 62Z', 'url(#gIc)') + P('M38 76 Q42 84 40 90 Q38 94 36 92 Q34 86 38 76Z', '#fff');
  // bal kéz (jobb oldalt) a boton
  s += L('M128 100 L144 136 L152 160', 'url(#gNv)', 9) + P('M138 140 L152 132 L156 150 L144 154Z', 'url(#gFr)') + `<circle cx="154" cy="164" r="4.8" fill="url(#gSk)" ${G}/>`;
  // dérgallér
  s += P('M64 98 Q70 78 88 86 Q100 78 112 86 Q130 78 136 98 Q128 108 118 100 Q110 110 100 102 Q90 110 82 100 Q72 108 64 98Z', 'url(#gFr)') + B('M72 94 Q80 90 86 96 M114 96 Q120 90 128 94 M94 96 Q100 92 106 96', 1, '#9ab0d0', .8);
  // fej
  s += `<rect x="94" y="76" width="12" height="10" fill="url(#gSk)"/>` + face(100, 58, { e: 'calm', iris: '#4ac0ff', brow: '#aab4cc' });
  s += P('M84 54 Q82 30 100 30 Q118 30 116 54 L112 44 L107 55 L100 40 L93 55 L88 44Z', 'url(#gHw)') + P('M84 50 Q80 66 84 84 L88 70Z M116 50 Q120 66 116 84 L112 70Z', 'url(#gHw)');
  // jégkorona
  s += P('M80 40 L76 14 L87 30 L90 4 L96 28 L100 -6 L104 28 L110 4 L113 30 L124 14 L120 40 Q100 31 80 40Z', 'url(#gIc)') + B('M100 0 L100 30 M90 10 L92 30 M110 10 L108 30', 1, '#fff', .8) + `<circle cx="100" cy="36" r="3.4" fill="#fff" ${G}/>` + GL(100, 14, 10, '#bff', .5);
  // ködfoszlányok
  s += R(40, 278, 24, 9, .55) + R(100, 286, 30, 9, .5) + R(160, 278, 24, 9, .55) + R(70, 264, 16, 6, .3) + R(134, 266, 16, 6, .3);
  return s;
}
export function inkvizitor() {
  let s = S(100, 66, 290);
  // fáklyabot égő vaskosárral
  s += L('M150 288 L148 52', 'url(#gW)', 4) + GL(148, 30, 22, '#ff8a1a', .7) + P('M136 36 Q148 -14 160 36 Q154 26 152 34 Q148 18 144 34 Q142 26 136 36Z', 'url(#gF)') + P('M138 36 L158 36 L154 56 L142 56Z', 'url(#gIr)') + B('M143 38 L145 54 M148 38 L148 54 M153 38 L151 54', 1.4, '#ff8a1a');
  // palást
  s += P('M62 96 Q38 190 30 288 L170 288 Q162 190 138 96Z', 'url(#gD)') + B('M40 240 Q36 264 34 284 M160 240 Q164 264 166 284', 2, '#9a2a22', .9) + B('M32 282 L168 282', 2, '#e0a838', .7);
  // lábak
  s += L('M89 170 L86 276', 'url(#gIr)', 14) + L('M111 170 L114 276', 'url(#gIr)', 14) + P('M72 264 L96 264 L98 290 L66 290Z M104 264 L128 264 L134 290 L102 290Z', 'url(#gIr)') + B('M74 272 L94 272 M106 272 L126 272', 1.4, '#e0a838', .8);
  // hosszú, hasított köpeny-szoknya a láng-jellel
  s += P('M80 144 L120 144 L130 258 L114 268 L100 252 L86 268 L70 258Z', 'url(#gRo)') + B('M72 254 L86 263 L100 247 L114 263 L128 254', 1.8, '#e0a838') + P('M100 176 Q112 194 108 208 Q106 218 100 220 Q94 218 92 208 Q88 194 100 176Z', 'url(#gGd)') + P('M100 194 Q105 204 103 211 Q100 215 97 211 Q95 204 100 194Z', '#9a2a22');
  // mellvért
  s += P('M72 92 Q100 80 128 92 L124 144 L76 144Z', 'url(#gIr)') + B('M76 96 Q100 86 124 96', 1.6, '#e0a838') + B('M100 92 L100 140 M84 108 L116 108', 2.4, '#e0a838', .9) + B('M80 122 L120 122 M79 132 L121 132', 1.2, '#0a080c', .8);
  // láncok keresztben
  s += `<path d="M74 98 L126 138" stroke="${O}" stroke-width="5" fill="none"/><path d="M74 98 L126 138" stroke="#b4bcc8" stroke-width="2.6" stroke-dasharray="4.5 2.6" fill="none"/><path d="M126 98 L74 138" stroke="${O}" stroke-width="5" fill="none"/><path d="M126 98 L74 138" stroke="#b4bcc8" stroke-width="2.6" stroke-dasharray="4.5 2.6" fill="none"/>`;
  // öv, ítéletkönyv, kulcsok
  s += P('M76 140 L124 140 L124 150 L76 150Z', '#4a3420') + `<rect x="95" y="139" width="10" height="12" fill="url(#gGd)" ${G}/>` + P('M112 150 L130 152 L128 178 L110 176Z', '#5a2a18') + B('M114 156 L127 157 M114 170 L126 171', 1.2, '#e0a838') + `<rect x="117" y="160" width="6" height="6" fill="url(#gGd)" ${G}/>` + B('M84 150 L82 166 M88 150 L88 170', 1.4, '#b4bcc8');
  // karok
  s += L('M68 106 L52 138 L56 166', 'url(#gIr)', 12) + L('M132 106 L146 138 L150 162', 'url(#gIr)', 12) + `<circle cx="150" cy="166" r="7.4" fill="url(#gIr)" ${G}/>` + `<circle cx="56" cy="170" r="7.4" fill="url(#gIr)" ${G}/>`;
  // láncos buzogány
  s += L('M58 176 L40 116', 'url(#gW)', 4.4) + `<path d="M40 116 Q14 130 18 176" stroke="${O}" stroke-width="5" fill="none"/><path d="M40 116 Q14 130 18 176" stroke="#b4bcc8" stroke-width="2.6" stroke-dasharray="4.5 2.6" fill="none"/>` + GL(18, 192, 16, '#ff5a1a', .35) + `<polygon points="${st(18, 192, 17, 9, 9, .2)}" fill="url(#gIr)" ${G}/>` + `<circle cx="18" cy="192" r="5" fill="#ff8a1a" opacity=".85"/>`;
  // tüskés vállvértek gyertyákkal
  s += MIR(P('M50 96 Q64 70 92 84 L90 110 L54 118Z', 'url(#gIr)') + B('M54 110 L90 102', 1.6, '#e0a838') + P('M52 92 L44 70 L62 84Z', 'url(#gIr)') + P('M64 82 L62 62 L76 78Z', 'url(#gIr)') + `<rect x="66" y="70" width="5" height="12" fill="#f4ead6" ${G}/>` + GL(68.5, 64, 6, '#ff8a1a', .7) + P('M68.5 56 Q72 64 68.5 70 Q65 64 68.5 56Z', 'url(#gF)'));
  // vörös kámzsa a vállon
  s += P('M76 84 Q100 98 124 84 L130 100 Q100 116 70 100Z', 'url(#gRo)') + B('M72 98 Q100 112 128 98', 1.4, '#e0a838');
  // sisak: zárt vassisak, fölötte magas, hegyes csuklya
  s += P('M82 48 L100 -14 L118 48 Q100 38 82 48Z', 'url(#gRo)') + B('M100 -8 L100 38', 1, '#1c0404', .7) + B('M86 40 Q100 32 114 40', 2.4, '#e0a838');
  s += P('M84 68 Q80 42 100 36 Q120 42 116 68 L112 88 L88 88Z', 'url(#gIr)') + `<rect x="84" y="56" width="32" height="7" fill="#07050a" ${G}/>` + Y(92, 59.5, '#ff6a1a', 9, 0) + Y(108, 59.5, '#ff6a1a', 9, 0) + B('M100 38 L100 86', 2.6, '#e0a838') + B('M90 70 L90 82 M95 72 L95 84 M105 72 L105 84 M110 70 L110 82', 1.6, '#07050a') + B('M86 46 Q100 40 114 46', 1, '#fff', .35);
  return s;
}
export function mordak() {
  let s = `<ellipse cx="100" cy="292" rx="96" ry="10" fill="#000" opacity=".3"/>` + GL(100, 150, 90, '#8ad8ff', .12);
  // szárnyak
  s += MIR(P('M72 116 L4 20 L-44 52 Q-24 72 -40 128 Q-14 126 -6 176 Q26 148 68 168Z', 'url(#gWm)') + B('M4 20 Q-10 70 -40 128 M4 20 Q6 96 -6 176 M4 20 Q40 90 68 168', 4.6, O) + B('M4 20 Q-10 70 -40 128 M4 20 Q6 96 -6 176 M4 20 Q40 90 68 168 M72 116 L4 20', 2.4, '#e6eef4') + L('M72 116 L4 20', 'url(#gDr)', 6) + P('M4 22 L-6 2 L12 12Z', 'url(#gIc)') + B('M-24 100 Q-12 108 -8 130 M20 110 Q30 124 30 146', 1, '#1a2240', .6));
  // farok
  s += L('M118 240 Q200 276 222 234 Q232 206 210 192', 'url(#gDr)', 15) + B('M140 250 Q196 266 214 234', 1.2, '#7a8c9c', .8) + P('M206 196 L196 170 L218 184Z', 'url(#gIc)') + P('M216 204 L236 190 L226 214Z', 'url(#gIc)') + P('M190 258 L196 240 L204 258Z', 'url(#gIc)') + P('M166 256 L170 240 L178 257Z', 'url(#gIc)');
  // hátsó lábak
  s += MIR(P('M60 210 Q34 216 40 256 L46 286 L86 286 L88 250 Q86 220 60 210Z', 'url(#gDr)') + B('M50 232 Q60 226 72 232 M48 250 Q60 244 76 250', 1.2, '#7a8c9c', .8) + P('M38 290 L44 272 L52 290Z', 'url(#gIc)') + P('M54 292 L62 272 L70 292Z', 'url(#gIc)') + P('M72 290 L80 274 L88 290Z', 'url(#gIc)'));
  // törzs + haspáncél
  s += P('M62 122 Q50 184 68 238 Q100 260 132 238 Q150 184 138 122 Q100 100 62 122Z', 'url(#gDr)') + P('M80 132 Q100 122 120 132 Q130 190 118 238 Q100 248 82 238 Q70 190 80 132Z', 'url(#gBn)');
  s += B('M79 146 Q100 138 121 146 M77 162 Q100 154 123 162 M76 178 Q100 170 124 178 M77 194 Q100 186 123 194 M79 210 Q100 202 121 210 M82 226 Q100 218 118 226', 1.4, '#8a7858', .85) + B('M64 150 Q70 156 66 166 M62 176 Q70 182 66 194 M136 150 Q130 156 134 166 M138 176 Q130 182 134 194', 1.2, '#7a8c9c', .8);
  // mellső karok, karmok
  s += MIR(L('M68 130 L40 166 L54 198', 'url(#gDr)', 12) + P('M46 198 L44 214 L52 204Z', 'url(#gIc)') + P('M53 201 L54 218 L60 205Z', 'url(#gIc)') + P('M60 199 L64 214 L67 201Z', 'url(#gIc)'));
  // sókristály-telepek a vállon
  s += MIR(P('M58 122 L50 92 L68 112Z', 'url(#gIc)') + P('M66 116 L64 86 L78 108Z', 'url(#gIc)') + P('M50 128 L36 108 L56 118Z', 'url(#gIc)') + B('M52 96 L62 114 M65 90 L72 108', .9, '#fff', .8));
  // nyak
  s += P('M82 124 Q76 86 86 62 L114 62 Q124 86 118 124 Q100 134 82 124Z', 'url(#gDr)') + P('M90 122 Q88 92 92 70 L108 70 Q112 92 110 122 Q100 128 90 122Z', 'url(#gBn)') + B('M90 84 L110 84 M89 98 L111 98 M90 112 L110 112', 1.2, '#8a7858', .8);
  // szarvak
  s += MIR(P('M80 34 Q52 18 42 -18 Q66 -4 92 22Z', 'url(#gIr)') + B('M56 6 Q62 6 66 0 M64 16 Q70 14 74 8 M72 24 Q78 22 82 16', 1.2, '#8a8490', .8) + P('M72 50 L50 44 L70 60Z', 'url(#gDr)') + P('M74 64 L56 66 L74 74Z', 'url(#gDr)'));
  // fej
  s += P('M72 56 Q68 22 100 12 Q132 22 128 56 L118 84 Q100 98 82 84Z', 'url(#gDr)') + P('M94 18 L100 -12 L106 18Z', 'url(#gIc)') + P('M86 24 L88 4 L96 20Z', 'url(#gIc)') + P('M114 24 L112 4 L104 20Z', 'url(#gIc)');
  s += MIR(P('M72 44 L96 50 L93 58 L74 54Z', '#b4c2ce') + `<path d="M77 50 L93 54 L91 60 L79 57Z" fill="#06121c"/>` + Y(85, 55.5, '#3ad8ff', 11, -1.6) + B('M76 66 Q84 70 90 66', 1, '#7a8c9c', .8));
  s += P('M86 60 Q100 52 114 60 L111 84 Q100 92 89 84Z', '#e8f0f6') + `<ellipse cx="94" cy="76" rx="2" ry="3" fill="${O}"/><ellipse cx="106" cy="76" rx="2" ry="3" fill="${O}"/>` + B('M100 56 L100 72', 1, '#9aa8b8', .8);
  s += P('M86 82 Q100 92 114 82 L111 100 Q100 108 89 100Z', '#3a1420') + `<path d="M88 84 L91 95 L94 86Z M95 87 L98 97 L100 88Z M100 88 L102 97 L105 87Z M106 86 L109 95 L112 84Z" fill="#fff" stroke="${O}" stroke-width="1"/>` + GL(100, 102, 12, '#bff', .7) + R(88, 34, 6, 10, .3);
  return s;
}
export function leviatan() {
  const bz = (t, p) => { const u = 1 - t; return u * u * u * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t * t * t * p[3]; };
  const PX = [150, 44, 236, 112], PY = [292, 236, 176, 92], N = 15, seg = [];
  for (let i = 0; i < N; i++) { const t = i / (N - 1), x = bz(t, PX), y = bz(t, PY), x2 = bz(Math.min(1, t + .01), PX), y2 = bz(Math.min(1, t + .01), PY), x0 = bz(Math.max(0, t - .01), PX), y0 = bz(Math.max(0, t - .01), PY); seg.push({ x, y, a: Math.atan2(y2 - y0, x2 - x0), s: 12.5 - t * 4.5, t }); }
  let s = `<ellipse cx="100" cy="296" rx="110" ry="10" fill="#000" opacity=".3"/>` + GL(100, 80, 70, '#3affd8', .18) + GL(110, 270, 90, '#2a8a80', .3);
  // tépett hátúszó a tüskék között (a gerinc „felső” oldala)
  const up = q => [q.x - Math.sin(q.a) * q.s * 2.7, q.y + Math.cos(q.a) * q.s * 2.7], top = q => [q.x - Math.sin(q.a) * q.s * .6, q.y + Math.cos(q.a) * q.s * .6];
  for (let i = 1; i < N - 1; i++) { const a = seg[i], b = seg[i + 1], [ax, ay] = up(a), [bx, by] = up(b), [cx, cy] = top(b), [dx, dy] = top(a), mx = (ax + bx) / 2 + Math.sin(a.a) * 6, my = (ay + by) / 2 - Math.cos(a.a) * 6;
    s += `<path d="M${dx.toFixed(1)} ${dy.toFixed(1)} L${ax.toFixed(1)} ${ay.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)} L${cx.toFixed(1)} ${cy.toFixed(1)}Z" fill="#2a8a80" opacity=".55" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>`; }
  // bordák (a test középső szakaszán), csigolyák, háttüskék
  let ribs = '', vert = '';
  for (const q of seg) { const d = (q.a * 180 / Math.PI).toFixed(1), z = q.s;
    if (q.t > .16 && q.t < .74) { const k = Math.sin((q.t - .16) / .58 * Math.PI), rl = 16 + k * 22; ribs += `<g transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${d}) scale(1 -1)">` + B(`M-3 ${z * .5} Q-${rl * .5} ${rl * .7} ${-rl * .1} ${rl}`, 5.6, O) + B(`M-3 ${z * .5} Q-${rl * .5} ${rl * .7} ${-rl * .1} ${rl}`, 3, '#b8a888') + B(`M3 ${z * .5} Q${rl * .55} ${rl * .75} ${rl * .1} ${rl * 1.08}`, 6, O) + B(`M3 ${z * .5} Q${rl * .55} ${rl * .75} ${rl * .1} ${rl * 1.08}`, 3.4, '#f4ecd6') + '</g>'; }
    vert += `<g transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${d}) scale(1 -1)">` + P(`M-2.4 ${-z * .5} L0 ${-z * 2.7} L2.4 ${-z * .5}Z`, 'url(#gBn)') + P(`M${-z * .78} ${-z * .62} Q0 ${-z * .9} ${z * .78} ${-z * .62} L${z * .62} ${z * .62} Q0 ${z * .86} ${-z * .62} ${z * .62}Z`, 'url(#gBn)') + B(`M${-z * .3} ${-z * .2} L${z * .3} ${-z * .2}`, 1, '#8a7858', .8) + '</g>'; }
  s += ribs + vert;
  // hínár a bordákon
  // koponya (profilból, balra néz) – a nyak végéhez illesztve
  const sk = P('M100 34 Q104 8 78 2 Q46 -2 14 18 L2 28 L6 38 L40 40 Q60 42 68 52 L92 52 Q100 46 100 34Z', 'url(#gBn)')
    + P('M84 8 Q110 -16 142 -12 Q120 -2 104 22Z', 'url(#gBn)') + P('M96 26 Q122 16 146 26 Q124 28 104 40Z', 'url(#gBn)') + B('M100 4 Q112 -4 126 -6 M108 28 Q120 24 132 26', 1, '#8a7858', .8)
    + P('M70 6 L66 -10 L78 4Z', 'url(#gBn)') + P('M56 6 L50 -8 L64 4Z', 'url(#gBn)')
    + `<ellipse cx="70" cy="26" rx="10" ry="8.5" fill="#06100e" ${G}/>` + GL(70, 26, 9, '#3affd8', .95) + `<ellipse cx="69" cy="26" rx="3.6" ry="5" fill="#dffff8"/><ellipse cx="68.4" cy="26" rx="1.2" ry="4" fill="#06100e"/>`
    + `<ellipse cx="16" cy="27" rx="3.4" ry="2.2" fill="#06100e"/>` + B('M40 14 Q52 18 58 30 M26 22 L34 30', 1, '#8a7858', .8) + P('M46 28 L60 34 L48 37Z', '#06100e')
    + `<path d="M7 38 L10 56 L15 39Z M16 39 L20 52 L24 40Z M26 40 L29 55 L33 40Z M35 40 L38 51 L42 41Z M45 42 L48 54 L52 44Z M56 46 L58 56 L62 49Z" fill="#fff" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>`
    + `<g transform="rotate(14 92 52)">` + P('M94 50 L92 64 Q62 72 30 68 L6 62 L10 54 Q42 60 68 54Z', 'url(#gBn)') + `<path d="M12 56 L15 42 L19 57Z M22 58 L26 46 L30 59Z M33 59 L36 48 L40 60Z M44 59 L47 49 L51 59Z M56 58 L58 50 L62 57Z" fill="#fff" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>` + B('M30 64 Q56 68 84 62', 1, '#8a7858', .7) + '</g>'
    + B('M74 60 Q70 76 76 90 M60 64 Q56 76 60 86', 2.2, '#2e6a3e');
  s += `<g transform="translate(16 44) rotate(-10 92 46)">${sk}</g>`;
  // víz: a test második hurka és a hullámok
  const hump = []; for (let i = 0; i < 7; i++) { const t = i / 6, a = Math.PI * (1 - t), x = 20 + Math.cos(a) * -34 + 0, y = 290 - Math.sin(a) * 40; hump.push({ x: 22 - Math.cos(a) * 34, y, a: -Math.PI / 2 + (1 - t) * Math.PI - Math.PI / 2, s: 8 }); }
  s += hump.map((q, i) => { const d = (i / 6 * 180 - 90).toFixed(1); return `<g transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${d})">` + P('M-2 -4 L0 -19 L2 -4Z', 'url(#gBn)') + P('M-6.4 -5 Q0 -7 6.4 -5 L5 5 Q0 7 -5 5Z', 'url(#gBn)') + '</g>'; }).join('');
  s += P('M-40 310 L-40 276 Q-24 262 -8 276 Q8 290 24 276 Q40 262 56 276 Q72 290 88 276 Q104 262 120 276 Q136 290 152 276 Q168 262 184 276 Q200 290 216 276 Q230 266 240 276 L240 310Z', '#1c4a4a') + B('M-30 284 Q-24 278 -16 284 M30 284 Q40 276 50 284 M96 284 Q104 278 112 284 M160 284 Q168 278 178 284 M206 286 Q214 280 222 286', 1.6, '#7ee8d8', .7);
  s += R(150, 276, 18, 5, .45) + R(22, 278, 16, 4, .4) + GL(150, 272, 10, '#dffff8', .5);
  return s;
}
