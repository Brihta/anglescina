/* Prijava z Brihta računom, shranjevanje napredka, klici za učitelja.
 *
 * Računi so isti kot na Šoli in v Brihta-MAT. Vse strani so na brihta.github.io,
 * zato si delijo localStorage: kdor je prijavljen na Šoli, je prijavljen tudi tukaj.
 *   brihta_profile_v1  učenec {id, username, emoji, display_name}
 *   sola_ucitelj_v2    učitelj {seja, username, potece}
 *
 * Stanje igre (ključi anki_*) vedno pripada »lastniku« (anki_lastnik: id učenca ali '' za gosta).
 * Ob prijavi se gostovo stanje odloži v anki_gost_v1 in se ob odjavi vrne, da se otroci na
 * skupni napravi ne pomešajo. Baza: supabase_anglescina.sql.
 */
import * as st from './stanje.js';
import { esc } from './ui.js';

const SUPABASE = window.BRIHTA_SUPABASE_TEST   // samo za lokalni preizkus z lažnim strežnikom
  || { url: 'https://ldczgbajbarlgwqzcggh.supabase.co', key: 'sb_publishable_888IYcEb-nSmGO0d67hEwA_rBFuXnv8' };
export const NEDOSEGLJIVO = { nedosegljivo: true };
const K_UCENEC = 'brihta_profile_v1', K_UCITELJ = 'sola_ucitelj_v2';
const K_LASTNIK = 'anki_lastnik', K_GOST = 'anki_gost_v1';
const ZIVALI = ['🐘','🦁','🦊','🐊','🐬','🦉','🐸','🐢','🦒','🐧','🐝','🐙'];
const SOLA = 'https://brihta.github.io/sola/';

const ls = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  del: k => { try { localStorage.removeItem(k); } catch (e) {} },
};
const json = (k, d) => { try { return JSON.parse(ls.get(k) || 'null') ?? d; } catch (e) { return d; } };

export async function rpc(fn, params, keepalive) {
  try {
    const r = await fetch(`${SUPABASE.url}/rest/v1/rpc/${fn}`, {
      method: 'POST', keepalive: !!keepalive,
      headers: { apikey: SUPABASE.key, Authorization: `Bearer ${SUPABASE.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(params || {}),
    });
    if (r.status >= 500) return NEDOSEGLJIVO;
    if (!r.ok) return null;
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  } catch (e) { return NEDOSEGLJIVO; }
}

// ── Kdo je prijavljen ──
let ucenec = json(K_UCENEC, null);
if (!(ucenec && ucenec.id && ucenec.username)) ucenec = null;
let ucitelj = json(K_UCITELJ, null);
if (!(ucitelj && ucitelj.seja && ucitelj.username && new Date(ucitelj.potece) > new Date())) ucitelj = null;
export const getUcenec = () => ucenec;
export const getUcitelj = () => ucitelj;

// ── Preklop lastnika: pokliči PRED prvim branjem stanja ──
export function preklop() {
  const lastnik = ls.get(K_LASTNIK) || '';
  const zdaj = ucenec ? ucenec.id : '';
  if (lastnik === zdaj) return;
  if (lastnik === '') ls.set(K_GOST, JSON.stringify(st.nalozi()));      // gost → učenec: odloži gosta
  if (zdaj === '') st.zamenjaj(json(K_GOST, null));                      // učenec → gost: vrni gosta
  else st.zamenjaj(null);                                                // učenec: začni prazno, baza napolni
  ls.set(K_LASTNIK, zdaj);
}

// ── Sinhronizacija ──
let verzija = 0, poslana = -1, casovnik = null, vTeku = false;
let povezava = 'ok';
const poslusalci = new Set();
export const naSpremembo = fn => poslusalci.add(fn);
const obvesti = () => poslusalci.forEach(fn => { try { fn(); } catch (e) {} });
export const stanjePovezave = () => povezava;

function spremeba() {
  if (!ucenec) return;
  verzija++;
  clearTimeout(casovnik);
  casovnik = setTimeout(shrani, 2500);
}

export async function shrani(keepalive) {
  if (!ucenec || vTeku || poslana === verzija) return;
  vTeku = true;
  const v = verzija;
  const r = await rpc('ang_shrani', { p_student: ucenec.id, p_stanje: st.izvozi() }, keepalive);
  vTeku = false;
  if (r === NEDOSEGLJIVO || !r) {
    povezava = r === NEDOSEGLJIVO ? 'brez' : 'napaka';
    obvesti();
    clearTimeout(casovnik);
    casovnik = setTimeout(shrani, 20000);
    return;
  }
  const bilo = povezava;
  povezava = 'ok';
  poslana = v;
  st.zdruzi(r);                  // nikoli ne prepiši: združi (lokalni odgovori se ne izgubijo)
  if (verzija !== v) spremeba();
  if (bilo !== 'ok') obvesti();
}

export function zazeni() {
  st.nastaviRacunHook(spremeba);
  if (ucenec) { verzija++; shrani(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) shrani(true); });
  window.addEventListener('pagehide', () => shrani(true));
}

// ── Prijava / odjava ──
export async function prijavaUcenec(ime, geslo) {
  const r = await rpc('login_student', { p_username: ime, p_pin: geslo });
  if (r === NEDOSEGLJIVO) return 'Strežnik ni dosegljiv. Preveri povezavo.';
  if (!Array.isArray(r) || !r.length) return 'NAPACNO';
  ls.set(K_UCENEC, JSON.stringify({ id: r[0].id, username: r[0].username, emoji: r[0].emoji, display_name: r[0].display_name }));
  ls.del(K_UCITELJ);
  location.reload();
  return null;
}

export async function prijavaUcitelj(mail, geslo) {
  const r = await rpc('sola_ucitelj_prijava', { p_email: mail, p_password: geslo });
  if (r === NEDOSEGLJIVO) return 'Strežnik ni dosegljiv.';
  const x = Array.isArray(r) && r[0];
  if (!x || !x.seja) {
    return x && x.napaka === 'NEPOTRJEN' ? 'Račun še ni potrjen.'
      : x && x.napaka === 'ZAMENJAJ_GESLO' ? 'Najprej se prijavi v Brihta-MAT in zamenjaj začetno geslo.'
      : 'Napačen e-naslov ali geslo.';
  }
  ls.set(K_UCITELJ, JSON.stringify({ seja: x.seja, username: x.username, potece: x.potece }));
  ls.del(K_UCENEC);
  location.hash = '#/ucitelj';
  location.reload();
  return null;
}

export async function odjava() {
  if (ucenec) await shrani();
  if (ucitelj) await rpc('sola_ucitelj_odjava', { p_seja: ucitelj.seja });
  ls.del(K_UCENEC); ls.del(K_UCITELJ);
  location.hash = '#/';
  location.reload();
}

// ── Učitelj ──
export const razredi = () => rpc('ang_razredi', { p_seja: ucitelj.seja });
export const razred = r => rpc('ang_razred', { p_seja: ucitelj.seja, p_razred: r });

// ── Okna za prijavo ──
export function okno(html, { siroko = false } = {}) {
  zapri();
  const o = document.createElement('div');
  o.className = 'okno-ozadje'; o.id = 'okno';
  o.innerHTML = `<div class="okno${siroko ? ' siroko' : ''}" role="dialog" aria-modal="true">
    <button class="okno-x" type="button" aria-label="Zapri">✕</button>${html}</div>`;
  o.addEventListener('click', e => { if (e.target === o || e.target.closest('.okno-x')) zapri(); });
  document.body.appendChild(o);
  return o.querySelector('.okno');
}
export function zapri() { const o = document.getElementById('okno'); if (o) o.remove(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') zapri(); });

function izbiraZivali() {
  const el = document.createElement('div');
  let zap = [];
  el.innerHTML = `<div class="zivali-mesta"></div><div class="zivali">${ZIVALI.map((z, i) => `<button type="button" data-z="${i}" aria-label="${z}">${z}</button>`).join('')}</div>
    <div class="zivali-vrsta"><span class="zivali-kaj"></span><button type="button" class="povezava" data-pocisti>⌫ Počisti</button></div>`;
  const izris = () => {
    el.querySelector('.zivali-mesta').innerHTML = [0, 1, 2, 3].map(i => `<span class="${zap[i] != null ? 'polno' : ''}">${zap[i] != null ? ZIVALI[zap[i]] : ''}</span>`).join('');
    el.querySelector('.zivali-kaj').textContent = zap.length < 4 ? `Izberi še ${4 - zap.length}` : '✓ Geslo izbrano';
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-z]');
    if (b && zap.length < 4) { zap.push(+b.dataset.z); izris(); }
    if (e.target.closest('[data-pocisti]')) { zap = []; izris(); }
  });
  izris();
  return { el, geslo: () => zap.length === 4 ? zap.join(',') : null };
}

export function odpri(pogled) {
  if (!pogled && ucenec) return oknoUcenec();
  if (!pogled && ucitelj) { location.href = new URL('../#/ucitelj', import.meta.url).href; return; }   // deluje tudi z glagoli/
  if (pogled === 'ucitelj') return oknoPrijavaUcitelj();
  oknoPrijavaUcenec();
}

function oknoUcenec() {
  const box = okno(`
    <div class="okno-velik">${esc(ucenec.emoji || '🦉')}</div>
    <h2>${esc(ucenec.display_name || ucenec.username)}</h2>
    <p class="tiho">Prijavljen/-a kot <b>${esc(ucenec.username)}</b>. Tvoj napredek se shranjuje in ga vidiš na vsaki napravi.</p>
    ${povezava !== 'ok' ? '<p class="napaka">⚠️ Trenutno ni povezave. Vadiš lahko naprej, shranim, ko bo povezava.</p>' : ''}
    <a class="gumb gumb-svetel" href="${new URL('../#/napredek', import.meta.url).href}" id="oNapredek">📊 Moj napredek</a>
    <button class="gumb gumb-svetel" type="button" id="oOdjava">Odjava</button>
    <p class="drobno">Odjava te odjavi tudi na Šoli in v Brihta-MAT.</p>`);
  box.querySelector('#oNapredek').addEventListener('click', zapri);
  box.querySelector('#oOdjava').addEventListener('click', odjava);
}

function oknoPrijavaUcenec() {
  const box = okno(`
    <div class="okno-velik">🦉</div>
    <h2>Prijava</h2>
    <p class="tiho">Z istim računom kot na Šoli in v Brihta-MAT.</p>
    <label class="oznaka" for="oIme">Uporabniško ime</label>
    <input class="vnos" id="oIme" autocomplete="username" autocapitalize="none" spellcheck="false">
    <label class="oznaka">Geslo: poklikaj svoje 4 živali</label>
    <div id="oZivali"></div>
    <button class="gumb gumb-glavni" type="button" id="oOk">Prijava</button>
    <div class="napaka" id="oMsg"></div>
    <a class="povezava" href="${SOLA}" target="_blank" rel="noopener">✨ Še nimaš računa? Ustvari ga na Šoli</a>
    <button class="povezava" type="button" id="oUcitelj">👨‍🏫 Prijava za učitelje</button>`);
  const z = izbiraZivali(); box.querySelector('#oZivali').appendChild(z.el);
  box.querySelector('#oUcitelj').addEventListener('click', () => odpri('ucitelj'));
  const ok = box.querySelector('#oOk'), msg = box.querySelector('#oMsg');
  ok.addEventListener('click', async () => {
    const ime = box.querySelector('#oIme').value.trim().toLowerCase();
    if (!ime) return void (msg.textContent = 'Vpiši uporabniško ime.');
    if (!z.geslo()) return void (msg.textContent = 'Izberi vse 4 živali.');
    ok.disabled = true; ok.textContent = 'Preverjam …';
    const n = await prijavaUcenec(ime, z.geslo());
    ok.disabled = false; ok.textContent = 'Prijava';
    if (n === 'NAPACNO') msg.innerHTML = 'Napačno uporabniško ime ali geslo.<br>🙋 Si pozabil/-a geslo? <b>Povej učitelju</b>, ponastavi ti ga.';
    else if (n) msg.textContent = n;
  });
  setTimeout(() => box.querySelector('#oIme').focus(), 50);
}

function oknoPrijavaUcitelj() {
  const box = okno(`
    <div class="okno-velik">👨‍🏫</div>
    <h2>Prijava za učitelje</h2>
    <p class="tiho">Isti račun kot na Šoli. Učitelj vidi napredek razredov.</p>
    <label class="oznaka" for="oMail">E-naslov</label>
    <input class="vnos" id="oMail" type="email" autocomplete="username">
    <label class="oznaka" for="oPass">Geslo</label>
    <input class="vnos" id="oPass" type="password" autocomplete="current-password">
    <button class="gumb gumb-glavni" type="button" id="oOk">Prijava</button>
    <div class="napaka" id="oMsg"></div>
    <button class="povezava" type="button" id="oNazaj">← Prijava za učence</button>`);
  box.querySelector('#oNazaj').addEventListener('click', () => odpri('ucenec'));
  const ok = box.querySelector('#oOk'), msg = box.querySelector('#oMsg');
  ok.addEventListener('click', async () => {
    const mail = box.querySelector('#oMail').value.trim(), pass = box.querySelector('#oPass').value;
    if (!mail || !pass) return void (msg.textContent = 'Vpiši e-naslov in geslo.');
    ok.disabled = true; ok.textContent = 'Preverjam …';
    const n = await prijavaUcitelj(mail, pass);
    ok.disabled = false; ok.textContent = 'Prijava';
    if (n) msg.textContent = n;
  });
  setTimeout(() => box.querySelector('#oMail').focus(), 50);
}
