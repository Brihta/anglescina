// Brihta-ANG: zasloni in usmerjanje (#/ …).
//   #/                    domov: razredi (skupine iz besede/skupine.txt)
//   #/r/<skupina>         razred: teme
//   #/e/<nabor>           tema: načini vadbe
//   #/e/<nabor>/<način>   igra
//   #/napake              moje napake iz vseh enot
//   #/napredek            moj napredek in dosežki
//   #/ucitelj             pregled razredov (učitelj)
import * as racun from './racun.js';
import * as st from './stanje.js';
import * as dz from './dosezki.js';
import * as podatki from './podatki.js';
import { napake, brezPodvojenih } from './izbira.js';
import { esc, $, $$, medalja, prviDel } from './ui.js';
import { govori, imaGovor, jeTiho, nastaviTiho } from './zvok.js';
import * as ucitelj from './ucitelj.js';
import * as krog from './nacini/krog.js';
import * as kartice from './nacini/kartice.js';
import * as spajanje from './nacini/spajanje.js';
import * as spomin from './nacini/spomin.js';
import * as tekma from './nacini/tekma.js';

export const NACINI = [
  { id: 'kartice',  ime: 'Kartice',  ikona: '🃏', opis: 'Spoznaj nove besede',     barva: '#2f6fed', modul: kartice },
  { id: 'kviz',     ime: 'Kviz',     ikona: '🎯', opis: 'Izberi pravi prevod',     barva: '#7c3aed', modul: krog },
  { id: 'poslusaj', ime: 'Poslušaj', ikona: '👂', opis: 'Slišiš in izbereš',       barva: '#0ea5a4', modul: krog, govor: true },
  { id: 'slike',    ime: 'Slike',    ikona: '🖼️', opis: 'Slišiš in klikneš sliko', barva: '#0284c7', modul: krog, slike: true },
  { id: 'crkuj',    ime: 'Črkuj',    ikona: '✍️', opis: 'Napiši po angleško',      barva: '#e5484d', modul: krog },
  { id: 'spajanje', ime: 'Spajanje', ikona: '🧩', opis: 'Poveži pare',             barva: '#f59e0b', modul: spajanje },
  { id: 'spomin',   ime: 'Spomin',   ikona: '🧠', opis: 'Poišči skrite pare',      barva: '#db2777', modul: spomin },
  { id: 'tekma',    ime: 'Tekma',    ikona: '⏱️', opis: 'Prehiti uro',             barva: '#16a34a', modul: tekma },
  { id: 'napake',   ime: 'Moje napake', ikona: '🔁', opis: 'Ponovi, kar si zgrešil', barva: '#ea580c', modul: krog },
];
const BARVE_ENOT = ['#2f6fed', '#7c3aed', '#0ea5a4', '#e5484d', '#f59e0b', '#db2777', '#16a34a', '#ea580c'];
const VRSTE = [{ id: 'word', ime: 'Besede' }, { id: 'phrase', ime: 'Besedne zveze' }, { id: 'sentence', ime: 'Povedi' }];
const K_VRSTE = 'anki_vrste';

const app = document.getElementById('app');
let NABORI = [], POOL = [], poolObljuba = null, pocisti = null;

const vrste = () => { try { const v = JSON.parse(localStorage.getItem(K_VRSTE) || 'null'); return Array.isArray(v) && v.length ? v : ['word', 'phrase', 'sentence']; } catch (e) { return ['word', 'phrase', 'sentence']; } };
const filtriraj = besede => { const v = vrste(); return besede.filter(b => v.includes(b.type)); };
const pool = () => (poolObljuba ||= podatki.vse().then(p => (POOL = p)));

// ── Glava ──
function glava() {
  const s = st.stanje(), niz = st.nizDni(), r = dz.rang(s.score);
  const uc = racun.getUcenec(), ut = racun.getUcitelj();
  $('#gNiz').innerHTML = `🔥 <b>${niz}</b>`;
  $('#gNiz').title = niz ? `${niz} dni zapored vadiš` : 'Vadi danes in začni niz dni';
  $('#gNiz').classList.toggle('ugasnjen', !niz);
  $('#gTocke').innerHTML = `${medalja(r.barva, 22)} <b>${s.score}</b>`;
  $('#gTocke').title = `${r.ime} · ${s.score} točk`;
  const opozorilo = uc && racun.stanjePovezave() !== 'ok' ? ' ⚠️' : '';
  $('#gRacun').innerHTML = ut ? `<span class="avatar">👨‍🏫</span><span class="ime">${esc(ut.username)}</span>`
    : uc ? `<span class="avatar">${esc(uc.emoji || '🦉')}</span><span class="ime">${esc(uc.display_name || uc.username)}${opozorilo}</span>`
    : `<span class="avatar">👤</span><span class="ime">Prijava</span>`;
  $('#gZvok').textContent = jeTiho() ? '🔇' : '🔊';
}

// ── Domov ──
function domov() {
  const uc = racun.getUcenec(), ut = racun.getUcitelj();
  const ime = uc ? (uc.display_name || uc.username) : '';
  app.innerHTML = `
    <section class="pozdrav">
      <img src="slike/brihta.png" alt="" class="pozdrav-sova" width="96" height="96">
      <div><h1>${ime ? `Živjo, ${esc(ime)}! 👋` : 'Živjo! 👋'}</h1>
      <p>Izberi razred ali igro in začni vaditi angleščino.</p></div>
    </section>
    ${ut ? `<a class="pasica pasica-ucitelj" href="#/ucitelj"><span>📊</span><div><b>Pregled razredov</b><small>Kako vadijo učenci in katere besede so težke</small></div><span class="puscica">➜</span></a>` : ''}
    <div id="dNapake"></div>
    <h2 class="podnaslov">Izberi vajo</h2>
    <div class="enote">${podatki.skupine().map((g, i) => `
      <a class="enota" href="#/r/${encodeURIComponent(g.id)}" style="--barva:${BARVE_ENOT[i % BARVE_ENOT.length]}">
        <span class="enota-emoji">${esc(g.emoji)}</span>
        <span class="enota-ime">${esc(g.ime)}</span>
        <span class="enota-st">${g.tem} ${g.tem === 1 ? 'tema' : g.tem === 2 ? 'temi' : g.tem < 5 ? 'teme' : 'tem'} · ${g.stevilo} besed</span>
      </a>`).join('')}
      <a class="enota" href="glagoli/" style="--barva:#0d9488">
        <span class="enota-emoji">🧩</span>
        <span class="enota-ime">Nepravilni glagoli</span>
        <span class="enota-st">102 glagola · igra za vse razrede</span>
      </a>
    </div>
    <div class="domov-spodaj">
      <a class="gumb gumb-svetel" href="#/napredek">📊 Moj napredek</a>
      ${!uc && !ut ? '<button type="button" class="gumb gumb-svetel" id="dPrijava">🔐 Prijava</button>' : ''}
    </div>
    ${!uc && !ut ? '<p class="drobno sredina">Brez prijave vadiš kot gost: napredek ostane samo na tej napravi.</p>' : ''}`;
  $('#dPrijava')?.addEventListener('click', () => racun.odpri());
  // napake: samo iz shranjenega stanja (besed ni treba nalagati)
  const n = Object.keys(st.stanje().words).filter(k => st.jeNapaka(k)).length;
  const box = $('#dNapake');
  if (box && n) box.innerHTML = `<a class="pasica pasica-napake" href="#/napake"><span>🔁</span>
    <div><b>Ponovi svoje napake</b><small>${n} ${n === 1 ? 'beseda čaka' : n === 2 ? 'besedi čakata' : n < 5 ? 'besede čakajo' : 'besed čaka'} nate</small></div><span class="puscica">➜</span></a>`;
}

// ── Razred (skupina tem) ──
// Deli iste teme so ena ploščica (podatki.zdruziTeme). Kjer so Uniti iz učbenika, so zgoraj,
// ostale teme so v zložljivi »Knjižnici besed« (privzeto zaprta; stanje v brskalniku).
const K_KNJIZNICA = id => 'anki_knjiznica_' + id;
const ploscica = (n, i) => `
      <a class="enota" href="#/e/${encodeURIComponent(n.id)}" style="--barva:${BARVE_ENOT[i % BARVE_ENOT.length]}">
        <span class="enota-emoji">${esc(n.emoji)}</span>
        <span class="enota-ime">${esc(n.ime)}</span>
        <span class="enota-st">${n.stevilo} besed${n.jeTema ? ` · ${n.deli.length} deli` : ''}</span>
        <span class="trak" data-trak="${esc(n.id)}"><i class="znam"></i><i class="ucim"></i></span>
        <span class="enota-znam" data-znam="${esc(n.id)}">&nbsp;</span>
      </a>`;
async function razred(id) {
  const g = podatki.skupina(id);
  if (!g) { location.hash = '#/'; return; }
  const uniti = g.teme.filter(n => podatki.unitOd(n.ime) || (n.jeTema && /^Unit \d+$/.test(n.ime)));
  const ostale = [...g.teme.filter(n => !uniti.includes(n)), ...(g.vse ? [g.vse] : [])];
  const odprta = localStorage.getItem(K_KNJIZNICA(id)) === '1';
  app.innerHTML = `
    <div class="naslov-vrstica"><a class="gumb-krog" href="#/" aria-label="Nazaj">⬅️</a><h1>${esc(g.emoji)} ${esc(g.ime)}</h1></div>
    ${uniti.length ? `
    <h2 class="podnaslov">📘 Učbenik</h2>
    <div class="enote">${uniti.map(ploscica).join('')}</div>
    <details class="knjiznica"${odprta ? ' open' : ''}>
      <summary class="podnaslov">📚 Knjižnica besed <span class="stevec">${ostale.length}</span><span class="tiho knjiznica-opis">vse teme razreda za vajo in ponavljanje</span></summary>
      <div class="enote">${ostale.map((n, i) => ploscica(n, i + uniti.length)).join('')}</div>
    </details>` : `
    <h2 class="podnaslov">Izberi temo</h2>
    <div class="enote">${ostale.map(ploscica).join('')}</div>`}`;
  $('.knjiznica', app)?.addEventListener('toggle', e => localStorage.setItem(K_KNJIZNICA(id), e.target.open ? '1' : '0'));
  for (const n of [...uniti, ...ostale]) {
    const z = st.znanje(brezPodvojenih(await podatki.besede(n.id)));
    const t = app.querySelector(`[data-trak="${CSS.escape(n.id)}"]`);
    if (!t) return;   // medtem je odprl drug zaslon
    t.querySelector('.znam').style.width = (z.znam / z.vse * 100) + '%';
    t.querySelector('.ucim').style.width = (z.ucim / z.vse * 100) + '%';
    app.querySelector(`[data-znam="${CSS.escape(n.id)}"]`).textContent = z.znam || z.ucim ? `🧠 ${z.znam} · 🌱 ${z.ucim}` : 'še nič vaje';
  }
}

// ── Enota ──
async function enota(id) {
  const n = podatki.nabor(id);
  if (!n) { location.hash = '#/'; return; }
  const vse = brezPodvojenih(await podatki.besede(id));
  const z = st.znanje(vse);
  const stNapak = napake(vse).length;
  const imaSlike = krog.steviloSlik(vse) >= 4;
  const v = vrste();
  app.innerHTML = `
    <div class="naslov-vrstica"><a class="gumb-krog" href="${n.tema ? `#/e/${encodeURIComponent(n.tema)}` : `#/r/${encodeURIComponent(n.skupina)}`}" aria-label="Nazaj">⬅️</a><h1>${esc(n.emoji)} ${esc(n.ime)}</h1></div>
    ${n.jeTema || n.tema ? `<div class="vrste deli-teme"><span class="tiho">Deli:</span>${[podatki.nabor(n.tema || n.id), ...(podatki.nabor(n.tema || n.id).deli.map(podatki.nabor))].map(d =>
      `<a class="cip${d.id === n.id ? ' vklop' : ''}" href="#/e/${encodeURIComponent(d.id)}">${d.jeTema ? `Vse (${d.stevilo})` : `${esc(d.del)} (${d.stevilo})`}</a>`).join('')}</div>` : ''}
    <div class="ploskev znanje">
      <div class="trak velik"><i class="znam" style="width:${z.znam / z.vse * 100}%"></i><i class="ucim" style="width:${z.ucim / z.vse * 100}%"></i></div>
      <div class="legenda"><span><i class="pika znam"></i>🧠 Znam <b>${z.znam}</b></span><span><i class="pika ucim"></i>🌱 Učim se <b>${z.ucim}</b></span><span><i class="pika novo"></i>✨ Novo <b>${z.novo}</b></span></div>
    </div>
    <h2 class="podnaslov">Kaj bomo delali?</h2>
    <div class="nacini">${NACINI.filter(m => m.id !== 'napake' || stNapak).filter(m => !m.govor || imaGovor()).filter(m => !m.slike || imaSlike).map(m => `
      <a class="nacin" href="#/e/${encodeURIComponent(id)}/${m.id}" style="--barva:${m.barva}">
        <span class="nacin-ikona">${m.ikona}</span>
        <span class="nacin-ime">${m.ime}${m.id === 'napake' ? ` <span class="stevec">${stNapak}</span>` : ''}</span>
        <span class="nacin-opis">${m.opis}</span>
      </a>`).join('')}
    </div>
    <div class="vrste">
      <span class="tiho">Vadi:</span>
      ${VRSTE.map(x => `<button type="button" class="cip${v.includes(x.id) ? ' vklop' : ''}" data-vrsta="${x.id}">${v.includes(x.id) ? '✓ ' : ''}${x.ime}</button>`).join('')}
    </div>`;
  $$('[data-vrsta]', app).forEach(g => g.addEventListener('click', () => {
    let nv = vrste();
    nv = nv.includes(g.dataset.vrsta) ? nv.filter(x => x !== g.dataset.vrsta) : [...nv, g.dataset.vrsta];
    if (!nv.length) return;
    localStorage.setItem(K_VRSTE, JSON.stringify(nv));
    enota(id);
  }));
}

// ── Igra ──
async function igra(id, nacinId) {
  const m = NACINI.find(x => x.id === nacinId);
  const vseMistakes = id === '*';
  const n = vseMistakes ? { id: '*', ime: 'Vse enote', emoji: '🔁' } : podatki.nabor(id);
  if (!m || !n) { location.hash = '#/'; return; }
  // napačni odgovori iz istega razreda; pri »Moje napake« iz vseh
  const zaloga = vseMistakes ? await pool() : await podatki.besedeSkupine(n.skupina);
  const besede = vseMistakes ? POOL : await podatki.besede(id);
  const nazajHref = vseMistakes ? '#/' : `#/e/${encodeURIComponent(id)}`;
  app.innerHTML = `
    <div class="naslov-vrstica"><a class="gumb-krog" href="${nazajHref}" aria-label="Nazaj">⬅️</a>
      <h1>${m.ikona} ${esc(m.ime)} <small>${esc(n.ime)}</small></h1></div>
    <div class="ploskev igralna" id="igra"></div>`;
  const el = $('#igra');
  const zazeni = () => {
    if (pocisti) pocisti();
    pocisti = m.modul.zazeni(el, {
      nacin: m.id, nabor: n, pool: zaloga,
      besede: m.id === 'napake' ? besede : filtriraj(besede),
      nazaj: () => { location.hash = nazajHref; },
      znova: zazeni,
      pojdi: nov => { location.hash = vseMistakes ? '#/napake' : `#/e/${encodeURIComponent(id)}/${nov}`; },
    }) || null;
    window.scrollTo(0, 0);
  };
  zazeni();
}

// ── Moj napredek ──
async function napredek() {
  await pool();
  const s = st.stanje(), r = dz.rang(s.score), nasl = dz.naslednjiRang(s.score);
  const uc = racun.getUcenec();
  const vseNapake = napake(brezPodvojenih(POOL));
  const enote = [];
  for (const g of podatki.skupine()) enote.push({ n: g, z: st.znanje(brezPodvojenih(await podatki.besedeSkupine(g.id))) });
  const procent = nasl ? Math.round((s.score - r.od) / (nasl.od - r.od) * 100) : 100;
  app.innerHTML = `
    <div class="naslov-vrstica"><a class="gumb-krog" href="#/" aria-label="Domov">⬅️</a><h1>📊 Moj napredek</h1></div>
    ${!uc ? '<p class="pasica pasica-info">👤 Vadiš kot gost: napredek je shranjen samo na tej napravi. <button type="button" class="povezava" id="nPrijava">Prijava</button></p>' : ''}
    <div class="statistika">
      <div class="ploskev stat">${medalja(r.barva, 56)}<div><b>${s.score}</b><small>${esc(r.ime)}</small>
        ${nasl ? `<div class="trak"><i class="znam" style="width:${procent}%"></i></div><small>še ${nasl.od - s.score} do: ${esc(nasl.ime)}</small>` : ''}</div></div>
      <div class="ploskev stat"><span class="stat-ikona">🔥</span><div><b>${st.nizDni()}</b><small>dni zapored · rekord ${s.streak.max || 0}</small></div></div>
      <div class="ploskev stat"><span class="stat-ikona">🧠</span><div><b>${st.steviloZnanih()}</b><small>besed znaš</small></div></div>
    </div>
    <h2 class="podnaslov">Razredi</h2>
    <div class="ploskev">${enote.map(({ n, z }) => `
      <a class="vrstica-enote" href="#/r/${encodeURIComponent(n.id)}"><span>${esc(n.emoji)} ${esc(n.ime)}</span>
        <span class="trak"><i class="znam" style="width:${z.znam / z.vse * 100}%"></i><i class="ucim" style="width:${z.ucim / z.vse * 100}%"></i></span>
        <span class="tiho">${z.znam}/${z.vse}</span></a>`).join('')}
      <div class="legenda"><span><i class="pika znam"></i>Znam</span><span><i class="pika ucim"></i>Učim se</span><span><i class="pika novo"></i>Novo</span></div>
    </div>
    <h2 class="podnaslov">🔁 Besede za vajo <span class="stevec">${vseNapake.length}</span></h2>
    <div class="ploskev">${vseNapake.length ? `
      <ul class="seznam-besed">${vseNapake.slice(0, 40).map(b => `<li><button type="button" class="gumb-zvok majhen" data-en="${esc(b.en)}" aria-label="Poslušaj">🔊</button>
        <b>${esc(b.en)}</b> <span class="tiho">= ${esc(b.sl)}</span></li>`).join('')}</ul>
      ${vseNapake.length > 40 ? `<p class="tiho">… in še ${vseNapake.length - 40}</p>` : ''}
      <a class="gumb gumb-napake" href="#/napake">🔁 Vadi napake zdaj</a>`
      : '<p class="tiho">Ni napak. 🎉 Besede, ki jih zgrešiš, se zberejo tukaj in izginejo, ko jih 3-krat zapored veš.</p>'}
    </div>
    <h2 class="podnaslov" id="dosezki">🏅 Dosežki <span class="stevec">${s.achievements.filter(a => dz.DOSEZKI.some(d => d.id === a)).length}/${dz.DOSEZKI.length}</span></h2>
    <div class="dosezki">${dz.DOSEZKI.map(d => {
      const ima = s.achievements.includes(d.id);
      return `<div class="dosezek${ima ? '' : ' zaklenjen'}" title="${esc(d.opis)}"><span class="dosezek-ikona">${ima ? d.ikona : '🔒'}</span><b>${esc(d.ime)}</b><small>${esc(d.opis)}</small></div>`;
    }).join('')}</div>`;
  $('#nPrijava')?.addEventListener('click', () => racun.odpri());
  $$('[data-en]', app).forEach(g => g.addEventListener('click', () => govori(g.dataset.en)));
}

// ── Usmerjanje ──
async function pot() {
  if (pocisti) { pocisti(); pocisti = null; }
  racun.zapri();
  const deli = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  document.body.dataset.zaslon = deli[0] || 'domov';
  try {
    if (deli[0] === 'e' && deli[1] && deli[2]) await igra(deli[1], deli[2]);
    else if (deli[0] === 'e' && deli[1]) await enota(deli[1]);
    else if (deli[0] === 'r' && deli[1]) await razred(deli[1]);
    else if (deli[0] === 'napake') await igra('*', 'napake');
    else if (deli[0] === 'napredek') await napredek();
    else if (deli[0] === 'ucitelj') { await pool(); await ucitelj.izris(app, { nabori: NABORI, pool: POOL }); }
    else domov();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="prazno"><div class="prazno-ikona">😢</div><p>Nekaj je šlo narobe pri nalaganju. Osveži stran.</p></div>`;
  }
  window.scrollTo(0, 0);
}

// ── Zagon ──
racun.preklop();        // pred prvim branjem stanja (gost / učenec)
st.nalozi();
racun.zazeni();
st.naSpremembo(glava);
racun.naSpremembo(glava);
$('#gRacun').addEventListener('click', () => racun.odpri());
$('#gZvok').addEventListener('click', () => { nastaviTiho(!jeTiho()); glava(); });
glava();
try {
  NABORI = await podatki.nabori();
} catch (e) {
  app.innerHTML = `<div class="prazno"><div class="prazno-ikona">📡</div><p>Ne morem naložiti besed. Preveri povezavo in osveži stran.</p></div>`;
  throw e;
}
window.addEventListener('hashchange', pot);
pot();
