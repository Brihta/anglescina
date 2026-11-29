// Stanje učenca: točke, dnevni niz, dosežki, napredek po besedah.
// Hrani se v localStorage (ključi anki_*, isti kot v stari različici); prijavljenemu
// ga racun.js sinhronizira s strežnikom.
//
// Napredek besede (Leitnerjeve škatle): { attempts, correct, unitId, box, seen }
//   box 0..5: pravilen odgovor → box+1, napačen → 0.  box ≥ 3 pomeni »znam«.
//   »Moje napake«: beseda, ki jo je učenec že zgrešil in je še ne zna (box < 3).

const K = {
  score: 'anki_quiz_score', stats: 'anki_unit_stats', last: 'anki_last_date',
  count: 'anki_daily_streak', max: 'anki_max_streak', ach: 'anki_achievements',
};
export const ZNAM = 3;

let S = null;
const poslusalci = new Set();
export const naSpremembo = fn => { poslusalci.add(fn); return () => poslusalci.delete(fn); };
let racunHook = () => {};
export const nastaviRacunHook = fn => { racunHook = fn; };

const json = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (e) { return d; } };
const int = k => parseInt(localStorage.getItem(k) || '0') || 0;

export function nalozi() {
  const st = json(K.stats, {});
  const words = st._words || {};
  const units = {};
  Object.keys(st).forEach(k => { if (k !== '_words') units[k] = st[k]; });
  // stari zapisi brez škatle: oceni jo iz pravilnih/napačnih
  for (const w of Object.values(words)) {
    if (typeof w.box !== 'number') w.box = w.attempts > w.correct ? 0 : Math.min(w.correct || 0, 2);
  }
  S = {
    score: int(K.score),
    streak: { last: localStorage.getItem(K.last) || null, count: int(K.count), max: int(K.max) },
    achievements: json(K.ach, []),
    units, words,
  };
  return S;
}

function shrani(obvesti = true) {
  try {
    localStorage.setItem(K.score, String(S.score));
    if (S.streak.last) localStorage.setItem(K.last, S.streak.last); else localStorage.removeItem(K.last);
    localStorage.setItem(K.count, String(S.streak.count || 0));
    localStorage.setItem(K.max, String(S.streak.max || 0));
    localStorage.setItem(K.ach, JSON.stringify(S.achievements));
    localStorage.setItem(K.stats, JSON.stringify(Object.assign({}, S.units, { _words: S.words })));
  } catch (e) {}
  if (obvesti) { racunHook(); poslusalci.forEach(fn => { try { fn(S); } catch (e) {} }); }
}

export const stanje = () => S || nalozi();
export const izvozi = () => JSON.parse(JSON.stringify(stanje()));

// Združi stanje s strežnika z lokalnim (večja vrednost zmaga; škatla iz novejšega zapisa).
export function zdruzi(srv) {
  const s = stanje();
  if (!srv || typeof srv !== 'object') return;
  s.score = Math.max(s.score || 0, srv.score || 0);
  const a = s.streak || {}, b = srv.streak || {};
  const novejsi = (b.last || '') > (a.last || '') || ((b.last || '') === (a.last || '') && (b.count || 0) > (a.count || 0)) ? b : a;
  s.streak = { last: novejsi.last || null, count: novejsi.count || 0, max: Math.max(a.max || 0, b.max || 0, novejsi.count || 0) };
  s.achievements = [...new Set([...(s.achievements || []), ...(srv.achievements || [])])];
  for (const [k, v] of Object.entries(srv.units || {})) {
    const l = s.units[k] || { attempts: 0, correct: 0 };
    s.units[k] = { attempts: Math.max(l.attempts || 0, v.attempts || 0), correct: Math.max(l.correct || 0, v.correct || 0) };
  }
  for (const [k, v] of Object.entries(srv.words || {})) {
    const l = s.words[k];
    if (!l) { s.words[k] = { ...v, box: typeof v.box === 'number' ? v.box : (v.attempts > v.correct ? 0 : Math.min(v.correct || 0, 2)) }; continue; }
    const srvNovejsi = (v.seen || 0) > (l.seen || 0);
    s.words[k] = {
      attempts: Math.max(l.attempts || 0, v.attempts || 0),
      correct: Math.max(l.correct || 0, v.correct || 0),
      unitId: l.unitId || v.unitId,
      box: srvNovejsi && typeof v.box === 'number' ? v.box : l.box,
      seen: Math.max(l.seen || 0, v.seen || 0) || undefined,
    };
  }
  shrani(false);
  poslusalci.forEach(fn => { try { fn(S); } catch (e) {} });
}

// Zamenja vse (ob preklopu učenca, prijavi, odjavi).
export function zamenjaj(novo) {
  S = { score: 0, streak: { last: null, count: 0, max: 0 }, achievements: [], units: {}, words: {}, ...(novo || {}) };
  S.streak = S.streak || {};
  shrani(false);
  nalozi();
}

// ── Dnevni niz ──
const danes = () => new Date().toLocaleDateString('sv-SE');   // YYYY-MM-DD po lokalnem času
export function dnevnaVaja() {
  const s = stanje(), d = danes();
  if (s.streak.last === d) return false;
  const vceraj = new Date(Date.now() - 864e5).toLocaleDateString('sv-SE');
  s.streak.count = s.streak.last === vceraj ? (s.streak.count || 0) + 1 : 1;
  s.streak.max = Math.max(s.streak.max || 0, s.streak.count);
  s.streak.last = d;
  return true;
}
// Niz, ki ga pokažemo: če včeraj in danes ni bilo vaje, je 0.
export function nizDni() {
  const s = stanje().streak;
  const vceraj = new Date(Date.now() - 864e5).toLocaleDateString('sv-SE');
  return s.last === danes() || s.last === vceraj ? s.count || 0 : 0;
}

// ── Odgovori ──
// Vrne staro in novo škatlo (za sporočilo »Zdaj to besedo znaš!«).
export function zabelezi(beseda, pravilno, { stej = true } = {}) {
  const s = stanje();
  const w = s.words[beseda.key] || (s.words[beseda.key] = { attempts: 0, correct: 0, unitId: beseda.unit, box: 0 });
  const prej = w.box || 0;
  if (stej) {
    w.attempts++; if (pravilno) w.correct++;
    const u = s.units[beseda.unit] || (s.units[beseda.unit] = { attempts: 0, correct: 0 });
    u.attempts++; if (pravilno) u.correct++;
  }
  w.box = pravilno ? Math.min(prej + 1, 5) : 0;
  w.seen = Date.now();
  if (!w.unitId) w.unitId = beseda.unit;
  dnevnaVaja();
  shrani();
  return { prej, zdaj: w.box };
}

// Kartice: »Znam« / »Še ne«. Brez štetja odgovorov; s karticami beseda pride največ do škatle 2.
export function samoocena(beseda, znam) {
  const s = stanje();
  const w = s.words[beseda.key] || (s.words[beseda.key] = { attempts: 0, correct: 0, unitId: beseda.unit, box: 0 });
  w.box = znam ? Math.max(w.box || 0, Math.min((w.box || 0) + 1, 2)) : 0;
  w.seen = Date.now();
  shrani();
}

export function dodajTocke(n) {
  const s = stanje();
  s.score = Math.max(0, (s.score || 0) + n);
  shrani();
}

export function odkleni(id) {
  const s = stanje();
  if (s.achievements.includes(id)) return false;
  s.achievements.push(id);
  shrani();
  return true;
}

// ── Pogledi ──
export const zapis = key => stanje().words[key];
export const stopnja = key => { const w = zapis(key); return !w ? 'novo' : (w.box || 0) >= ZNAM ? 'znam' : 'ucim'; };
export const jeNapaka = key => { const w = zapis(key); return !!w && w.attempts > w.correct && (w.box || 0) < ZNAM; };

export function znanje(besede) {
  const r = { znam: 0, ucim: 0, novo: 0, vse: besede.length };
  for (const b of besede) r[stopnja(b.key)]++;
  return r;
}
export const steviloZnanih = () => Object.values(stanje().words).filter(w => (w.box || 0) >= ZNAM).length;
export const pravilnihSkupaj = () => Object.values(stanje().words).reduce((a, w) => a + (w.correct || 0), 0);
