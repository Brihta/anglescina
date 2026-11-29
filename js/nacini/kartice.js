// Kartice: spoznavanje besed. Obrni kartico, poslušaj, označi »Znam« ali »Še vadim«.
import * as st from '../stanje.js';
import { izberi, utez, brezPodvojenih } from '../izbira.js';
import { esc, $, prviDel } from '../ui.js';
import { govori, imaGovor, zvok } from '../zvok.js';

export function zazeni(el, ctx) {
  const vse = brezPodvojenih(ctx.besede);
  // nove in nepoznane najprej, znane na konec
  const kup = izberi(vse, vse.length, { utezi: b => utez(b) * (b.type === 'sentence' ? 0.35 : 1) });
  let i = 0, obrnjena = false, smerEn = false, zx = 0;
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
            <span class="kartica-stran spredaj"><span class="kartica-jezik" id="kJ1"></span><span class="kartica-besedilo" id="kB1"></span><span class="kartica-namig">👆 tapni za obrat</span></span>
            <span class="kartica-stran zadaj"><span class="kartica-jezik" id="kJ2"></span><span class="kartica-besedilo" id="kB2"></span><span class="kartica-namig" id="kStopnja"></span></span>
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
    kartica.classList.toggle('dolga', Math.max(b.en.length, b.sl.length) > 40);
    const s = st.stopnja(b.key);
    $('#kStopnja', el).textContent = s === 'znam' ? '🧠 To besedo znaš' : s === 'ucim' ? '🌱 To besedo se učiš' : '✨ Nova beseda';
    $('#kSt', el).textContent = `${i + 1} / ${kup.length} · znam ${znam.size} · še vadim ${vadim.size}`;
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
    premik(1);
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
    if (e.target.matches('input,select')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); premik(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); premik(1); }
    else if (e.key === ' ') { e.preventDefault(); obrni(); }
  };
  document.addEventListener('keydown', tipke);
  izris();
  return () => { document.removeEventListener('keydown', tipke); try { speechSynthesis.cancel(); } catch (e) {} };
}
