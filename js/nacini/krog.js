// Krog vprašanj: Kviz, Poslušaj, Slike, Črkuj in Moje napake.
// Slike (za mlajše, brez branja): sliši angleško besedo in klikne pravo sliko (emoji iz besede/slike.txt).
// Krog ima do 10 vprašanj; na koncu so zvezdice, točke in besede za vajo.
import * as st from '../stanje.js';
import * as dz from '../dosezki.js';
import { izberi, utez, napacni, napake, brezPodvojenih, preveriCrkovanje, norm } from '../izbira.js';
import { esc, premesaj, prviDel, konfeti, $, $$ } from '../ui.js';
import { zvok, govori, imaGovor } from '../zvok.js';

const POHVALE = ['Bravo!', 'Super!', 'Odlično!', 'Tako je!', 'Pravilno!', 'Krasno!', 'Wow!'];
const K_STEVCI = 'anki_stevci';
const stevci = () => { try { return JSON.parse(localStorage.getItem(K_STEVCI) || '{}'); } catch (e) { return {}; } };
function povecaj(k) { const s = stevci(); s[k] = (s[k] || 0) + 1; localStorage.setItem(K_STEVCI, JSON.stringify(s)); return s; }

export const mnozilnik = niz => (niz >= 10 ? 3 : niz >= 5 ? 2 : 1);

// ── Vprašanje z izbiro (uporablja tudi Tekma) ──
// podtip: 'izbira' (sl→en ali en→sl) ali 'slisi' (posluša angleško, izbere zapis)
export function izrisIzbire(el, b, pool, podtip, onOdgovor) {
  const smer = podtip === 'slisi' ? 'slisi' : Math.random() < 0.5 ? 'sl-en' : 'en-sl';
  const polje = smer === 'en-sl' ? 'sl' : 'en';
  const pravi = b[polje];
  const moznosti = premesaj([pravi, ...napacni(b, pool, polje, 3)]);
  const vprasanje = smer === 'slisi'
    ? `<div class="vpr-navodilo">👂 Poslušaj in izberi besedo</div>
       <div class="vpr-poslusaj"><button type="button" class="gumb-zvok velik" data-govori>🔊</button>
       <button type="button" class="gumb-zvok" data-pocasi title="Počasneje">🐢</button></div>`
    : smer === 'sl-en'
      ? `<div class="vpr-navodilo">🇬🇧 Kako se reče po angleško?</div><div class="vpr-beseda">${esc(b.sl)}</div>`
      : `<div class="vpr-navodilo">🇸🇮 Kaj pomeni?</div><div class="vpr-beseda">${esc(b.en)} <button type="button" class="gumb-zvok majhen" data-govori aria-label="Poslušaj">🔊</button></div>`;
  el.innerHTML = `<div class="vpr-kartica">${vprasanje}</div>
    <div class="moznosti${moznosti.some(m => m.length > 26) ? ' dolge' : ''}">
      ${moznosti.map((m, i) => `<button type="button" class="moznost" data-i="${i}"><span class="moznost-st">${i + 1}</span><span>${esc(m)}</span></button>`).join('')}
    </div>`;
  $$('[data-govori]', el).forEach(g => g.addEventListener('click', () => govori(b.en)));
  $('[data-pocasi]', el)?.addEventListener('click', () => govori(b.en, { pocasi: true }));
  if (smer === 'slisi') setTimeout(() => govori(b.en), 250);
  let odgovorjeno = false;
  const izberiI = i => {
    if (odgovorjeno) return;
    odgovorjeno = true;
    const ok = moznosti[i] === pravi;
    $$('.moznost', el).forEach((g, j) => {
      g.disabled = true;
      if (moznosti[j] === pravi) g.classList.add('prav');
      else if (j === i) g.classList.add('narobe');
    });
    onOdgovor(ok, { pravilno: pravi });
  };
  $$('.moznost', el).forEach(g => g.addEventListener('click', () => izberiI(+g.dataset.i)));
  return { tipka: k => { if (/^[1-4]$/.test(k) && +k <= moznosti.length) izberiI(+k - 1); } };
}

// ── Slišiš in klikneš sliko ──
// Napačne slike: druge besede s sliko (druga slika), najprej iz iste enote. Po odgovoru se pod
// vsako sliko pokaže angleška beseda, da se otrok uči tudi iz napačnih.
function napacneSlike(b, pool, n = 3) {
  const ok = x => x.slika && x.slika !== b.slika && x.en.toLowerCase() !== b.en.toLowerCase();
  const kand = premesaj(pool.filter(ok)).sort((a, c) => (a.unit === b.unit ? 0 : 1) - (c.unit === b.unit ? 0 : 1));
  const out = [], videno = new Set([b.slika]);
  for (const x of kand) {
    if (videno.has(x.slika)) continue;
    videno.add(x.slika); out.push(x);
    if (out.length === n) break;
  }
  return out;
}

function izrisSlik(el, b, pool, onOdgovor) {
  const moznosti = premesaj([b, ...napacneSlike(b, pool)]);
  const govor = imaGovor();
  el.innerHTML = `<div class="vpr-kartica">
      <div class="vpr-navodilo">${govor ? '👂 Poslušaj in klikni pravo sliko' : '🖼️ Klikni pravo sliko'}</div>
      ${govor ? `<div class="vpr-poslusaj"><button type="button" class="gumb-zvok velik" data-govori aria-label="Poslušaj">🔊</button>
        <button type="button" class="gumb-zvok" data-pocasi title="Počasneje" aria-label="Počasneje">🐢</button></div>`
        : `<div class="vpr-beseda">${esc(prviDel(b.en))}</div>`}
    </div>
    <div class="moznosti slike">
      ${moznosti.map((m, i) => `<button type="button" class="moznost moznost-slika" data-i="${i}" aria-label="Slika ${i + 1}">
        <span class="moznost-st">${i + 1}</span><span class="slika-emoji">${esc(m.slika)}</span><span class="slika-beseda">${esc(prviDel(m.en))}</span></button>`).join('')}
    </div>`;
  $$('[data-govori]', el).forEach(g => g.addEventListener('click', () => govori(b.en)));
  $('[data-pocasi]', el)?.addEventListener('click', () => govori(b.en, { pocasi: true }));
  if (govor) setTimeout(() => govori(b.en), 250);
  let odgovorjeno = false;
  const izberiI = i => {
    if (odgovorjeno) return;
    odgovorjeno = true;
    const ok = moznosti[i] === b;
    $('.moznosti', el).classList.add('odkrite');
    $$('.moznost', el).forEach((g, j) => {
      g.disabled = true;
      if (moznosti[j] === b) g.classList.add('prav');
      else if (j === i) g.classList.add('narobe');
    });
    onOdgovor(ok, { pravilno: `${b.slika} ${prviDel(b.en)}` });
  };
  $$('.moznost', el).forEach(g => g.addEventListener('click', () => izberiI(+g.dataset.i)));
  return { tipka: k => { if (/^[1-4]$/.test(k) && +k <= moznosti.length) izberiI(+k - 1); } };
}

// Koliko besed s (različno) sliko ima nabor: način Slike potrebuje vsaj 4.
export const steviloSlik = besede => new Set(besede.filter(b => b.slika).map(b => b.slika)).size;

// ── Črkovanje ──
function izrisPisanja(el, b, onOdgovor) {
  const cilj = prviDel(b.en).replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
  const vzorec = [...cilj].map(c => (c === ' ' ? '<i class="presledek"></i>' : /[a-z]/i.test(c) ? '<i></i>' : `<i class="znak">${esc(c)}</i>`)).join('');
  el.innerHTML = `<div class="vpr-kartica">
      <div class="vpr-navodilo">✍️ Napiši po angleško</div>
      <div class="vpr-beseda">${esc(b.sl)}</div>
      <div class="crke" aria-label="${cilj.replace(/[^a-z]/gi, '').length} črk">${vzorec}</div>
    </div>
    <div class="pisanje">
      <input class="vnos vnos-velik" id="pVnos" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="tukaj piši …" aria-label="Angleška beseda">
      <div class="pisanje-gumbi">
        <button type="button" class="gumb gumb-svetel" id="pNamig">💡 Namig</button>
        <button type="button" class="gumb gumb-svetel" id="pSlisi">🔊 Poslušaj</button>
        <button type="button" class="gumb gumb-glavni" id="pPreveri">Preveri ✓</button>
      </div>
    </div>`;
  const vnos = $('#pVnos', el);
  let namig = false, odgovorjeno = false;
  setTimeout(() => vnos.focus(), 60);
  $('#pSlisi', el).addEventListener('click', () => { govori(b.en); vnos.focus(); });
  $('#pNamig', el).addEventListener('click', () => {
    namig = true;
    // ohrani pravilni začetek in dodaj naslednjo črko
    const v = vnos.value;
    let k = 0;
    while (k < v.length && k < cilj.length && v[k].toLowerCase() === cilj[k].toLowerCase()) k++;
    let n = cilj.slice(0, k + 1);
    if (cilj[k] === ' ') n = cilj.slice(0, k + 2);
    vnos.value = n;
    vnos.focus();
  });
  const preveri = () => {
    if (odgovorjeno) return;
    if (!norm(vnos.value)) { vnos.focus(); return; }
    odgovorjeno = true;
    const r = preveriCrkovanje(vnos.value, b.en);
    vnos.disabled = true;
    $$('.pisanje-gumbi .gumb', el).forEach(g => (g.disabled = true));
    vnos.classList.add(r.ok ? 'prav' : 'narobe');
    if (!r.ok) {
      // pokaži pravilni zapis; črke, ki se razlikujejo, so poudarjene
      const v = vnos.value.trim();
      const crke = [...r.cilj].map((c, i) => `<span class="${(v[i] || '').toLowerCase() === c.toLowerCase() ? '' : 'razlika'}">${esc(c)}</span>`).join('');
      $('.crke', el).outerHTML = `<div class="crke-resitev">${crke}</div>`;
    }
    onOdgovor(r.ok, { pravilno: r.cilj, skoraj: r.skoraj, namig });
  };
  $('#pPreveri', el).addEventListener('click', preveri);
  vnos.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); preveri(); } });
  return { tipka: () => {} };
}

// ── Krog ──
export function zazeni(el, ctx) {
  const { nacin } = ctx;
  let kandidati = brezPodvojenih(ctx.besede);
  if (nacin === 'napake') kandidati = napake(kandidati);
  if (nacin === 'slike') kandidati = kandidati.filter(b => b.slika);
  if (nacin === 'crkuj' || nacin === 'poslusaj') {
    const brezPovedi = kandidati.filter(b => b.type !== 'sentence');
    if (brezPovedi.length >= 4) kandidati = brezPovedi;
  }
  const casovniki = [];
  const pocisti = () => { casovniki.forEach(clearTimeout); try { speechSynthesis.cancel(); } catch (e) {} document.removeEventListener('keydown', naTipko); };

  if (nacin === 'poslusaj' && !imaGovor()) {
    el.innerHTML = `<div class="prazno"><div class="prazno-ikona">🔇</div><p>Ta brskalnik ne zna govoriti. Poskusi drug način.</p></div>`;
    return pocisti;
  }
  if (nacin === 'napake' && !kandidati.length) {
    el.innerHTML = `<div class="prazno"><div class="prazno-ikona">🎉</div><h2>Nimaš napak!</h2>
      <p>Tukaj se zberejo besede, ki jih zgrešiš. Ko jo 3-krat zapored veš, izgine s seznama.</p>
      <button type="button" class="gumb gumb-glavni" data-nazaj>⬅️ Nazaj</button></div>`;
    $('[data-nazaj]', el).addEventListener('click', ctx.nazaj);
    return pocisti;
  }
  if (nacin === 'slike' && steviloSlik(kandidati) < 4) {
    el.innerHTML = `<div class="prazno"><div class="prazno-ikona">🖼️</div><p>V tej temi je premalo besed s sliko. Izberi drugo temo.</p></div>`;
    return pocisti;
  }
  if (kandidati.length < 2) {
    el.innerHTML = `<div class="prazno"><div class="prazno-ikona">😕</div><p>Premalo besed. Izberi drugo enoto ali vklopi več vrst besed.</p></div>`;
    return pocisti;
  }

  const N = Math.min(nacin === 'crkuj' ? 8 : 10, kandidati.length);
  // povedi so dolge: pridejo redkeje (niso izključene)
  const izbrane = nacin === 'napake'
    ? izberi(kandidati, N, { utezi: b => 6 - (st.zapis(b.key)?.box || 0) })
    : izberi(kandidati, N, { utezi: b => utez(b) * (b.type === 'sentence' ? 0.35 : 1) });
  const vprasanja = izbrane.map(b => {
    if (nacin === 'kviz') return { b, tip: 'izbira' };
    if (nacin === 'poslusaj') return { b, tip: 'slisi' };
    if (nacin === 'slike') return { b, tip: 'slika' };
    if (nacin === 'crkuj') return { b, tip: 'pisi' };
    const box = st.zapis(b.key)?.box || 0;   // napake: težje, ko besedo že bolje poznaš
    if (box >= 2 && b.type !== 'sentence') return { b, tip: 'pisi' };
    if (box >= 1 && imaGovor()) return { b, tip: 'slisi' };
    return { b, tip: 'izbira' };
  });

  let i = 0, pravilnih = 0, niz = 0, najNiz = 0, tocke = 0, aktivno = null, cakaNaprej = false;
  const zgresene = [], znaneNove = [];

  el.innerHTML = `<div class="igra">
      <div class="igra-vrh">
        <div class="pike">${vprasanja.map(() => '<i></i>').join('')}</div>
        <div class="igra-tocke"><span id="kNiz" class="niz"></span>⭐ <b id="kTocke">0</b></div>
      </div>
      <div id="kVpr" class="vpr"></div>
      <div id="kOdziv" class="odziv" aria-live="polite"></div>
    </div>`;
  const vpr = $('#kVpr', el), odziv = $('#kOdziv', el), pike = $$('.pike i', el);

  function naTipko(e) {
    if (e.target.matches('input') && e.key !== 'Enter') return;
    if (cakaNaprej && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight')) { e.preventDefault(); naprej(); return; }
    if (aktivno && !cakaNaprej) aktivno.tipka(e.key);
  }
  document.addEventListener('keydown', naTipko);

  function pokazi() {
    cakaNaprej = false;
    odziv.className = 'odziv'; odziv.innerHTML = '';
    pike.forEach((p, k) => p.classList.toggle('zdaj', k === i));
    const { b, tip } = vprasanja[i];
    const cb = (ok, info) => odgovor(ok, info);
    aktivno = tip === 'pisi' ? izrisPisanja(vpr, b, cb) : tip === 'slika' ? izrisSlik(vpr, b, ctx.pool, cb)
      : izrisIzbire(vpr, b, ctx.pool, tip, cb);
    vpr.classList.remove('nov'); void vpr.offsetWidth; vpr.classList.add('nov');
  }

  function odgovor(ok, info) {
    const { b, tip } = vprasanja[i];
    const bilaNapaka = st.jeNapaka(b.key);
    const tockePrej = st.stanje().score;
    const { prej, zdaj } = st.zabelezi(b, ok);
    let dobil = 0;
    if (ok) {
      pravilnih++; niz++; najNiz = Math.max(najNiz, niz);
      dobil = (tip === 'pisi' && !info.namig ? 2 : 1) * mnozilnik(niz);
      tocke += dobil;
      st.dodajTocke(dobil);
      zvok.prav();
      if (tip === 'pisi') povecaj('crkuj');
      if (tip === 'slisi' || tip === 'slika') povecaj('poslusaj');
      if (prej < st.ZNAM && zdaj >= st.ZNAM) znaneNove.push(b);
    } else {
      niz = 0; zgresene.push(b);
      zvok.narobe();
    }
    pike[i].classList.add(ok ? 'prav' : 'narobe');
    $('#kTocke', el).textContent = tocke;
    $('#kNiz', el).textContent = niz >= 3 ? `🔥 ${niz}${mnozilnik(niz) > 1 ? ' ×' + mnozilnik(niz) : ''}` : '';
    const s = stevci();
    dz.preveri({ niz, crkovanih: s.crkuj, slisanih: s.poslusaj, popravljeno: bilaNapaka && zdaj >= st.ZNAM });
    dz.preveriRang(tockePrej, st.stanje().score);

    const zadnje = i === vprasanja.length - 1;
    const gumb = `<button type="button" class="gumb gumb-glavni" id="kNaprej">${zadnje ? 'Rezultat 🏁' : 'Naprej ➜'}</button>`;
    if (ok) {
      const pohvala = POHVALE[Math.floor(Math.random() * POHVALE.length)];
      odziv.className = 'odziv odziv-prav';
      odziv.innerHTML = `<div><b>✅ ${pohvala}</b> <span class="plus">+${dobil} ⭐</span>
        ${prej < st.ZNAM && zdaj >= st.ZNAM ? '<div class="odziv-znam">🎉 To besedo zdaj znaš!</div>' : ''}</div>${gumb}`;
      casovniki.push(setTimeout(() => { if (cakaNaprej) naprej(); }, prej < st.ZNAM && zdaj >= st.ZNAM ? 1800 : 1000));
    } else {
      odziv.className = 'odziv odziv-narobe';
      odziv.innerHTML = `<div><b>${info.skoraj ? '🤏 Skoraj!' : '❌ Ne čisto.'}</b> Pravilno je:
        <span class="resitev">${esc(info.pravilno)}</span>
        <button type="button" class="gumb-zvok majhen" data-govori aria-label="Poslušaj">🔊</button></div>${gumb}`;
      $('[data-govori]', odziv).addEventListener('click', () => govori(b.en));
    }
    $('#kNaprej', odziv).addEventListener('click', naprej);
    cakaNaprej = true;
    if (!ok) setTimeout(() => $('#kNaprej', odziv)?.focus(), 30);
  }

  function naprej() {
    if (!cakaNaprej) return;
    cakaNaprej = false;
    i++;
    if (i < vprasanja.length) pokazi(); else konec();
  }

  function konec() {
    aktivno = null;
    const n = vprasanja.length, pct = pravilnih / n;
    const zvezde = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
    if (zvezde === 3) { zvok.zmaga(); konfeti(); }
    dz.preveri({ brezNapake: pravilnih === n && n >= 5, niz: najNiz });
    const unikatne = [...new Map(zgresene.map(b => [b.key, b])).values()];
    const preostaleNapake = napake(brezPodvojenih(ctx.besede)).length;
    el.innerHTML = `<div class="rezultat">
      <div class="zvezde">${[1, 2, 3].map(k => `<span class="${k <= zvezde ? 'polna' : ''}" style="--z:${k}">★</span>`).join('')}</div>
      <h2>${['Vadi naprej! 💪', 'Dobro! 👍', 'Zelo dobro! 🎉', 'Odlično! 🏆'][zvezde]}</h2>
      <p class="rezultat-stevilke"><b>${pravilnih}</b> od ${n} pravilnih · <b>+${tocke}</b> ⭐</p>
      ${znaneNove.length ? `<div class="rezultat-znam">🧠 Nove znane besede: ${znaneNove.map(b => `<b>${esc(prviDel(b.en))}</b>`).join(', ')}</div>` : ''}
      ${unikatne.length ? `<div class="rezultat-vadi"><h3>Te besede še vadi:</h3>
        <ul>${unikatne.map(b => `<li><button type="button" class="gumb-zvok majhen" data-en="${esc(b.en)}" aria-label="Poslušaj">🔊</button>
          <b>${esc(b.en)}</b> <span class="tiho">= ${esc(b.sl)}</span></li>`).join('')}</ul></div>` : ''}
      <div class="rezultat-gumbi">
        <button type="button" class="gumb gumb-svetel" data-nazaj>⬅️ Nazaj</button>
        ${nacin !== 'napake' && preostaleNapake ? `<button type="button" class="gumb gumb-napake" data-napake>🔁 Vadi napake (${preostaleNapake})</button>` : ''}
        <button type="button" class="gumb gumb-glavni" data-znova>${nacin === 'napake' && !preostaleNapake ? '✅ Vse popravljeno' : '▶️ Še en krog'}</button>
      </div></div>`;
    $$('[data-en]', el).forEach(g => g.addEventListener('click', () => govori(g.dataset.en)));
    $('[data-nazaj]', el).addEventListener('click', ctx.nazaj);
    $('[data-znova]', el).addEventListener('click', () => (nacin === 'napake' && !preostaleNapake ? ctx.nazaj() : ctx.znova()));
    $('[data-napake]', el)?.addEventListener('click', () => ctx.pojdi('napake'));
  }

  pokazi();
  return pocisti;
}
