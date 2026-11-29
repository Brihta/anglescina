// Zvočni učinki (Web Audio, brez datotek) in izgovorjava (britanska angleščina).
import { prviDel } from './ui.js';

const K_TIHO = 'anki_tiho';
let ctx = null;
export const jeTiho = () => localStorage.getItem(K_TIHO) === '1';
export function nastaviTiho(v) { localStorage.setItem(K_TIHO, v ? '1' : '0'); if (v) try { speechSynthesis.cancel(); } catch (e) {} }

function ton({ f, f2, tip = 'sine', dur = 0.15, vol = 0.25, zamik = 0 }) {
  if (jeTiho()) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + zamik;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tip; o.connect(g); g.connect(ctx.destination);
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.linearRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur);
  } catch (e) {}
}

export const zvok = {
  prav()  { ton({ f: 800, f2: 1000, dur: 0.1 }); ton({ f: 1200, f2: 1600, dur: 0.2, vol: 0.18, zamik: 0.08 }); },
  narobe(){ ton({ f: 330, f2: 220, tip: 'triangle', dur: 0.22, vol: 0.22 }); },
  klik()  { ton({ f: 600, dur: 0.05, vol: 0.12 }); },
  zmaga() { [523, 659, 784, 1047, 1319].forEach((f, i) => ton({ f, f2: f * 1.02, dur: 0.28, vol: 0.22, zamik: i * 0.09 })); },
};

// ── Izgovorjava ──
let glas = null;
function izberiGlas() {
  if (!('speechSynthesis' in window)) return null;
  const vsi = speechSynthesis.getVoices();
  const gb = vsi.filter(v => /^en[-_]GB/i.test(v.lang));
  // raje »naravni« glasovi, če so
  glas = gb.find(v => /natural|premium|enhanced|google uk/i.test(v.name)) || gb[0]
      || vsi.find(v => /^en[-_]/i.test(v.lang)) || null;
  return glas;
}
if ('speechSynthesis' in window) {
  izberiGlas();
  speechSynthesis.addEventListener?.('voiceschanged', izberiGlas);
}

export const imaGovor = () => 'speechSynthesis' in window;

export function govori(besedilo, { pocasi = false } = {}) {
  if (!imaGovor() || !besedilo) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(prviDel(besedilo).replace(/\(.*?\)/g, ''));
    u.lang = 'en-GB';
    if (glas || izberiGlas()) u.voice = glas;
    u.rate = pocasi ? 0.6 : 0.9;
    speechSynthesis.speak(u);
  } catch (e) {}
}
