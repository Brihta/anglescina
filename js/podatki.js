// Nabori besed: nabori.json (zgradi orodja/besede.py iz besede/*.txt).
// Beseda: { key, sl, en, type, unit }. key = slovenska beseda (tako je shranjena statistika).

let NABORI = null;
const datoteke = new Map();   // url → Promise<array>

// english_words je imel id »all«, »Vse enote« pa »combined«: ohrani zaradi shranjene statistike.
const ID = id => (id === 'english_words' ? 'all' : id);

export async function nabori() {
  if (NABORI) return NABORI;
  const r = await fetch('nabori.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('nabori.json');
  const seznam = await r.json();
  const sets = seznam.map(n => ({ id: ID(n.id), ime: n.name, emoji: n.emoji || '📘', stevilo: n.count, url: n.url, vVseh: n.inAll }));
  const enote = sets.filter(s => s.vVseh);
  if (enote.length > 1) {
    sets.push({ id: 'combined', ime: 'Vse enote', emoji: '🌈', stevilo: enote.reduce((a, s) => a + s.stevilo, 0), deli: enote.map(s => s.id) });
  }
  // najprej enote (Unit 1, 2 …), nato »Vse enote« in ostali nabori
  NABORI = [...enote, ...sets.filter(s => s.deli), ...sets.filter(s => !s.vVseh && !s.deli)];
  return NABORI;
}

export const nabor = id => (NABORI || []).find(n => n.id === id);

function datoteka(url) {
  if (!datoteke.has(url)) {
    datoteke.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.json(); }));
  }
  return datoteke.get(url);
}

function vrsta(en) {
  const t = String(en || '').trim();
  if (/[.!?]$/.test(t)) return 'sentence';
  const n = t.split('/')[0].trim().split(/\s+/).length;
  return n === 1 ? 'word' : n >= 5 ? 'sentence' : 'phrase';
}

export async function besede(id) {
  const n = nabor(id);
  if (!n) return [];
  if (n.deli) return (await Promise.all(n.deli.map(besede))).flat();
  const items = await datoteka(n.url);
  return items.map(x => ({
    key: x.question, sl: x.question, en: x.answer,
    type: x.type || vrsta(x.answer), unit: n.id,
  }));
}

// Vse besede vseh naborov (za napačne odgovore pri izbiri in za »Moje napake«).
export async function vse() {
  const sets = (await nabori()).filter(n => !n.deli);
  const vsi = (await Promise.all(sets.map(s => besede(s.id)))).flat();
  const videno = new Set();
  return vsi.filter(b => { const k = b.sl + '|' + b.en; if (videno.has(k)) return false; videno.add(k); return true; });
}
