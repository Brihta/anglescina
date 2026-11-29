// Spajanje: vse ploščice so odkrite, poveži slovensko besedo z angleško.
import * as dz from '../dosezki.js';
import { izberi, brezPodvojenih } from '../izbira.js';
import { esc, premesaj, $, $$, casStr, konfeti } from '../ui.js';
import { zvok, govori } from '../zvok.js';

export function zazeni(el, ctx) {
  let ura = null;
  const pocisti = () => clearInterval(ura);
  const kratke = brezPodvojenih(ctx.besede).filter(b => b.type !== 'sentence');
  const vir = kratke.length >= 6 ? kratke : brezPodvojenih(ctx.besede);
  // brez dveh ploščic z istim besedilom
  const pari = [], videno = new Set();
  for (const b of izberi(vir, vir.length)) {
    const a = 'en:' + b.en.toLowerCase(), c = 'sl:' + b.sl.toLowerCase();
    if (videno.has(a) || videno.has(c)) continue;
    videno.add(a); videno.add(c); pari.push(b);
    if (pari.length === 8) break;
  }
  if (pari.length < 3) {
    el.innerHTML = `<div class="prazno"><div class="prazno-ikona">😕</div><p>Premalo besed za spajanje.</p></div>`;
    return pocisti;
  }
  const ploscice = premesaj(pari.flatMap((b, i) => [{ p: i, j: 'sl', t: b.sl }, { p: i, j: 'en', t: b.en }]));
  let izbrana = null, najdenih = 0, napak = 0, zacetek = null, zaklep = false;

  el.innerHTML = `<div class="igra">
      <div class="igra-vrh">
        <span class="znacka">🧩 <b id="sPari">0</b> / ${pari.length}</span>
        <span class="znacka">⏱️ <b id="sCas">0:00</b></span>
        <span class="znacka">❌ <b id="sNapake">0</b></span>
      </div>
      <p class="vpr-navodilo sredina">Tapni slovensko besedo in njen angleški prevod.</p>
      <div class="spajanje">${ploscice.map((x, i) => `<button type="button" class="ploscica ${x.j}" data-i="${i}">
        <span class="ploscica-jezik">${x.j === 'en' ? 'EN' : 'SLO'}</span><span>${esc(x.t)}</span></button>`).join('')}</div>
    </div>`;

  $$('.ploscica', el).forEach(g => g.addEventListener('click', () => {
    if (zaklep || g.classList.contains('najdena')) return;
    const x = ploscice[+g.dataset.i];
    if (!zacetek) { zacetek = Date.now(); ura = setInterval(() => { const c = $('#sCas', el); if (c) c.textContent = casStr(Math.floor((Date.now() - zacetek) / 1000)); }, 1000); }
    if (x.j === 'en') govori(x.t);
    if (izbrana === g) { g.classList.remove('izbrana'); izbrana = null; return; }
    if (!izbrana) { g.classList.add('izbrana'); izbrana = g; return; }
    const y = ploscice[+izbrana.dataset.i];
    if (y.p === x.p && y.j !== x.j) {
      zvok.prav();
      [g, izbrana].forEach(t => { t.classList.remove('izbrana'); t.classList.add('najdena'); });
      izbrana = null; najdenih++;
      $('#sPari', el).textContent = najdenih;
      if (najdenih === pari.length) setTimeout(konec, 600);
    } else {
      zvok.narobe(); napak++;
      $('#sNapake', el).textContent = napak;
      zaklep = true;
      const prej = izbrana;
      [g, prej].forEach(t => t.classList.add('narobe'));
      setTimeout(() => { [g, prej].forEach(t => t.classList.remove('narobe', 'izbrana')); izbrana = null; zaklep = false; }, 700);
    }
  }));

  function konec() {
    clearInterval(ura);
    const cas = Math.floor((Date.now() - zacetek) / 1000);
    zvok.zmaga(); if (!napak) konfeti();
    dz.preveri({ spajanje: true, spajanjeBrezNapake: napak === 0 });
    el.innerHTML = `<div class="rezultat">
      <div class="rezultat-ikona">🧩</div>
      <h2>${napak ? 'Bravo! 🎉' : '✨ Brez napake!'}</h2>
      <p class="rezultat-stevilke">⏱️ <b>${casStr(cas)}</b> · ❌ <b>${napak}</b> napak · 🧩 <b>${pari.length}</b> parov</p>
      <div class="rezultat-gumbi">
        <button type="button" class="gumb gumb-svetel" data-nazaj>⬅️ Nazaj</button>
        <button type="button" class="gumb gumb-glavni" data-znova>▶️ Igraj znova</button>
      </div></div>`;
    $('[data-nazaj]', el).addEventListener('click', ctx.nazaj);
    $('[data-znova]', el).addEventListener('click', ctx.znova);
  }
  return pocisti;
}
