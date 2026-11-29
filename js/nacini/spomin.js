// Spomin: karte so obrnjene; obrni po dve in poišči angleško besedo in njen prevod.
// Najboljši rezultat (najmanj potez) ostane na napravi za vsak nabor in število parov.
import * as dz from '../dosezki.js';
import { brezPodvojenih } from '../izbira.js';
import { esc, premesaj, $, $$, casStr, konfeti } from '../ui.js';
import { zvok, govori } from '../zvok.js';

const K_BEST = 'anki_spomin_best', K_PARI = 'anki_spomin_pari';
const IZBIRE = [6, 8, 10];
const najboljsi = () => { try { return JSON.parse(localStorage.getItem(K_BEST) || '{}'); } catch (e) { return {}; } };

export function zazeni(el, ctx) {
  const casovniki = [];
  let ura = null;
  const pocisti = () => { clearInterval(ura); casovniki.forEach(clearTimeout); };
  const vse = brezPodvojenih(ctx.besede);
  const kratke = vse.filter(b => b.en.length <= 32 && b.sl.length <= 40);
  const vir = kratke.length >= 6 ? kratke : vse;
  let stPari = +localStorage.getItem(K_PARI) || 8;
  if (!IZBIRE.includes(stPari)) stPari = 8;
  let izbrani = [];

  function nove() {
    izbrani = []; const videno = new Set();
    for (const b of premesaj(vir)) {
      const a = 'en:' + b.en.toLowerCase(), c = 'sl:' + b.sl.toLowerCase();
      if (videno.has(a) || videno.has(c)) continue;
      videno.add(a); videno.add(c); izbrani.push(b);
      if (izbrani.length === stPari) break;
    }
  }
  const kljuc = () => `${ctx.nabor.id}:${izbrani.length}`;

  function zacetek() {
    pocisti(); nove();
    if (izbrani.length < 2) { el.innerHTML = `<div class="prazno"><div class="prazno-ikona">😕</div><p>Premalo besed za spomin.</p></div>`; return; }
    const best = najboljsi()[kljuc()];
    el.innerHTML = `<div class="rezultat">
      <div class="rezultat-ikona">🧠</div>
      <h2>Spomin</h2>
      <p class="tiho">Obrni dve karti. Poišči angleško besedo in njen slovenski prevod.</p>
      <div class="cipi">${IZBIRE.map(p => `<button type="button" class="cip${p === stPari ? ' vklop' : ''}" data-pari="${p}">${p} parov</button>`).join('')}</div>
      ${best ? `<p class="rekord">⭐ Najbolje: ${best.poteze} potez · ${casStr(best.cas)}</p>` : ''}
      <div class="rezultat-gumbi">
        <button type="button" class="gumb gumb-svetel" data-ucenje>📖 Poglej pare</button>
        <button type="button" class="gumb gumb-glavni" data-igraj>🎮 Igraj</button>
      </div></div>`;
    $$('[data-pari]', el).forEach(g => g.addEventListener('click', () => { stPari = +g.dataset.pari; localStorage.setItem(K_PARI, stPari); zacetek(); }));
    $('[data-ucenje]', el).addEventListener('click', ucenje);
    $('[data-igraj]', el).addEventListener('click', igra);
  }

  function ucenje() {
    el.innerHTML = `<div class="rezultat">
      <h2>📖 Zapomni si pare</h2>
      <p class="tiho">Tapni par, da slišiš angleško besedo.</p>
      <div class="pari">${izbrani.map((b, i) => `<button type="button" class="par" data-i="${i}"><b>${esc(b.en)}</b><span>${esc(b.sl)}</span></button>`).join('')}</div>
      <div class="rezultat-gumbi">
        <button type="button" class="gumb gumb-svetel" data-nazaj>⬅️ Nazaj</button>
        <button type="button" class="gumb gumb-glavni" data-igraj>🎮 Igraj</button>
      </div></div>`;
    $$('[data-i]', el).forEach(g => g.addEventListener('click', () => govori(izbrani[+g.dataset.i].en)));
    $('[data-nazaj]', el).addEventListener('click', zacetek);
    $('[data-igraj]', el).addEventListener('click', igra);
  }

  function igra() {
    pocisti();
    const krov = premesaj(izbrani.flatMap((b, i) => [{ p: i, j: 'en', t: b.en }, { p: i, j: 'sl', t: b.sl }]));
    let prva = null, zaklep = false, poteze = 0, najdeni = 0, t0 = null;
    el.innerHTML = `<div class="igra">
      <div class="igra-vrh">
        <span class="znacka">🧠 <b id="mPari">0</b> / ${izbrani.length}</span>
        <span class="znacka">👆 <b id="mPoteze">0</b></span>
        <span class="znacka">⏱️ <b id="mCas">0:00</b></span>
      </div>
      <div class="spomin" style="--stolpci:${krov.length > 16 ? 5 : 4}">
        ${krov.map((k, i) => `<button type="button" class="karta" data-i="${i}" aria-label="Karta ${i + 1}">
          <span class="karta-notranje"><span class="karta-stran karta-hrbet">🦉</span>
          <span class="karta-stran karta-lice ${k.j}${k.t.length > 18 ? ' dolga' : ''}"><small>${k.j === 'en' ? 'EN' : 'SLO'}</small><span>${esc(k.t)}</span></span></span>
        </button>`).join('')}
      </div></div>`;
    $$('.karta', el).forEach(c => c.addEventListener('click', () => {
      if (zaklep || c.classList.contains('obrnjena')) return;
      const k = krov[+c.dataset.i];
      if (!t0) { t0 = Date.now(); ura = setInterval(() => { const x = $('#mCas', el); if (x) x.textContent = casStr(Math.floor((Date.now() - t0) / 1000)); }, 1000); }
      c.classList.add('obrnjena');
      if (k.j === 'en') govori(k.t);
      if (!prva) { prva = c; return; }
      const p = prva, kp = krov[+p.dataset.i];
      prva = null; poteze++;
      $('#mPoteze', el).textContent = poteze;
      if (kp.p === k.p) {
        najdeni++;
        $('#mPari', el).textContent = najdeni;
        casovniki.push(setTimeout(() => { p.classList.add('najdena'); c.classList.add('najdena'); zvok.prav(); }, 250));
        if (najdeni === izbrani.length) casovniki.push(setTimeout(() => konec(poteze, Math.floor((Date.now() - t0) / 1000)), 900));
      } else {
        zaklep = true;
        casovniki.push(setTimeout(() => { p.classList.remove('obrnjena'); c.classList.remove('obrnjena'); zaklep = false; }, 1100));
      }
    }));
  }

  function konec(poteze, cas) {
    clearInterval(ura);
    const b = najboljsi(), prej = b[kljuc()];
    const rekord = !prej || poteze < prej.poteze || (poteze === prej.poteze && cas < prej.cas);
    if (rekord) { b[kljuc()] = { poteze, cas }; localStorage.setItem(K_BEST, JSON.stringify(b)); }
    zvok.zmaga(); if (rekord && prej) konfeti();
    dz.preveri({ spomin: true });
    el.innerHTML = `<div class="rezultat">
      <div class="rezultat-ikona">🧠</div>
      <h2>Bravo! 🎉</h2>
      ${rekord && prej ? '<p class="rekord">⭐ Nov rekord!</p>' : ''}
      <p class="rezultat-stevilke">👆 <b>${poteze}</b> potez · ⏱️ <b>${casStr(cas)}</b> · 🧠 <b>${izbrani.length}</b> parov</p>
      ${!rekord && prej ? `<p class="rekord">⭐ Najbolje: ${prej.poteze} potez · ${casStr(prej.cas)}</p>` : ''}
      <div class="rezultat-gumbi">
        <button type="button" class="gumb gumb-svetel" data-zacetek>⬅️ Izbira parov</button>
        <button type="button" class="gumb gumb-glavni" data-znova>🔄 Igraj znova</button>
      </div></div>`;
    $('[data-zacetek]', el).addEventListener('click', zacetek);
    $('[data-znova]', el).addEventListener('click', () => { nove(); igra(); });
  }

  zacetek();
  return pocisti;
}
