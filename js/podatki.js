// Nabori besed: nabori.json (zgradi orodja/besede.py iz besede/*.txt).
// Beseda: { key, sl, en, type, unit, slika }. slika = emoji iz besede/slike.txt (ali prazno). key = slovenska beseda (tako je shranjena statistika).

let NABORI = null, SKUPINE = null;
const datoteke = new Map();   // url → Promise<array>

// english_words je imel id »all«, »Vse enote« pa »combined«: ohrani zaradi shranjene statistike.
const ID = id => (id === 'english_words' ? 'all' : id);

export async function nabori() {
  if (NABORI) return NABORI;
  const r = await fetch('nabori.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('nabori.json');
  let podatki = await r.json();
  if (Array.isArray(podatki)) podatki = { groups: [{ id: 'enote', name: 'Enote', emoji: '📘' }], sets: podatki };
  const sets = podatki.sets.map(n => ({ id: ID(n.id), ime: n.name, emoji: n.emoji || '📘', stevilo: n.count, url: n.url,
    vVseh: n.inAll, skupina: n.group || 'enote' }));
  SKUPINE = podatki.groups.map(g => {
    const clani = sets.filter(s => s.skupina === g.id);
    const vVseh = clani.filter(s => s.vVseh);
    // »Vse besede« skupine; stare enote ohranijo id »combined« (shranjena statistika)
    const vse = vVseh.length > 1 ? { id: g.id === 'enote' ? 'combined' : `vse-${g.id}`, ime: g.id === 'enote' ? 'Vse enote' : 'Vse besede',
      emoji: '🌈', stevilo: vVseh.reduce((a, s) => a + s.stevilo, 0), deli: vVseh.map(s => s.id), skupina: g.id } : null;
    const teme = zdruziTeme(g.id, clani);
    return { id: g.id, ime: g.name, emoji: g.emoji, nabori: [...vVseh, ...(vse ? [vse] : []), ...clani.filter(s => !s.vVseh)],
      teme, vse, stevilo: clani.reduce((a, s) => a + s.stevilo, 0), tem: teme.length };
  }).filter(g => g.nabori.length);
  NABORI = SKUPINE.flatMap(g => [...g.nabori, ...g.teme.filter(t => t.jeTema)]);
  return NABORI;
}

// Deli iste teme (»Oblačila 1«, »Oblačila 2«; »Unit 1: Telo (1/4)«; »Unit 1: Moja soba«, »Unit 1: Kaj zbiraš?«)
// gredo v eno ploščico. Ploščica je nabor z »deli«; vsak del ostane svoj nabor (statistika je po besedah).
const osnova = ime => ime.replace(/\s*\(\d+\/\d+\)$/, '').replace(/\s+\d+$/, '');
export const unitOd = ime => (String(ime).match(/^(Unit \d+)\s*:/) || [])[1];
function zdruziTeme(skupina, clani) {
  const po = new Map();
  for (const s of clani) {
    const k = unitOd(s.ime) || osnova(s.ime);
    if (!po.has(k)) po.set(k, []);
    po.get(k).push(s);
  }
  return [...po.entries()].map(([k, deli]) => {
    if (deli.length === 1) return deli[0];
    const enako = new Set(deli.map(d => osnova(d.ime))).size === 1;
    const id = 't-' + deli[0].id.replace(/-[^-]+$/, '');
    deli.forEach((d, i) => {
      d.tema = id;
      d.del = enako ? `Del ${i + 1}` : d.ime.replace(/^Unit \d+\s*:\s*/, '');
    });
    return { id, ime: enako ? osnova(deli[0].ime) : k, emoji: deli[0].emoji, stevilo: deli.reduce((a, d) => a + d.stevilo, 0),
      deli: deli.map(d => d.id), skupina, vVseh: false, jeTema: true };
  });
}

export const skupine = () => SKUPINE || [];
export const skupina = id => (SKUPINE || []).find(g => g.id === id);

// Vse besede ene skupine (napačni odgovori naj bodo iz istega razreda).
export async function besedeSkupine(id) {
  const g = skupina(id);
  if (!g) return [];
  const vsi = (await Promise.all(g.nabori.filter(n => !n.deli).map(n => besede(n.id)))).flat();
  return brezDvojnikov(vsi);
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
    type: x.type || vrsta(x.answer), unit: n.id, slika: x.pic || '',
  }));
}

// Vse besede vseh naborov (za napačne odgovore pri izbiri in za »Moje napake«).
export async function vse() {
  const sets = (await nabori()).filter(n => !n.deli);
  return brezDvojnikov((await Promise.all(sets.map(s => besede(s.id)))).flat());
}

function brezDvojnikov(vsi) {
  const videno = new Set();
  return vsi.filter(b => { const k = b.sl + '|' + b.en; if (videno.has(k)) return false; videno.add(k); return true; });
}
