// Pregled razredov za učitelja (#/ucitelj).
import * as racun from './racun.js';
import { esc, $, prviDel } from './ui.js';
import * as podatki from './podatki.js';

const odstotek = (pr, odg) => (odg ? Math.round(pr / odg * 100) : null);
const barva = p => (p == null ? '' : p >= 80 ? 'dobro' : p >= 60 ? 'srednje' : 'slabo');
function kdaj(iso) {
  if (!iso) return '—';
  const d = new Date(iso), dni = Math.floor((Date.now() - d) / 864e5);
  return dni <= 0 ? 'danes' : dni === 1 ? 'včeraj' : dni < 7 ? `pred ${dni} dnevi` : d.toLocaleDateString('sl-SI', { day: 'numeric', month: 'numeric' });
}

export async function izris(el, { nabori, pool }) {
  const uc = racun.getUcitelj();
  if (!uc) {
    el.innerHTML = `<div class="prazno"><div class="prazno-ikona">👨‍🏫</div><h2>Pregled za učitelje</h2>
      <p>Prijavi se z učiteljskim računom (isti kot na Šoli).</p>
      <button type="button" class="gumb gumb-glavni" id="uPrijava">Prijava za učitelje</button></div>`;
    $('#uPrijava', el).addEventListener('click', () => racun.odpri('ucitelj'));
    return;
  }
  const imeEnote = id => (podatki.skupina(id) || nabori.find(n => n.id === id) || {}).ime || id;
  const imeTeme = id => { const n = nabori.find(x => x.id === id); if (!n) return id; const g = podatki.skupina(n.skupina); return g && g.id !== 'enote' ? `${g.ime}: ${n.ime}` : n.ime; };
  const angl = sl => (pool.find(b => b.sl === sl) || {}).en || '';
  el.innerHTML = `
    <div class="naslov-vrstica"><a class="gumb-krog" href="#/" aria-label="Domov">⬅️</a><h1>📊 Napredek razredov</h1></div>
    <div class="ploskev">
      <p class="tiho">Prijavljen kot <b>${esc(uc.username)}</b>. Šteje vaja prijavljenih učencev v kvizu, poslušanju, črkovanju, napakah in tekmi.
      »Znam« = besede, ki jih je učenec 3-krat zapored pravilno odgovoril.</p>
      <div class="vrstica"><select class="vnos izbira-razreda" id="uRazred"><option>Nalagam …</option></select>
      <button type="button" class="gumb gumb-svetel" id="uOdjava">Odjava</button></div>
      <div id="uVsebina"></div>
    </div>`;
  $('#uOdjava', el).addEventListener('click', racun.odjava);
  const sel = $('#uRazred', el), vs = $('#uVsebina', el);
  const r = await racun.razredi();
  if (!Array.isArray(r)) {
    sel.remove();
    vs.innerHTML = `<p class="napaka">${r === racun.NEDOSEGLJIVO ? 'Strežnik ni dosegljiv.' : 'Seja je potekla. Odjavi se in se prijavi znova.'}</p>`;
    return;
  }
  if (!r.length) { sel.remove(); vs.innerHTML = '<p class="tiho">Ni še nobenega učenca.</p>'; return; }
  sel.innerHTML = r.map(x => `<option value="${esc(x.razred)}">${esc(x.razred === 'OBISK' ? 'Obiskovalci' : x.razred)} · vadilo ${x.vadilo}/${x.ucencev}</option>`).join('');
  const shranjen = localStorage.getItem('anki_ucitelj_razred');
  if (shranjen && r.some(x => x.razred === shranjen)) sel.value = shranjen;
  else { const z = r.find(x => x.vadilo > 0); if (z) sel.value = z.razred; }

  const prikazi = async () => {
    localStorage.setItem('anki_ucitelj_razred', sel.value);
    vs.innerHTML = '<p class="tiho">Nalagam …</p>';
    const d = await racun.razred(sel.value);
    if (!d || d === racun.NEDOSEGLJIVO) { vs.innerHTML = '<p class="napaka">Ni podatkov (strežnik ali seja).</p>'; return; }
    // točnost po razredih (skupinah): teme iste skupine seštejemo, sicer bi bilo stolpcev preveč
    const skupinaOd = id => (nabori.find(n => n.id === id) || {}).skupina || id;
    const ucenci = (d.ucenci || []).map(u => {
      const po = {};
      for (const [id, x] of Object.entries(u.enote || {})) {
        const g = po[skupinaOd(id)] ||= { correct: 0, attempts: 0 };
        g.correct += x.correct || 0; g.attempts += x.attempts || 0;
      }
      return { ...u, enote: po };
    });
    const vrstniRed = podatki.skupine().map(g => g.id);
    const enote = [...new Set(ucenci.flatMap(u => Object.keys(u.enote)))]
      .sort((a, b) => (vrstniRed.indexOf(a) + 1 || 99) - (vrstniRed.indexOf(b) + 1 || 99) || a.localeCompare(b));
    const vadili = ucenci.filter(u => u.odgovorov > 0).length;
    const vrstice = ucenci.map(u => {
      const p = odstotek(u.pravilnih, u.odgovorov);
      return `<tr class="${u.odgovorov ? '' : 'nic'}">
        <td class="ucenec"><span>${esc(u.emoji || '🦉')}</span> ${esc(u.ime)}</td>
        <td class="st">${u.teden || '—'}</td>
        <td class="st">${u.odgovorov || '—'}</td>
        <td class="st"><span class="pil ${barva(p)}">${p == null ? '—' : p + ' %'}</span></td>
        <td class="st">${u.znanih ?? '—'}</td>
        ${enote.map(e => { const x = (u.enote || {})[e]; const q = x ? odstotek(x.correct, x.attempts) : null;
          return `<td class="st"><span class="pil ${barva(q)}" title="${x ? `${x.correct}/${x.attempts}` : ''}">${q == null ? '·' : q}</span></td>`; }).join('')}
        <td class="st">${u.dni || '—'}</td>
        <td class="st">${kdaj(u.zadnjic)}</td>
      </tr>`;
    }).join('');
    const tezke = (d.tezke || []).map(t => {
      const p = odstotek(t.pravilnih, t.odgovorov), en = angl(t.beseda);
      return `<li><span class="pil ${barva(p)}">${p} %</span> <b>${esc(en ? prviDel(en) : t.beseda)}</b>${en ? ` <span class="tiho">= ${esc(t.beseda)}</span>` : ''}
        <span class="tiho">· ${esc(imeTeme(t.enota))} · ${t.odgovorov} odg., ${t.ucencev} uč.</span></li>`;
    }).join('');
    vs.innerHTML = `
      <p class="tiho">Vadilo je <b>${vadili}</b> od ${ucenci.length} učencev.</p>
      <div class="tabela-ovoj"><table class="tabela">
        <thead><tr><th>Učenec</th><th title="Odgovorov v zadnjih 7 dneh">Ta teden</th><th>Skupaj</th><th>Točnost</th><th title="Besede, ki jih zna">Znam</th>
          ${enote.map(e => `<th title="Točnost v %">${esc(imeEnote(e))}</th>`).join('')}<th title="Dni z vajo">Dni</th><th>Zadnjič</th></tr></thead>
        <tbody>${vrstice}</tbody></table></div>
      <h3>🧗 Najtežje besede v razredu</h3>
      ${tezke ? `<ul class="tezke">${tezke}</ul>` : '<p class="tiho">Še premalo odgovorov (beseda pride na seznam po 3 odgovorih).</p>'}`;
  };
  sel.addEventListener('change', prikazi);
  prikazi();
}
