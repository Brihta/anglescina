// Kartice: spoznavanje besed. Obrni kartico, poslušaj, označi »Znam« ali »Še vadim«.
// Runda ima do 10 kartic (nove in nepoznane najprej); ko so vse ocenjene, pride konec runde.
// Besede s sliko (emoji iz besede/slike.txt) jo imajo na obeh straneh kartice.
import * as st from '../stanje.js';
import { izberi, utez, brezPodvojenih } from '../izbira.js';
import { esc, $, $$, prviDel, konfeti } from '../ui.js';
import { govori, imaGovor, zvok } from '../zvok.js';

export function zazeni(el, ctx) {
  const vse = brezPodvojenih(ctx.besede);
  // nove in nepoznane najprej, znane na konec; runda do RUNDA kartic
  const RUNDA = 10;
  const kup = izberi(vse, Math.min(RUNDA, vse.length), { utezi: b => utez(b) * (b.type === 'sentence' ? 0.35 : 1) });
  let i = 0, obrnjena = false, smerEn = false, zx = 0, koncano = false;
  const znam = new Set(), vadim = new Set();

  if (!kup.length) {
    el.innerHTML = `<div class="prazno"><div class="prazno-ikona">😕</div><p>Ni besed za izbrane vrste.</p></div>`;
    return () => {};
  }

  el.innerHTML = `<div class="kartice">
      <div class="kartice-vrh">
        <span class="tiho" id="kSt"></span>
        <label class="stikalo"><input type="checkbox" id="kSmer"> Najprej angleško</label>
      </div>
      <div class="kartica-ovoj">
        <button type="button" class="kartica" id="kKartica" aria-label="Obrni kartico">
          <span class="kartica-notranje">
            <span class="kartica-stran spredaj"><span class="kartica-jezik" id="kJ1"></span><span class="kartica-slika" id="kS1" aria-hidden="true"></span><span class="kartica-besedilo" id="kB1"></span><span class="kartica-namig">👆 tapni za obrat</span></span>
            <span class="kartica-stran zadaj"><span class="kartica-jezik" id="kJ2"></span><span class="kartica-slika" id="kS2" aria-hidden="true"></span><span class="kartica-besedilo" id="kB2"></span><span class="kartica-namig" id="kStopnja"></span></span>
          </span>
        </button>
      </div>
      <div class="kartice-gumbi">
        <button type="button" class="gumb gumb-krog" id="kNazaj" aria-label="Prejšnja">⬅️</button>
        ${imaGovor() ? '<button type="button" class="gumb gumb-svetel" id="kGovori">🔊 Poslušaj</button>' : ''}
        <button type="button" class="gumb gumb-krog" id="kNaprej" aria-label="Naslednja">➡️</button>
      </div>
      <div class="kartice-ocena" id="kOcena">
        <button type="button" class="gumb gumb-vadim" id="kVadim">🤔 Še vadim</button>
        <button type="button" class="gumb gumb-znam" id="kZnam">✅ Znam</button>
      </div>
      <p class="drobno sredina">Puščici ← → listata, preslednica obrne kartico.</p>
    </div>`;

  const kartica = $('#kKartica', el);
  function izris() {
    const b = kup[i];
    obrnjena = false;
    kartica.classList.remove('obrnjena');
    const [a, c] = smerEn ? [['EN', b.en], ['SLO', b.sl]] : [['SLO', b.sl], ['EN', b.en]];
    $('#kJ1', el).textContent = a[0]; $('#kB1', el).textContent = a[1];
    $('#kJ2', el).textContent = c[0]; $('#kB2', el).textContent = c[1];
    $('#kS1', el).textContent = b.slika || ''; $('#kS2', el).textContent = b.slika || '';
    kartica.classList.toggle('s-sliko', !!b.slika);
    kartica.classList.toggle('dolga', Math.max(b.en.length, b.sl.length) > 40);
    const s = st.stopnja(b.key);
    $('#kStopnja', el).textContent = s === 'znam' ? '🧠 To besedo znaš' : s === 'ucim' ? '🌱 To besedo se učiš' : '✨ Nova beseda';
    $('#kSt', el).textContent = `${i + 1} / ${kup.length} · ✅ ${znam.size} · 🤔 ${vadim.size}`;
    if (smerEn) setTimeout(() => govori(b.en), 200);
  }
  function obrni() {
    obrnjena = !obrnjena;
    kartica.classList.toggle('obrnjena', obrnjena);
    if (obrnjena && !smerEn) govori(kup[i].en);
  }
  const premik = d => { i = (i + d + kup.length) % kup.length; izris(); };
  function oceni(z) {
    const b = kup[i];
    st.samoocena(b, z);
    (z ? znam : vadim).add(b.key); (z ? vadim : znam).delete(b.key);
    z ? zvok.prav() : zvok.klik();
    if (znam.size + vadim.size >= kup.length) { konec(); return; }
    // naslednja še neocenjena kartica
    for (let k = 1; k <= kup.length; k++) {
      const j = (i + k) % kup.length;
      if (!znam.has(kup[j].key) && !vadim.has(kup[j].key)) { i = j; break; }
    }
    izris();
  }

  function konec() {
    koncano = true;
    const vseZnam = znam.size === kup.length;
    if (vseZnam) { zvok.zmaga(); konfeti(); }
    const seVadim = kup.filter(b => vadim.has(b.key));
    el.innerHTML = `<div class="rezultat">
      <div class="prazno-ikona">${vseZnam ? '🏆' : '🃏'}</div>
      <h2>${vseZnam ? 'Vse znaš! 🎉' : 'Runda končana! 👍'}</h2>
      <p class="rezultat-stevilke">✅ Znam <b>${znam.size}</b> · 🤔 Še vadim <b>${vadim.size}</b></p>
      ${seVadim.length ? `<div class="rezultat-vadi"><h3>Te besede še vadi:</h3>
        <ul>${seVadim.map(b => `<li><button type="button" class="gumb-zvok majhen" data-en="${esc(b.en)}" aria-label="Poslušaj">🔊</button>
          ${b.slika ? `<span class="beseda-slika">${esc(b.slika)}</span> ` : ''}<b>${esc(b.en)}</b> <span class="tiho">= ${esc(b.sl)}</span></li>`).join('')}</ul></div>` : ''}
      <p class="tiho">Ali res znaš? Preveri se v kvizu: šele tam beseda postane »znam«.</p>
      <div class="rezultat-gumbi">
        <button type="button" class="gumb gumb-svetel" data-nazaj>⬅️ Nazaj</button>
        <button type="button" class="gumb gumb-svetel" data-kviz>🎯 Preveri v kvizu</button>
        <button type="button" class="gumb gumb-glavni" data-znova>▶️ Še ${Math.min(RUNDA, vse.length)} kartic</button>
      </div></div>`;
    $$('[data-en]', el).forEach(g => g.addEventListener('click', () => govori(g.dataset.en)));
    $('[data-nazaj]', el).addEventListener('click', ctx.nazaj);
    $('[data-kviz]', el).addEventListener('click', () => ctx.pojdi('kviz'));
    $('[data-znova]', el).addEventListener('click', ctx.znova);
  }

  kartica.addEventListener('click', obrni);
  kartica.addEventListener('touchstart', e => { zx = e.changedTouches[0].clientX; }, { passive: true });
  kartica.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - zx; if (Math.abs(d) > 50) { e.preventDefault(); premik(d < 0 ? 1 : -1); } });
  $('#kNazaj', el).addEventListener('click', () => premik(-1));
  $('#kNaprej', el).addEventListener('click', () => premik(1));
  $('#kGovori', el)?.addEventListener('click', () => govori(kup[i].en));
  $('#kZnam', el).addEventListener('click', () => oceni(true));
  $('#kVadim', el).addEventListener('click', () => oceni(false));
  $('#kSmer', el).addEventListener('change', e => { smerEn = e.target.checked; izris(); });
  const tipke = e => {
    if (koncano || e.target.matches('input,select')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); premik(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); premik(1); }
    else if (e.key === ' ') { e.preventDefault(); obrni(); }
  };
  document.addEventListener('keydown', tipke);
  izris();
  return () => { document.removeEventListener('keydown', tipke); try { speechSynthesis.cancel(); } catch (e) {} };
}
