// Izbira besed za krog in napačnih odgovorov.
import * as st from './stanje.js';
import { premesaj, prviDel } from './ui.js';

// Utež: napake največ, nove in »učim se« srednje, znane malo (a ne nikoli: ponavljanje).
export function utez(b) {
  const z = st.zapis(b.key);
  if (!z) return 3;
  if (z.attempts > z.correct && (z.box || 0) < st.ZNAM) return 6;
  return [4, 3, 2, 0.7, 0.4, 0.2][z.box || 0] ?? 0.2;
}

// Utežena izbira brez ponavljanja (Efraimidis–Spirakis).
export function izberi(besede, n, { utezi = utez } = {}) {
  return besede
    .map(b => ({ b, k: Math.pow(Math.random(), 1 / Math.max(utezi(b), 0.01)) }))
    .sort((a, c) => c.k - a.k)
    .slice(0, n)
    .map(x => x.b);
}

export const napake = besede => besede.filter(b => st.jeNapaka(b.key));

// Ena beseda za vsako slovensko obliko (»Vse enote« ima lahko isto besedo dvakrat).
export function brezPodvojenih(besede) {
  const v = new Set();
  return besede.filter(b => { const k = b.key.toLowerCase(); if (v.has(k)) return false; v.add(k); return true; });
}

// Napačni odgovori: iste vrste (beseda/zveza/poved), najprej iz iste enote, podobne dolžine.
// polje: 'en' ali 'sl' (kaj je na gumbih).
export function napacni(beseda, pool, polje, n = 3) {
  const pravi = beseda[polje].toLowerCase();
  const ok = b => b.en.toLowerCase() !== beseda.en.toLowerCase() && b.sl.toLowerCase() !== beseda.sl.toLowerCase()
    && b[polje].toLowerCase() !== pravi;
  const dolz = prviDel(beseda[polje]).length;
  const ocena = b => (b.unit === beseda.unit ? 0 : 2) + Math.min(Math.abs(prviDel(b[polje]).length - dolz) / 4, 2) + Math.random() * 1.5;
  const iste = premesaj(pool.filter(b => b.type === beseda.type && ok(b))).sort((a, c) => ocena(a) - ocena(c));
  const out = [], videno = new Set([pravi]);
  for (const b of [...iste, ...premesaj(pool.filter(ok))]) {
    const t = b[polje].toLowerCase();
    if (videno.has(t)) continue;
    videno.add(t); out.push(b[polje]);
    if (out.length === n) break;
  }
  return out;
}

// ── Črkovanje ──
export const norm = s => String(s || '').toLowerCase()
  .replace(/[’‘`´]/g, "'").replace(/[.!?,;:"„“”]/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();

// Vse sprejemljive oblike: »Mouse / Mice«, »cut (hair)« → cut, cut hair; »To jump« → jump.
export function oblike(en) {
  const out = new Set();
  const deli = [en, ...String(en).split('/')];
  for (const d of deli) {
    for (const x of [d, d.replace(/\(.*?\)/g, ' '), d.replace(/[()]/g, '')]) {
      const n = norm(x);
      if (!n) continue;
      out.add(n);
      if (n.startsWith('to ')) out.add(n.slice(3));
      if (/-/.test(x)) out.add(norm(x.replace(/-/g, '')));   // hard-working = hardworking
    }
  }
  return [...out];
}

function razdalja(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d[a.length][b.length];
}

// Vrne { ok, skoraj, cilj } — cilj je oblika, ki jo pokažemo (prvi del brez oklepaja).
export function preveriCrkovanje(vnos, en) {
  const v = norm(vnos);
  const vse = oblike(en);
  const cilj = prviDel(en).replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
  if (vse.includes(v)) return { ok: true, cilj };
  const najmanj = Math.min(...vse.map(o => razdalja(v, o)));
  return { ok: false, skoraj: v.length >= 3 && najmanj === 1, cilj };
}
