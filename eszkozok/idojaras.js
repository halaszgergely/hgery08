// HGWS – Online eszközeink: közös Open-Meteo segéd (kulcs nem kell). Használja: kalkulator, locsoljakma.
export async function varosKeres(nev) {
  const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=hu&format=json&name=' + encodeURIComponent(nev));
  if (!r.ok) throw new Error('A városkereső nem válaszolt');
  const j = await r.json();
  return (j.results || []).map(x => ({ nev: x.name, hely: [x.admin1, x.country].filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude }));
}

export function sajatHely() {
  return new Promise((ok, nem) => {
    if (!navigator.geolocation) return nem(new Error('A böngésző nem ad helyadatot'));
    navigator.geolocation.getCurrentPosition(p => ok({ nev: 'Saját helyzet', hely: p.coords.latitude.toFixed(3) + ', ' + p.coords.longitude.toFixed(3), lat: p.coords.latitude, lon: p.coords.longitude }),
      () => nem(new Error('A helymeghatározás nem sikerült vagy nincs engedélyezve')), { timeout: 12000, maximumAge: 600000 });
  });
}

export async function idojaras(lat, lon, params) {
  const q = new URLSearchParams({ latitude: lat, longitude: lon, timezone: 'auto', ...params });
  const r = await fetch('https://api.open-meteo.com/v1/forecast?' + q);
  if (!r.ok) throw new Error('Az időjárás-szolgáltatás nem válaszolt');
  return r.json();
}

// helyválasztó: beviteli mező + találatlista + „Saját helyzetem” gomb; valaszt(hely) hívódik
export function helyValaszto(root, valaszt, hiba) {
  root.innerHTML = `<div class="row" style="flex-wrap:nowrap"><input type="search" placeholder="Város…" autocomplete="off" style="flex:1"><button class="ghost">📍 Saját helyzetem</button></div><div class="talalat"></div>`;
  const inp = root.querySelector('input'), lista = root.querySelector('.talalat'), gps = root.querySelector('button');
  let t, sor = 0;
  inp.addEventListener('input', () => {
    clearTimeout(t); const q = inp.value.trim(); if (q.length < 2) { lista.innerHTML = ''; return; }
    t = setTimeout(async () => {
      const en = ++sor;
      try { const l = await varosKeres(q); if (en !== sor) return;
        lista.innerHTML = l.length ? l.map((x, i) => `<button class="ghost kicsi" data-i="${i}">${x.nev}<span class="kis">&nbsp;${x.hely}</span></button>`).join('') : '<span class="kis">Nincs ilyen település.</span>';
        lista.querySelectorAll('button').forEach(b => b.onclick = () => { lista.innerHTML = ''; inp.value = ''; valaszt(l[+b.dataset.i]); });
      } catch (e) { hiba(e.message); }
    }, 300);
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = lista.querySelector('button'); if (b) b.click(); } });
  gps.onclick = async () => { gps.disabled = true; try { valaszt(await sajatHely()); } catch (e) { hiba(e.message); } gps.disabled = false; };
}
