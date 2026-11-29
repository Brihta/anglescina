// Tekma s časom: zberi dovolj točk, preden poteče čas. Pet ravni (medalje).
// Napačen odgovor: −1 točka in niz se začne znova. Ura začne teči ob prvem odgovoru.
import * as st from '../stanje.js';
import * as dz from '../dosezki.js';
import { izrisIzbire, mnozilnik } from './krog.js';
import { izberi, brezPodvojenih } from '../izbira.js';
import { $, casStr, medalja, konfeti, esc } from '../ui.js';
import { zvok } from '../zvok.js';

const RAVNI = [
  { ime: 'Lesena',   cas: 90,  cilj: 30,  barva: '#b07b4a' },
  { ime: 'Železna',  cas: 80,  cilj: 55,  barva: '#9aa3ad' },
  { ime: 'Bronasta', cas: 90,  cilj: 100, barva: '#d08a3c' },
  { ime: 'Srebrna',  cas: 120, cilj: 180, barva: '#c9d3de' },
  { ime: 'Zlata',    cas: 150, cilj: 290, barva: '#f5c242' },
];

export function zazeni(el, ctx) {
  const vir = brezPodvojenih(ctx.besede);
  let raven = 0, ura = null, casovnik = null, aktivno = null;
  const pocisti = () => { clearInterval(ura); clearTimeout(casovnik); document.removeEventListener('keydown', tipke); };
  const tipke = e => { if (aktivno) aktivno.tipka(e.key); };
  document.addEventListener('keydown', tipke);

  if (vir.length < 4) { el.innerHTML = `<div class="prazno"><div class="prazno-ikona">😕</div><p>Premalo besed za tekmo.</p></div>`; return pocisti; }

  function uvod() {
    pocisti(); document.addEventListener('keydown', tipke);
    const r = RAVNI[raven];
    el.innerHTML = `<div class="rezultat">
      ${medalja(r.barva, 84)}
      <h2>${r.ime} raven</h2>
      <p class="rezultat-stevilke">Zberi <b>${r.cilj}</b> točk v <b>${casStr(r.cas)}</b></p>
      <p class="tiho">Pravilno: +1 (niz 5: ×2, niz 10: ×3). Napačno: −1.<br>Ura začne teči ob prvem odgovoru.</p>
      <div class="ravni">${RAVNI.map((x, i) => `<span class="${i < raven ? 'opravljena' : i === raven ? 'zdaj' : ''}" title="${x.ime}">${medalja(x.barva, 30)}</span>`).join('')}</div>
      <div class="rezultat-gumbi"><button type="button" class="gumb gumb-svetel" data-nazaj>⬅️ Nazaj</button>
      <button type="button" class="gumb gumb-glavni" data-start>▶️ Začni</button></div></div>`;
    $('[data-nazaj]', el).addEventListener('click', ctx.nazaj);
    $('[data-start]', el).addEventListener('click', igra);
  }

  function igra() {
    const r = RAVNI[raven];
    let ostane = r.cas, tocke = 0, niz = 0, tece = false, kup = [], konecIgre = false;
    el.innerHTML = `<div class="igra">
      <div class="igra-vrh tekma-vrh">
        <span class="znacka">${medalja(r.barva, 22)} ${r.ime}</span>
        <span class="ura" id="tUra">⏱️ ${casStr(ostane)}</span>
        <span class="znacka">⭐ <b id="tTocke">0</b> / ${r.cilj}</span>
      </div>
      <div class="napredek-trak"><i id="tTrak"></i></div>
      <div id="tVpr" class="vpr"></div>
      <div id="tNiz" class="tekma-niz" aria-live="polite"></div>
    </div>`;
    const vpr = $('#tVpr', el);
    const naslednje = () => {
      if (konecIgre) return;
      if (!kup.length) kup = izberi(vir, vir.length);
      const b = kup.pop();
      aktivno = izrisIzbire(vpr, b, ctx.pool, 'izbira', ok => odgovor(b, ok));
    };
    const posodobi = () => {
      $('#tTocke', el).textContent = tocke;
      $('#tTrak', el).style.width = Math.min(100, tocke / r.cilj * 100) + '%';
      $('#tNiz', el).textContent = niz >= 3 ? `🔥 ${niz} zapored${mnozilnik(niz) > 1 ? ' · ×' + mnozilnik(niz) : ''}` : '';
    };
    function odgovor(b, ok) {
      if (!tece) {
        tece = true;
        ura = setInterval(() => {
          ostane--;
          const u = $('#tUra', el);
          if (u) { u.textContent = '⏱️ ' + casStr(Math.max(ostane, 0)); u.classList.toggle('malo', ostane <= 10); }
          if (ostane <= 0) { clearInterval(ura); konecIgre = true; clearTimeout(casovnik); konec(tocke); }
        }, 1000);
      }
      const prej = st.stanje().score;
      st.zabelezi(b, ok);
      if (ok) { niz++; tocke += mnozilnik(niz); st.dodajTocke(mnozilnik(niz)); zvok.prav(); }
      else { niz = 0; tocke = Math.max(0, tocke - 1); zvok.narobe(); }
      dz.preveri({ niz }); dz.preveriRang(prej, st.stanje().score);
      posodobi();
      casovnik = setTimeout(naslednje, ok ? 450 : 1400);
    }
    naslednje();
  }

  function konec(tocke) {
    aktivno = null;
    const r = RAVNI[raven], uspeh = tocke >= r.cilj;
    const zadnja = raven === RAVNI.length - 1;
    if (uspeh) { zvok.zmaga(); konfeti(); if (zadnja) dz.preveri({ tekmaZlato: true }); } else zvok.narobe();
    el.innerHTML = `<div class="rezultat">
      ${medalja(r.barva, 84)}
      <h2>${uspeh ? (zadnja ? '🏆 Prvak!' : '⭐ Raven opravljena!') : '⏰ Čas je potekel'}</h2>
      <p class="rezultat-stevilke"><b>${tocke}</b> točk · cilj ${r.cilj}</p>
      <p class="tiho">${uspeh ? (zadnja ? 'Premagal/-a si vse ravni!' : `Naslednja: <b>${esc(RAVNI[raven + 1].ime)}</b> raven`) : `Manjkalo je ${r.cilj - tocke} točk. Poskusi znova! 💪`}</p>
      <div class="rezultat-gumbi">
        <button type="button" class="gumb gumb-svetel" data-nazaj>⬅️ Nazaj</button>
        ${uspeh && !zadnja ? '<button type="button" class="gumb gumb-glavni" data-naprej>Naprej ➜</button>'
          : `<button type="button" class="gumb gumb-glavni" data-znova>${uspeh ? '🔄 Od začetka' : '↺ Poskusi znova'}</button>`}
      </div></div>`;
    $('[data-nazaj]', el).addEventListener('click', ctx.nazaj);
    $('[data-naprej]', el)?.addEventListener('click', () => { raven++; uvod(); });
    $('[data-znova]', el)?.addEventListener('click', () => { if (uspeh) raven = 0; uvod(); });
  }

  uvod();
  return pocisti;
}
