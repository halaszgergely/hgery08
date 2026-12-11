/* Aszálytúlélő – A Kiszáradt Korona (DLC béta): az új területek ellenségei és bossai (ugyanazzal a rajzkészlettel, mint a rajz.js). */
import { _O as O, _gr as gr, _S as S, _Y as Y, _L as L, _B as B, _P as P, _R as R, _GL as GL, _st as st, _hood as hood, _robe as robe, _helm as helm } from './rajz.js?v=202612111605';
export const DEFS2 = `${gr('gMi', '#e8f4ff', '#9ab8d8', '#4a5a8a')}${gr('gSa', '#ffffff', '#d8e4ec', '#8a9aa8')}${gr('gSw', '#7a9a6a', '#3e5a3a', '#1c2a1c')}${gr('gBo', '#f0e8d0', '#b8a888', '#6a5a48')}${gr('gIr', '#6a6470', '#34303a', '#141218')}${gr('gPu', '#b08ae0', '#5a3a9a', '#24143e')}${gr('gIc', '#e8fbff', '#8ad8f0', '#2a7aa8')}`;
/* [id, név, terület, szerep, leírás, élet, sebesség, rajz] */
export const EN2 = [
['lidercfeny', 'Lidércfény', 'lap', 'Csaló', 'A láp fölött táncoló kék láng. Közel csal, aztán szétrobban, és égő foltot hagy maga után.', 1, 4,
 S(60, 16, 108) + GL(60, 58, 34, '#6ad8ff', .5) + P('M60 20 Q78 40 76 62 Q74 84 60 88 Q46 84 44 62 Q42 40 60 20Z', 'url(#gIc)') + P('M60 38 Q70 52 68 66 Q66 78 60 80 Q54 78 52 66 Q50 52 60 38Z', '#f4feff') + Y(55, 62, '#1a6aa8', 5, -1) + Y(65, 62, '#1a6aa8', 5, 1) + B('M56 72 Q60 75 64 72', 1.4, '#1a6aa8') + GL(40, 40, 5, '#bff', .7) + GL(82, 78, 4, '#bff', .7)],
['vizihulla', 'Lápi vízihulla', 'lap', 'Horda', 'A szentély elsüllyedt zarándokai. Nád és hínár lóg róluk, lassan, de megállíthatatlanul gázolnak feléd.', 2, 2,
 S(60, 28) + L('M50 82 L44 104', 'url(#gSw)', 6) + L('M66 82 L72 104', 'url(#gSw)', 6) + P('M38 46 Q58 36 78 46 L82 86 L70 80 L60 90 L50 80 L36 88Z', 'url(#gSw)') + B('M44 56 Q52 70 46 84 M70 54 Q64 70 72 82', 1.6, '#9ad06a', .8) + L('M74 52 L92 60 L96 76', '#8ab0a0', 5) + L('M40 52 L26 62 L22 78', '#8ab0a0', 5) + hood(58, 32, 13, 'url(#gSw)', '#9aff9a') + B('M50 20 L44 4 M58 17 L60 0 M66 20 L74 6', 1.8, '#6a9a4a') + P('M42 2 L46 8 L42 12Z', '#5a3a1e')],
['bekasaman', 'Békasámán', 'lap', 'Lövész', 'Csuklyás varangy-varázsló. Távolról mérgező iszapgömböket köp, és hátrál, ha a közelébe érsz.', 2, 2,
 S(60, 30) + L('M92 104 L86 20', 'url(#gW)', 3) + GL(86, 18, 8, '#9aff6a', .8) + P('M80 18 L86 8 L92 18 L86 26Z', '#c8ff8a') + P('M30 100 Q24 70 44 60 L76 60 Q96 70 90 100 Q60 110 30 100Z', 'url(#gPu)') + P('M40 62 Q38 40 60 36 Q82 40 80 62 Q60 72 40 62Z', 'url(#gSw)') + P('M34 60 Q36 28 60 22 Q84 28 86 60 Q76 44 60 42 Q44 44 34 60Z', 'url(#gPu)') + `<circle cx="50" cy="50" r="6" fill="#ffe86a" stroke="${O}" stroke-width="1.6"/><circle cx="70" cy="50" r="6" fill="#ffe86a" stroke="${O}" stroke-width="1.6"/>` + B('M47 50 L53 50 M67 50 L73 50', 2.2) + B('M48 62 Q60 68 72 62', 1.8) + L('M78 74 L88 66', 'url(#gSw)', 5) + B('M46 84 L74 84 M50 92 L70 92', 1.2, '#e8c860', .7)],
['mocsartroll', 'Mocsártroll', 'lap', 'Tank', 'Mohával benőtt óriás a láp mélyéről. Lassú, rengeteget kibír, és minden lépése megremegteti a talajt.', 5, 1,
 S(60, 40) + L('M44 86 L40 106', 'url(#gSw)', 11) + L('M76 86 L80 106', 'url(#gSw)', 11) + P('M22 50 Q30 22 60 20 Q90 22 98 50 Q102 84 80 92 L40 92 Q18 84 22 50Z', 'url(#gSw)') + P('M30 44 Q44 22 62 22 Q52 34 50 50 Q40 40 30 44Z', '#8ab85a') + L('M24 52 L10 74 L14 96', 'url(#gSw)', 10) + L('M96 52 L110 74 L106 96', 'url(#gSw)', 10) + P('M6 92 L22 92 L20 104 L8 104Z', 'url(#gT)') + P('M44 34 Q60 26 76 34 L74 54 Q60 60 46 54Z', '#2e4428') + Y(52, 42, '#ffd23f', 6, -1.4) + Y(68, 42, '#ffd23f', 6, 1.4) + P('M50 52 L53 60 L56 52Z', '#f4ead6') + P('M64 52 L67 60 L70 52Z', '#f4ead6') + B('M36 66 Q60 76 84 66', 1.4, '#1c2a1c', .7) + B('M70 24 L78 10 M80 28 L92 18', 2, '#6a9a4a')],
['sobanyasz', 'Sóbányász lidérc', 'so', 'Horda', 'A beomlott tárnákban rekedt törpebányászok. A sisaklámpájuk még mindig ég, a csákányuk még mindig sújt.', 2, 2,
 S(60, 26) + L('M88 100 L74 30', 'url(#gW)', 3) + P('M58 28 Q76 18 94 30 Q76 26 62 36Z', 'url(#gM)') + L('M50 84 L46 104', 'url(#gIr)', 7) + L('M66 84 L70 104', 'url(#gIr)', 7) + P('M36 54 Q58 44 80 54 L82 88 L36 88Z', 'url(#gU)') + B('M40 70 L78 70', 3, '#3a2a18') + `<rect x="54" y="66" width="10" height="8" fill="#d8a030" stroke="${O}" stroke-width="1.4"/>` + L('M78 58 L84 46', 'url(#gSa)', 5) + L('M38 58 L28 74', 'url(#gSa)', 5) + P('M42 48 Q40 60 58 66 Q76 60 74 48 Q58 54 42 48Z', 'url(#gSa)') + helm(58, 36, 15) + GL(58, 22, 7, '#ffe86a', .9) + `<circle cx="58" cy="22" r="3.4" fill="#fff6c0" stroke="${O}" stroke-width="1.2"/>` + Y(52, 36, '#8ad8ff', 4) + Y(64, 36, '#8ad8ff', 4)],
['kristalypok', 'Kristálypók', 'so', 'Falka', 'Sókristályból nőtt pók. Hármasával támad, oldalról kerül, és nagyon gyors.', 1, 4,
 S(60, 30, 100) + B('M44 62 L20 44 L10 66 M46 70 L18 72 L8 92 M76 62 L100 44 L110 66 M74 70 L102 72 L112 92 M50 76 L34 96 M70 76 L86 96', 3.2, O) + B('M44 62 L20 44 L10 66 M46 70 L18 72 L8 92 M76 62 L100 44 L110 66 M74 70 L102 72 L112 92 M50 76 L34 96 M70 76 L86 96', 1.6, '#d8f0ff') + P('M60 86 L42 70 L48 46 L60 38 L72 46 L78 70Z', 'url(#gIc)') + P('M60 38 L52 22 L60 28 L68 22Z', 'url(#gSa)') + B('M60 38 L60 86 M48 46 L72 70 M72 46 L48 70', 1, '#fff', .6) + Y(54, 56, '#ff4a8a', 4, -1) + Y(66, 56, '#ff4a8a', 4, 1) + R(54, 50, 4, 6, .4)],
['sodenever', 'Sódenevér', 'so', 'Raj', 'A tárnák mennyezetéről leszakadó, sóval belepett denevérek. Egyenként gyengék, de sosem jönnek egyedül.', 1, 5,
 S(60, 18, 108) + P('M60 56 Q40 30 8 40 Q22 50 20 66 Q34 58 40 72 Q50 62 60 70 Q70 62 80 72 Q86 58 100 66 Q98 50 112 40 Q80 30 60 56Z', 'url(#gSa)') + B('M60 56 L24 46 M60 56 L40 66 M60 56 L96 46 M60 56 L80 66', 1, '#6a7a88', .8) + P('M50 52 Q50 40 60 38 Q70 40 70 52 Q66 66 60 68 Q54 66 50 52Z', 'url(#gIr)') + P('M52 42 L48 28 L57 38Z', 'url(#gIr)') + P('M68 42 L72 28 L63 38Z', 'url(#gIr)') + Y(56, 50, '#ff5a3a', 3.4) + Y(64, 50, '#ff5a3a', 3.4) + P('M57 58 L58.5 63 L60 58Z', '#fff') + P('M60 58 L61.5 63 L63 58Z', '#fff')],
['sobalvany', 'Sóvá dermedt őr', 'so', 'Rohamozó', 'A törpekirály testőre, akit a só szoborrá dermesztett. Mozdulatlannak tűnik, aztán váratlanul rád ront.', 4, 2,
 S(60, 32) + L('M48 84 L46 106', 'url(#gSa)', 9) + L('M72 84 L74 106', 'url(#gSa)', 9) + P('M30 46 Q60 34 90 46 L86 90 L34 90Z', 'url(#gSa)') + B('M44 50 L50 88 M76 50 L70 88 M36 66 L84 66', 1.2, '#7a8a98', .8) + L('M88 50 L102 70 L98 100', 'url(#gSa)', 7) + P('M92 100 L104 100 L100 20 L96 20Z', 'url(#gM)') + P('M90 22 L98 4 L106 22Z', 'url(#gSa)') + P('M8 56 L34 50 L36 84 L20 96 L6 84Z', 'url(#gSa)') + B('M12 62 L30 58 L31 80 L20 88 L11 80Z', 1.4, '#7a8a98') + helm(60, 30, 16) + P('M52 12 L60 0 L68 12Z', 'url(#gIc)') + Y(54, 29, '#8ad8ff', 5) + Y(66, 29, '#8ad8ff', 5) + R(46, 56, 6, 10, .35)]
];
/* bossok: 200×300-as vászon */
export function kodkiralyno() {
  return `<ellipse cx="100" cy="286" rx="70" ry="9" fill="#000" opacity=".3"/>` + GL(100, 150, 90, '#9ad8ff', .25)
    + P('M40 290 Q30 200 70 130 L130 130 Q170 200 160 290 Q140 276 124 290 Q110 276 100 292 Q90 276 76 290 Q60 276 40 290Z', 'url(#gMi)')
    + B('M70 180 Q100 200 130 180 M60 220 Q100 244 140 220 M52 258 Q100 280 148 258', 1.6, '#fff', .55)
    + P('M66 132 Q100 112 134 132 L128 176 Q100 190 72 176Z', 'url(#gPu)') + B('M100 134 L100 184', 1.4, '#e8c860') + P('M94 150 L100 142 L106 150 L100 160Z', 'url(#gIc)')
    + L('M132 138 L160 170 L156 206', 'url(#gMi)', 9) + L('M68 138 L40 170 L46 204', 'url(#gMi)', 9)
    + L('M160 290 L152 60', 'url(#gM)', 4) + GL(152, 52, 16, '#8ad8ff', .8) + P('M140 52 L152 30 L164 52 L152 70Z', 'url(#gIc)')
    + P('M60 130 Q40 60 100 36 Q160 60 140 130 Q130 96 100 90 Q70 96 60 130Z', 'url(#gMi)')
    + P('M78 118 Q74 84 100 78 Q126 84 122 118 Q112 132 100 132 Q88 132 78 118Z', '#f4ead6')
    + P('M72 108 Q70 70 100 62 Q130 70 128 108 Q118 86 100 84 Q82 86 72 108Z', '#dfeaf6')
    + Y(90, 104, '#3ab8ff', 9, -1.6) + Y(110, 104, '#3ab8ff', 9, 1.6) + B('M94 120 Q100 123 106 120', 1.6, '#7a4a5a')
    + P('M70 64 L76 34 L86 54 L100 22 L114 54 L124 34 L130 64 Q100 52 70 64Z', 'url(#gL)') + `<circle cx="100" cy="46" r="5" fill="#8ad8ff" stroke="${O}" stroke-width="1.6"/>`
    + GL(40, 240, 14, '#fff', .5) + GL(166, 220, 12, '#fff', .5);
}
export function mordak() {
  return `<ellipse cx="100" cy="286" rx="84" ry="10" fill="#000" opacity=".3"/>`
    + P('M30 120 Q-6 60 30 14 Q40 60 70 86 L80 130Z', 'url(#gSa)') + P('M170 120 Q206 60 170 14 Q160 60 130 86 L120 130Z', 'url(#gSa)')
    + B('M30 14 L60 110 M22 50 L70 100 M170 14 L140 110 M178 50 L130 100', 1.4, '#7a8a98', .8)
    + P('M150 250 Q196 250 190 200 Q186 230 160 226Z', 'url(#gSa)') + P('M186 204 L198 186 L194 208Z', 'url(#gIc)')
    + L('M70 230 L58 282', 'url(#gSa)', 16) + L('M130 230 L142 282', 'url(#gSa)', 16) + P('M40 284 L52 270 L62 284 L72 272 L78 288 L42 290Z', 'url(#gIc)') + P('M122 288 L128 272 L138 284 L148 270 L160 284 L158 290Z', 'url(#gIc)')
    + P('M48 150 Q46 104 100 98 Q154 104 152 150 Q160 230 100 252 Q40 230 48 150Z', 'url(#gSa)')
    + P('M72 150 Q100 136 128 150 Q134 210 100 232 Q66 210 72 150Z', 'url(#gBo)') + B('M76 168 L124 168 M74 186 L126 186 M78 204 L122 204', 1.4, '#8a7a5a', .8)
    + P('M60 112 L48 82 L72 100Z', 'url(#gIc)') + P('M140 112 L152 82 L128 100Z', 'url(#gIc)') + P('M92 100 L100 70 L108 100Z', 'url(#gIc)')
    + P('M64 104 Q58 60 100 46 Q142 60 136 104 Q126 128 100 132 Q74 128 64 104Z', 'url(#gSa)')
    + P('M70 54 L52 16 L84 46Z', 'url(#gIr)') + P('M130 54 L148 16 L116 46Z', 'url(#gIr)')
    + P('M78 102 Q100 96 122 102 L116 126 Q100 134 84 126Z', '#d8e4ec') + P('M86 124 L89 134 L92 125Z', '#fff') + P('M108 125 L111 134 L114 124Z', '#fff') + `<circle cx="93" cy="108" r="2" fill="${O}"/><circle cx="107" cy="108" r="2" fill="${O}"/>`
    + Y(82, 82, '#3ad8ff', 12, -3) + Y(118, 82, '#3ad8ff', 12, 3) + GL(100, 128, 10, '#bff', .6) + R(80, 160, 8, 16, .3);
}
export function leviatan() {
  return `<ellipse cx="100" cy="286" rx="80" ry="10" fill="#000" opacity=".3"/>` + GL(100, 250, 60, '#4ab0a0', .3)
    + P('M20 290 Q10 250 40 246 Q60 250 70 270 Q100 250 130 270 Q140 250 160 246 Q190 250 180 290Z', '#2e5a56')
    + B('M100 270 Q150 230 120 180 Q80 140 110 96', 26, O) + B('M100 270 Q150 230 120 180 Q80 140 110 96', 21, '#d8cfb8')
    + B('M118 250 L140 262 M130 226 L154 228 M126 198 L148 186 M108 172 L124 156 M96 150 L78 136 M98 124 L78 120', 5, O) + B('M118 250 L140 262 M130 226 L154 228 M126 198 L148 186 M108 172 L124 156 M96 150 L78 136 M98 124 L78 120', 2.6, '#f0e8d0')
    + B('M104 246 L84 256 M116 222 L96 216 M110 192 L92 200 M94 166 L80 178', 5, O) + B('M104 246 L84 256 M116 222 L96 216 M110 192 L92 200 M94 166 L80 178', 2.6, '#f0e8d0')
    + P('M70 96 Q60 40 104 22 Q150 34 150 84 Q146 112 112 116 L76 112Z', 'url(#gBo)')
    + P('M104 22 L96 -2 L116 20Z', 'url(#gBo)') + P('M132 34 L150 12 L144 44Z', 'url(#gBo)') + P('M76 46 L56 30 L72 62Z', 'url(#gBo)')
    + P('M84 60 Q96 50 106 62 Q98 74 86 70Z', '#07050a') + P('M118 60 Q130 52 140 64 Q132 76 120 72Z', '#07050a') + GL(95, 63, 6, '#4affd8', .9) + GL(129, 65, 6, '#4affd8', .9) + `<circle cx="95" cy="63" r="2.6" fill="#dffff8"/><circle cx="129" cy="65" r="2.6" fill="#dffff8"/>`
    + P('M74 100 L150 92 L146 108 L112 118 L78 114Z', '#b8a888') + P('M82 104 L86 120 L92 104Z', '#fff') + P('M98 104 L102 124 L108 104Z', '#fff') + P('M114 102 L118 120 L124 102Z', '#fff') + P('M130 100 L134 114 L140 98Z', '#fff')
    + P('M70 112 Q100 140 150 104 Q140 150 104 150 Q78 146 70 112Z', 'url(#gBo)') + P('M86 128 L90 116 L94 130Z', '#fff') + P('M106 134 L110 120 L114 134Z', '#fff') + P('M124 126 L128 114 L132 124Z', '#fff')
    + B('M110 30 Q116 50 112 58', 1.4, '#6a5a48', .7);
}
export function inkvizitor() {
  return `<ellipse cx="100" cy="286" rx="62" ry="9" fill="#000" opacity=".3"/>`
    + P('M52 120 Q30 200 44 284 L156 284 Q170 200 148 120Z', 'url(#gC)') + B('M60 150 Q52 220 62 276 M140 150 Q148 220 138 276', 1.6, '#2a0606', .7)
    + L('M84 220 L80 284', 'url(#gIr)', 14) + L('M116 220 L120 284', 'url(#gIr)', 14) + P('M68 280 L92 280 L92 290 L64 290Z', 'url(#gIr)') + P('M108 280 L132 280 L136 290 L108 290Z', 'url(#gIr)')
    + P('M62 118 Q100 100 138 118 L132 226 Q100 240 68 226Z', 'url(#gIr)') + P('M92 122 L108 122 L108 150 L124 150 L124 166 L108 166 L108 214 L92 214 L92 166 L76 166 L76 150 L92 150Z', 'url(#gL)')
    + P('M44 108 Q64 92 84 110 L78 136 Q60 142 44 130Z', 'url(#gM)') + P('M156 108 Q136 92 116 110 L122 136 Q140 142 156 130Z', 'url(#gM)') + P('M50 108 L44 90 L60 102Z', 'url(#gM)') + P('M150 108 L156 90 L140 102Z', 'url(#gM)')
    + L('M148 132 L168 176 L160 206', 'url(#gIr)', 10) + L('M52 132 L30 172 L36 204', 'url(#gIr)', 10)
    + L('M160 206 L172 60', 'url(#gW)', 5) + B('M172 60 Q190 80 184 110 Q180 130 188 148', 3.4, O) + B('M172 60 Q190 80 184 110 Q180 130 188 148', 1.6, '#9aa3ae') + `<polygon points="${st(188, 160, 16, 8, 8)}" fill="url(#gM)" stroke="${O}" stroke-width="2"/>`
    + P('M14 190 L58 190 L58 236 Q36 262 14 236Z', 'url(#gC)') + P('M32 198 L40 198 L40 210 L50 210 L50 218 L40 218 L40 240 L32 240 L32 218 L22 218 L22 210 L32 210Z', 'url(#gL)')
    + P('M70 104 Q66 50 100 40 Q134 50 130 104 Q120 112 100 114 Q80 112 70 104Z', 'url(#gIr)') + P('M100 40 L100 114', 'none') + B('M100 42 L100 112', 2, '#9aa3ae', .7)
    + `<rect x="76" y="72" width="48" height="7" fill="#07050a" stroke="${O}" stroke-width="1.4"/>` + Y(88, 75.5, '#ff5a1a', 9, 0) + Y(112, 75.5, '#ff5a1a', 9, 0)
    + B('M84 90 L84 104 M92 92 L92 106 M108 92 L108 106 M116 90 L116 104', 2, '#07050a') + P('M86 44 L100 6 L114 44 Q100 38 86 44Z', 'url(#gC)') + GL(100, 14, 8, '#ff8a1a', .7);
}
