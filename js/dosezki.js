// Rangi (po točkah) in dosežki. Id-ji dosežkov ostanejo enaki kot v stari različici.
import * as st from './stanje.js';
import { toast, medalja, esc } from './ui.js';
import { zvok } from './zvok.js';

export const RANGI = [
  { ime: 'Lesena medalja',   od: 0,   barva: '#b07b4a' },
  { ime: 'Železna medalja',  od: 30,  barva: '#9aa3ad' },
  { ime: 'Bronasta medalja', od: 80,  barva: '#d08a3c' },
  { ime: 'Srebrna medalja',  od: 175, barva: '#c9d3de' },
  { ime: 'Zlata medalja',    od: 350, barva: '#f5c242' },
];
export const rang = tocke => [...RANGI].reverse().find(r => tocke >= r.od);
export const naslednjiRang = tocke => RANGI.find(r => tocke < r.od) || null;

export const DOSEZKI = [
  { id: 'first_correct', ime: 'Začetnik',          opis: 'Prvi pravilni odgovor',            ikona: '🌟' },
  { id: 'answers_50',    ime: 'Marljiv vrtnar',    opis: '50 pravilnih odgovorov',           ikona: '📚' },
  { id: 'answers_100',   ime: 'Mojster besed',     opis: '100 pravilnih odgovorov',          ikona: '🎓' },
  { id: 'streak_5',      ime: 'Na krilih',         opis: '5 pravilnih zapored',              ikona: '⚡' },
  { id: 'streak_10',     ime: 'Neustavljiv',       opis: '10 pravilnih zapored',             ikona: '🔥' },
  { id: 'daily_3',       ime: 'Navada',            opis: '3 dni zapored',                    ikona: '📅' },
  { id: 'daily_7',       ime: 'Tedenska rutina',   opis: '7 dni zapored',                    ikona: '🗓️' },
  { id: 'daily_30',      ime: 'Zvest učenec',      opis: '30 dni zapored',                   ikona: '💎' },
  { id: 'known_25',      ime: 'Zbiratelj besed',   opis: '25 besed znaš',                    ikona: '🧺' },
  { id: 'known_100',     ime: 'Slovar na nogah',   opis: '100 besed znaš',                   ikona: '📖' },
  { id: 'perfect_round', ime: 'Tri zvezdice',      opis: 'Krog brez napake',                 ikona: '⭐' },
  { id: 'spell_10',      ime: 'Črkovalec',         opis: '10 pravilno napisanih besed',      ikona: '✍️' },
  { id: 'listen_10',     ime: 'Dobra ušesa',       opis: '10 pravilno slišanih besed',       ikona: '👂' },
  { id: 'mistakes_fix',  ime: 'Popravljalec',      opis: 'Napako spremenil v znano besedo',  ikona: '🔁' },
  { id: 'gold_rank',     ime: 'Prvak',             opis: 'Zlata medalja',                    ikona: '🏆' },
  { id: 'matching_win',  ime: 'Spomin slona',      opis: 'Končal spajanje',                  ikona: '🧩' },
  { id: 'perfect_match', ime: 'Brezhibno',         opis: 'Spajanje brez napake',             ikona: '✨' },
  { id: 'memory_win',    ime: 'Spominček',         opis: 'Končal igro spomin',               ikona: '🧠' },
  { id: 'timed_gold',    ime: 'Zvezdni tekmovalec', opis: 'Vse ravni tekme s časom',         ikona: '⏱️' },
];

export function odkleni(id) {
  if (!st.odkleni(id)) return;
  const d = DOSEZKI.find(x => x.id === id);
  if (!d) return;
  zvok.zmaga();
  toast(`<div class="toast-ikona">${d.ikona}</div><div><b>Nov dosežek!</b><br>${esc(d.ime)}<small>${esc(d.opis)}</small></div>`, { vrsta: 'toast-dosezek' });
}

// Preveri po vsakem odgovoru ali koncu igre. ctx: {niz, pravilnoCrk, pravilnoSlisanih, popravljeno, ...}
export function preveri(ctx = {}) {
  const prav = st.pravilnihSkupaj(), znane = st.steviloZnanih(), dni = st.nizDni();
  const tocke = st.stanje().score;
  if (prav >= 1) odkleni('first_correct');
  if (prav >= 50) odkleni('answers_50');
  if (prav >= 100) odkleni('answers_100');
  if ((ctx.niz || 0) >= 5) odkleni('streak_5');
  if ((ctx.niz || 0) >= 10) odkleni('streak_10');
  if (dni >= 3) odkleni('daily_3');
  if (dni >= 7) odkleni('daily_7');
  if (dni >= 30) odkleni('daily_30');
  if (znane >= 25) odkleni('known_25');
  if (znane >= 100) odkleni('known_100');
  if (tocke >= 350) odkleni('gold_rank');
  if (ctx.brezNapake) odkleni('perfect_round');
  if ((ctx.crkovanih || 0) >= 10) odkleni('spell_10');
  if ((ctx.slisanih || 0) >= 10) odkleni('listen_10');
  if (ctx.popravljeno) odkleni('mistakes_fix');
  if (ctx.spajanje) odkleni('matching_win');
  if (ctx.spajanjeBrezNapake) odkleni('perfect_match');
  if (ctx.spomin) odkleni('memory_win');
  if (ctx.tekmaZlato) odkleni('timed_gold');
}

// Ko točke preskočijo v nov rang.
export function preveriRang(prej, zdaj) {
  const a = rang(prej), b = rang(zdaj);
  if (a.ime !== b.ime) {
    zvok.zmaga();
    toast(`<div class="toast-ikona">${medalja(b.barva, 40)}</div><div><b>Napredovanje!</b><br>${esc(b.ime)}</div>`, { vrsta: 'toast-dosezek', cas: 3800 });
  }
}
