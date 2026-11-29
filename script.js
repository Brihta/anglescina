// 📗 Seznam predmetov
const SUBJECTS = [
  { id: "anglescina", name: "🇬🇧 Angleščina" },
];

// 📗 Seznam naborov: nabori.json (zgradi ga orodja/besede.py iz mape besede/)
let DATASETS = [];

async function loadDatasets() {
  const resp = await fetch('nabori.json?t=' + Date.now());
  if (!resp.ok) throw new Error('Ni nabori.json');
  const list = await resp.json();
  // english_words je imel id "all": ohrani ga, da ostane shranjena izbira in statistika
  const sets = list.map(n => ({ id: n.id === 'english_words' ? 'all' : n.id, subject: 'anglescina', name: n.name, url: n.url }));
  const units = list.filter(n => n.inAll).map(n => n.url);
  const firstUnit = list.findIndex(n => n.inAll);
  const combined = { id: 'combined', subject: 'anglescina', name: 'Vse enote', url: null, combined: units };
  if (units.length > 1) sets.splice(firstUnit < 0 ? sets.length : firstUnit, 0, combined);
  DATASETS = sets;
}
const SELECT_KEY     = "anki_dataset_id";
const SUBJECT_KEY    = "anki_subject_id";
const SCORE_KEY      = "anki_quiz_score";
const UNIT_STATS_KEY = "anki_unit_stats";
const STREAK_DATE_KEY = "anki_last_date";
const STREAK_COUNT_KEY = "anki_daily_streak";
const STREAK_MAX_KEY  = "anki_max_streak";
const ACHIEVEMENTS_KEY = "anki_achievements";

// Prijavljenemu učencu sporoči, da se je stanje spremenilo (racun.js ga shrani).
function shraniNaRacun() { if (typeof Racun !== 'undefined') Racun.spremeba(); }
const jePrijavljen = () => typeof Racun !== 'undefined' && !!Racun.ucenec;

function getUnitStats() {
  try { return JSON.parse(localStorage.getItem(UNIT_STATS_KEY) || '{}'); }
  catch { return {}; }
}

// ── Daily Streak ──────────────────────────────────────────────────────────────
function todayString() {
  return new Date().toISOString().split('T')[0];
}

function getDailyStreak() {
  return {
    last:  localStorage.getItem(STREAK_DATE_KEY)  || null,
    count: parseInt(localStorage.getItem(STREAK_COUNT_KEY) || '0'),
    max:   parseInt(localStorage.getItem(STREAK_MAX_KEY)   || '0'),
  };
}

function markDailyActivity() {
  const today = todayString();
  const { last, count, max } = getDailyStreak();
  if (last === today) return;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yStr = yesterday.toISOString().split('T')[0];

  const newCount = (last === yStr) ? count + 1 : 1;
  const newMax   = Math.max(max, newCount);

  localStorage.setItem(STREAK_DATE_KEY,  today);
  localStorage.setItem(STREAK_COUNT_KEY, newCount);
  localStorage.setItem(STREAK_MAX_KEY,   newMax);
  shraniNaRacun();
}

function renderStreakBadge() {
  const badge = document.getElementById('streakBadge');
  if (!badge) return;
  const { count, max } = getDailyStreak();
  if (count < 1) { badge.style.display = 'none'; return; }
  const flames = count >= 7 ? '🔥🔥' : '🔥';
  badge.innerHTML = `${flames}&thinsp;<span class="streak-num">${count}</span><span class="streak-label"> dni</span>`;
  badge.title = `Dnevni niz: ${count} dan/dni zapored · Rekord: ${max}`;
  badge.style.display = 'flex';
}

// ── Achievements ──────────────────────────────────────────────────────────────
const ACHIEVEMENTS = [
  { id: 'first_correct', name: 'Začetnik',         desc: 'Pravilno odgovoril prvič',         icon: '🌟' },
  { id: 'streak_5',      name: 'Na krilih',         desc: '5× niz zapored v kvizu',           icon: '⚡' },
  { id: 'streak_10',     name: 'Neustavljiv',        desc: '10× niz zapored v kvizu',          icon: '🔥' },
  { id: 'daily_3',       name: 'Navada',             desc: '3 dni zapored',                    icon: '📅' },
  { id: 'daily_7',       name: 'Tedenska rutina',    desc: '7 dni zapored',                    icon: '🗓️' },
  { id: 'daily_30',      name: 'Zvest učenec',       desc: '30 dni zapored',                   icon: '💎' },
  { id: 'answers_50',    name: 'Marljiv vrtnar',     desc: '50 pravilnih odgovorov skupaj',    icon: '📚' },
  { id: 'answers_100',   name: 'Mojster besed',      desc: '100 pravilnih odgovorov skupaj',   icon: '🎓' },
  { id: 'gold_rank',     name: 'Prvak',              desc: 'Dosegel zlato medaljo v kvizu',    icon: '🏆' },
  { id: 'matching_win',  name: 'Spomin slona',       desc: 'Dokončal igro spajanja',           icon: '🧩' },
  { id: 'perfect_match', name: 'Brezhibno',          desc: 'Spajanje dokončal brez napak',     icon: '✨' },
  { id: 'timed_gold',    name: 'Zvezdni tekmovalec', desc: 'Prestal vse nivoje tekme s časom', icon: '⏱️' },
];

function getUnlockedAchievements() {
  try { return JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY) || '[]'); }
  catch { return []; }
}

function unlockAchievement(id) {
  const unlocked = getUnlockedAchievements();
  if (unlocked.includes(id)) return false;
  unlocked.push(id);
  localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(unlocked));
  shraniNaRacun();
  const ach = ACHIEVEMENTS.find(a => a.id === id);
  if (ach) showAchievementToast(ach);
  return true;
}

function showAchievementToast(ach) {
  const toast = document.createElement('div');
  toast.className = 'achievement-toast';
  toast.innerHTML = `
    <div class="ach-icon">${ach.icon}</div>
    <div class="ach-info">
      <div class="ach-title">🏅 Dosežek odklenjen!</div>
      <div class="ach-name">${ach.name}</div>
      <div class="ach-desc">${ach.desc}</div>
    </div>`;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add('ach-show'), 50);
  setTimeout(() => { toast.classList.remove('ach-show'); setTimeout(() => toast.remove(), 500); }, 3500);
}

function checkAchievements(ctx) {
  ctx = ctx || {};
  const stats = getUnitStats();
  const totalCorrect = Object.values(stats._words || {})
    .reduce((s, w) => s + (w.correct || 0), 0);
  const unlocked = getUnlockedAchievements();

  if (totalCorrect >= 1   && !unlocked.includes('first_correct')) unlockAchievement('first_correct');
  if (totalCorrect >= 50  && !unlocked.includes('answers_50'))    unlockAchievement('answers_50');
  if (totalCorrect >= 100 && !unlocked.includes('answers_100'))   unlockAchievement('answers_100');

  if ((ctx.quizStreak || 0) >= 5  && !unlocked.includes('streak_5'))  unlockAchievement('streak_5');
  if ((ctx.quizStreak || 0) >= 10 && !unlocked.includes('streak_10')) unlockAchievement('streak_10');

  const dailyCount = parseInt(localStorage.getItem(STREAK_COUNT_KEY) || '0');
  if (dailyCount >= 3  && !unlocked.includes('daily_3'))  unlockAchievement('daily_3');
  if (dailyCount >= 7  && !unlocked.includes('daily_7'))  unlockAchievement('daily_7');
  if (dailyCount >= 30 && !unlocked.includes('daily_30')) unlockAchievement('daily_30');

  if ((ctx.score || 0) >= 350 && !unlocked.includes('gold_rank')) unlockAchievement('gold_rank');
  if (ctx.matchingWin          && !unlocked.includes('matching_win'))  unlockAchievement('matching_win');
  if (ctx.matchingPerfect      && !unlocked.includes('perfect_match')) unlockAchievement('perfect_match');
  if (ctx.timedGold            && !unlocked.includes('timed_gold'))    unlockAchievement('timed_gold');
}

function recordWordStat(slovenian, unitId, isCorrect) {
  if (!slovenian || !unitId) return;
  const stats = getUnitStats();
  if (!stats[unitId]) stats[unitId] = { attempts: 0, correct: 0 };
  stats[unitId].attempts++;
  if (isCorrect) stats[unitId].correct++;
  if (!stats._words) stats._words = {};
  if (!stats._words[slovenian]) stats._words[slovenian] = { attempts: 0, correct: 0, unitId };
  stats._words[slovenian].attempts++;
  if (isCorrect) stats._words[slovenian].correct++;
  localStorage.setItem(UNIT_STATS_KEY, JSON.stringify(stats));
  shraniNaRacun();
}
let currentSubject = localStorage.getItem(SUBJECT_KEY) || "anglescina";
let MASTER_DATA  = [];
let ALL_UNITS_POOL = [];   // pool of ALL items from every unit, for quiz distractors
let currentMode  = "flashcard";

// ── Ranks ─────────────────────────────────────────────────────────────────────
const RANKS = [
  { name: "Lesena medalja",   minScore: 0,   color: "#a07850", glow: "#d4a96a" },
  { name: "Železna medalja",  minScore: 30,  color: "#909090", glow: "#c8c8c8" },
  { name: "Bronasta medalja", minScore: 80,  color: "#c8a000", glow: "#ffe033" },
  { name: "Srebrna medalja",  minScore: 175, color: "#2a7fcf", glow: "#5eb8ff" },
  { name: "Zlata medalja",    minScore: 350, color: "#c0392b", glow: "#ff6b6b" },
];

// ── Timed Mode Levels ─────────────────────────────────────────────────────────
const TIMED_LEVELS = [
  { medal: "Lesena medalja",   timeLimit: 90,  target: 30,  color: "#a07850", glow: "#d4a96a",
    hint: "Pridobi 30 točk v 1:30" },
  { medal: "Železna medalja",  timeLimit: 80,  target: 55,  color: "#909090", glow: "#c8c8c8",
    hint: "Pridobi 55 točk v 1:20" },
  { medal: "Bronasta medalja", timeLimit: 90,  target: 100, color: "#c8a000", glow: "#ffe033",
    hint: "Pridobi 100 točk v 1:30" },
  { medal: "Srebrna medalja",  timeLimit: 120, target: 180, color: "#2a7fcf", glow: "#5eb8ff",
    hint: "Pridobi 180 točk v 2:00" },
  { medal: "Zlata medalja",    timeLimit: 150, target: 290, color: "#c0392b", glow: "#ff6b6b",
    hint: "Pridobi 290 točk v 2:30" },
];

function getRank(score) {
  let rank = RANKS[0];
  for (const r of RANKS) { if (score >= r.minScore) rank = r; }
  return rank;
}
function getNextRank(score) {
  for (const r of RANKS) { if (score < r.minScore) return r; }
  return null;
}
function getMultiplier(streak) {
  if (streak >= 10) return 3;
  if (streak >= 5)  return 2;
  return 1;
}

function getMedalSVG(rankName, size) {
  size = size || 60;
  const s = size;
  switch (rankName) {
    case "Lesena medalja":
      return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#6b4c2a" stroke="#4a3018" stroke-width="1.5"/>
        <circle cx="32" cy="32" r="25" fill="#8B6340"/>
        <circle cx="32" cy="32" r="22" fill="#a07850" stroke="#c4943a" stroke-width="1"/>
        <text x="32" y="40" text-anchor="middle" fill="#f5deb3" font-size="22" font-family="Georgia,serif" font-weight="bold">P</text>
        <circle cx="32" cy="32" r="28" fill="none" stroke="#c4943a" stroke-width="1" stroke-dasharray="3 4" opacity="0.7"/>
      </svg>`;
    case "Železna medalja":
      return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#555" stroke="#333" stroke-width="1.5"/>
        <circle cx="32" cy="32" r="25" fill="#777"/>
        <circle cx="32" cy="32" r="22" fill="#999" stroke="#bbb" stroke-width="1"/>
        <polygon points="32,14 35,23 45,23 37,29 40,39 32,33 24,39 27,29 19,23 29,23" fill="white" opacity="0.9"/>
        <polygon points="32,14 35,23 45,23 37,29 40,39 32,33 24,39 27,29 19,23 29,23" fill="none" stroke="#ccc" stroke-width="0.5"/>
      </svg>`;
    case "Bronasta medalja":
      return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="gG${size}" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#fff176"/>
            <stop offset="60%" stop-color="#ffd600"/>
            <stop offset="100%" stop-color="#e65100"/>
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="29" fill="#7a5900" stroke="#5a3e00" stroke-width="1.5"/>
        <circle cx="32" cy="32" r="25" fill="url(#gG${size})" stroke="#fff176" stroke-width="0.5"/>
        <polygon points="32,11 35.5,22 47,22 38,29 41.5,40 32,33 22.5,40 26,29 17,22 28.5,22" fill="white" opacity="0.95"/>
        <circle cx="32" cy="32" r="4.5" fill="#ffd600"/>
        <circle cx="32" cy="32" r="28" fill="none" stroke="#fff9c4" stroke-width="0.8" opacity="0.5"/>
      </svg>`;
    case "Srebrna medalja":
      return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="bG${size}" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#80d8ff"/>
            <stop offset="60%" stop-color="#0288d1"/>
            <stop offset="100%" stop-color="#01579b"/>
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="29" fill="#01386b" stroke="#012a50" stroke-width="1.5"/>
        <circle cx="32" cy="32" r="25" fill="url(#bG${size})" stroke="#80d8ff" stroke-width="0.5"/>
        <polygon points="32,10 35.5,21 47,21 38,28 41.5,39 32,32 22.5,39 26,28 17,21 28.5,21" fill="white" opacity="0.95"/>
        <polygon points="32,17 34.5,25 42,25 36,30 38.5,38 32,33 25.5,38 28,30 22,25 29.5,25" fill="#80d8ff" opacity="0.6"/>
        <circle cx="32" cy="32" r="3.5" fill="white"/>
      </svg>`;
    case "Zlata medalja":
      return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="rG${size}" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#ff8a80"/>
            <stop offset="60%" stop-color="#e53935"/>
            <stop offset="100%" stop-color="#880e0e"/>
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="29" fill="#5a0000" stroke="#3a0000" stroke-width="1.5"/>
        <circle cx="32" cy="32" r="25" fill="url(#rG${size})" stroke="#ff8a80" stroke-width="0.5"/>
        <circle cx="32" cy="32" r="23" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1"/>
        <polygon points="32,9 35.5,20 47,20 38,27 41.5,38 32,31 22.5,38 26,27 17,20 28.5,20" fill="white" opacity="0.95"/>
        <polygon points="32,15 34.5,23 42,23 36,28 38.5,36 32,31 25.5,36 28,28 22,23 29.5,23" fill="#ff8a80" opacity="0.65"/>
        <circle cx="32" cy="32" r="4" fill="white"/>
        <circle cx="32" cy="9"  r="2" fill="#ffcdd2"/>
        <circle cx="32" cy="55" r="2" fill="#ffcdd2"/>
        <circle cx="9"  cy="32" r="2" fill="#ffcdd2"/>
        <circle cx="55" cy="32" r="2" fill="#ffcdd2"/>
      </svg>`;
    default: return "";
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function buildSubjectSelect() {
  const sel = document.getElementById("subject");
  if (!sel) return;
  sel.innerHTML = "";
  SUBJECTS.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.id; opt.textContent = s.name;
    sel.appendChild(opt);
  });
  sel.value = currentSubject;
}

function buildDatasetSelect() {
  const sel = document.getElementById("dataset");
  sel.innerHTML = "";
  const filtered = DATASETS.filter(d => d.subject === currentSubject);
  if (filtered.length === 0) {
    const opt = document.createElement("option");
    opt.value = "__none__"; opt.textContent = "— ni naborov —";
    sel.appendChild(opt);
    return;
  }
  filtered.forEach(ds => {
    const opt = document.createElement("option");
    opt.value = ds.id; opt.textContent = ds.name;
    sel.appendChild(opt);
  });
  const saved = localStorage.getItem(SELECT_KEY);
  if (saved && filtered.find(d => d.id === saved)) sel.value = saved;
}

function currentDataset() {
  const id = document.getElementById("dataset").value;
  const filtered = DATASETS.filter(d => d.subject === currentSubject);
  return filtered.find(d => d.id === id) || filtered[0] || null;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function setFaceText(faceEl, text) {
  if (!faceEl) return;
  const span = faceEl.querySelector('.card-text');
  if (span) span.textContent = text;
  else faceEl.textContent = text;
}

async function fetchRawData(dataset) {
  let allData = [];
  const t = Date.now();
  if (dataset.combined) {
    for (const url of dataset.combined) {
      const resp = await fetch(url + '?t=' + t);
      if (!resp.ok) throw new Error("Napaka pri prenosu " + url);
      const unitId = url.replace(/\.json$/, '');
      const items = await resp.json();
      items.forEach(item => item._unitId = unitId);
      allData = allData.concat(items);
    }
  } else {
    const resp = await fetch(dataset.url + '?t=' + t);
    if (!resp.ok) throw new Error("Napaka pri prenosu");
    const items = await resp.json();
    items.forEach(item => item._unitId = dataset.id);
    allData = items;
  }
  return allData;
}

function getCategory(text) {
  if (!text) return "word";
  const trimmed = text.trim();
  if (/[.!?]$/.test(trimmed)) return "sentence";
  const firstPart = trimmed.split('/')[0].trim();
  const wordCount = firstPart.split(/\s+/).length;
  if (wordCount === 1) return "word";
  if (wordCount >= 5) return "sentence";
  return "phrase";
}

function applyFilters() {
  const showWords     = document.getElementById('chkWords').checked;
  const showPhrases   = document.getElementById('chkPhrases').checked;
  const showSentences = document.getElementById('chkSentences').checked;
  let filtered = MASTER_DATA.filter(item => {
    const eng = item.answer ?? item.english ?? "";
    const cat = item.type || getCategory(eng);
    if (cat === "word"     && showWords)     return true;
    if (cat === "phrase"   && showPhrases)   return true;
    if (cat === "sentence" && showSentences) return true;
    return false;
  });
  let finalCards = filtered.map((item, index) => {
    const valSlo = item.question ?? item.slovenian ?? "";
    const valEng = item.answer   ?? item.english   ?? "";
    const isSloToEng = Math.random() < 0.5;
    return { id: index, front: isSloToEng ? valSlo : valEng, back: isSloToEng ? valEng : valSlo, english: valEng, slovenian: valSlo, unitId: item._unitId || 'unknown', isSloToEng };
  });
  return shuffle(finalCards);
}

function setLoadingUI(loading) {
  const buttons = ["prevBtn","nextBtn","audioBtn"].map(id => document.getElementById(id)).filter(Boolean);
  buttons.forEach(b => b.disabled = loading);
  if (loading) {
    setFaceText(document.getElementById("cardFront"), "Nalagam kartice…");
    setFaceText(document.getElementById("cardBack"),  "Prosim počakaj 🙂");
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

// ── Sound Engine (Web Audio API – no external files) ─────────────────────────
const SoundFX = (() => {
  let ctx = null;
  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }

  function playTone(opts) {
    try {
      const ac  = getCtx();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(opts.freq, ac.currentTime);
      if (opts.freqEnd !== undefined)
        osc.frequency.linearRampToValueAtTime(opts.freqEnd, ac.currentTime + opts.dur);
      gain.gain.setValueAtTime(opts.vol || 0.35, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + opts.dur);
      osc.start(ac.currentTime);
      osc.stop(ac.currentTime + opts.dur);
    } catch(e) {}
  }

  function correct() {
    // Soft, modern, quick ascending bubble/ding
    playTone({ freq: 800, freqEnd: 1000, type: 'sine', dur: 0.1, vol: 0.3 });
    setTimeout(() => playTone({ freq: 1200, freqEnd: 1600, type: 'sine', dur: 0.2, vol: 0.2 }), 80);
  }

  function wrong() {
    // Low descending buzz: two-tone drop
    playTone({ freq: 320, freqEnd: 180, type: 'sawtooth', dur: 0.18, vol: 0.22 });
    setTimeout(() => playTone({ freq: 200, freqEnd: 140, type: 'square', dur: 0.22, vol: 0.15 }), 180);
  }

  function rankUp() {
    // Fanfare: quick ascending arpeggio
    const ac = getCtx();
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((freq, i) => {
      setTimeout(() => playTone({ freq, freqEnd: freq * 1.02, type: 'sine', dur: 0.28, vol: 0.3 }), i * 90);
    });
  }

  return { correct, wrong, rankUp };
})();

// ── Score HUD ─────────────────────────────────────────────────────────────────
function updateScoreHUD(score, streak) {
  const hud = document.getElementById('scoreHUD');
  if (!hud) return;
  const rank     = getRank(score);
  const nextRank = getNextRank(score);
  const mult     = getMultiplier(streak);
  let progress   = 100, progressLabel = "MAX RANG 🏆";
  if (nextRank) {
    const range = nextRank.minScore - rank.minScore;
    progress = Math.min(100, Math.round(((score - rank.minScore) / range) * 100));
    progressLabel = `${nextRank.minScore - score} točk do ${nextRank.name}`;
  }

  // Build ranks popup items
  const popupItems = RANKS.map(r => {
    const isCurrent = r.name === rank.name;
    return `<div class="rank-popup-item${isCurrent ? ' current-rank' : ''}">
      ${getMedalSVG(r.name, isCurrent ? 44 : 34)}
      <span>${r.name}<br><small>${r.minScore}+</small></span>
    </div>`;
  }).join('');

  hud.innerHTML = `
    <div class="hud-medal" id="hudMedalBtn" title="Prikaži vse range">
      ${getMedalSVG(rank.name, 54)}
    </div>
    <div class="hud-info">
      <div class="hud-rank-name" style="color:${rank.glow}">${rank.name}</div>
      <div class="hud-score-row">
        <span class="hud-score">${score}<span class="hud-pts-label"> točk</span></span>
        ${streak >= 2 ? `<span class="hud-streak">🔥 ${streak}× ${mult > 1 ? `<span class="hud-mult-badge">×${mult}</span>` : ''}</span>` : ''}
      </div>
      <div class="hud-bar-wrap"><div class="hud-bar-fill" style="width:${progress}%;background:linear-gradient(90deg,${rank.color},${rank.glow})"></div></div>
      <div class="hud-bar-label">${progressLabel}</div>
    </div>
    <button id="resetScoreBtn" class="reset-score-btn" title="Ponastavi rezultat">↺</button>
    <div class="hud-ranks-popup" id="ranksPopup">
      <div class="ranks-popup-title">🏅 Lestvica rangov</div>
      <div class="ranks-popup-items">${popupItems}</div>
      <div class="mult-info">
        <span>🔥 5× niz = <strong>×2</strong></span>
        <span>🔥🔥 10× niz = <strong>×3</strong></span>
      </div>
    </div>
  `;

  // Medal click toggles popup
  document.getElementById('hudMedalBtn').addEventListener('click', function(e) {
    e.stopPropagation();
    document.getElementById('ranksPopup').classList.toggle('open');
  });
  document.addEventListener('click', function closePopup() {
    const p = document.getElementById('ranksPopup');
    if (p) p.classList.remove('open');
  }, { once: false });
  document.getElementById('ranksPopup').addEventListener('click', e => e.stopPropagation());

  document.getElementById('resetScoreBtn').addEventListener('click', () => {
    if (jePrijavljen()) { alert('Ko si prijavljen/-a, se rezultat shranjuje na tvoj račun in ga ne moreš ponastaviti.'); return; }
    if (confirm('Res želiš ponastaviti rezultat na nič?')) {
      localStorage.setItem(SCORE_KEY, '0');
      if (window.quizApp) { window.quizApp.score = 0; window.quizApp.streak = 0; window.quizApp.render(); }
      updateScoreHUD(0, 0);
    }
  });
}

// ── Quiz App ──────────────────────────────────────────────────────────────────
class QuizApp {
  constructor(cards) {
    this.cards    = cards;
    this.index    = 0;
    this.score    = parseInt(localStorage.getItem(SCORE_KEY) || '0');
    this.streak   = 0;
    this.answered = false;
    this.handleKey = this.handleKey.bind(this);
    document.addEventListener('keydown', this.handleKey);
    this.render();
  }

  destroy() {
    document.removeEventListener('keydown', this.handleKey);
    if (this._autoTimer) clearTimeout(this._autoTimer);
  }

  handleKey(e) {
    if (this.answered && (e.code === 'Space' || e.code === 'ArrowRight')) {
      e.preventDefault(); this.nextQuestion();
    }
  }

  getWrongAnswers(correct, isSloToEng) {
    // Determine category of the correct answer to match distractors to same type
    const cat = getCategory(correct);

    // Build distractor pool from ALL units (not just current dataset)
    // Pick the same language side as the correct answer
    const pool = ALL_UNITS_POOL.length > 0 ? ALL_UNITS_POOL : MASTER_DATA;
    const candidates = [...new Set(
      pool
        .map(item => isSloToEng
          ? (item.answer   ?? item.english   ?? "")
          : (item.question ?? item.slovenian ?? ""))
        .filter(a => a && a !== correct && getCategory(a) === cat)
    )];

    return shuffle(candidates).slice(0, 3);
  }

  render() {
    updateScoreHUD(this.score, this.streak);
    const area = document.getElementById('quizArea');
    if (!area) return;

    if (!this.cards || this.cards.length === 0) {
      area.innerHTML = `<div class="quiz-empty">Ni kartic za izbrane filtre 😕<br><small>Označite vsaj eno kategorijo.</small></div>`;
      return;
    }

    const card    = this.cards[this.index];
    const correct = card.back;
    const wrongs  = this.getWrongAnswers(correct, card.isSloToEng);
    const options = shuffle([correct, ...wrongs]);
    const mult    = getMultiplier(this.streak);

    area.innerHTML = `
      <div class="quiz-meta">
        <div class="quiz-counter">Vprašanje ${this.index + 1} / ${this.cards.length}</div>
        <div class="quiz-direction-badge ${card.isSloToEng ? 'slo-to-eng' : 'eng-to-slo'}">${card.isSloToEng ? 'SLO → EN' : 'EN → SLO'}</div>
      </div>
      <div class="quiz-progress-wrap">
        <div class="quiz-progress-fill" style="width:${((this.index+1)/this.cards.length*100)}%"></div>
      </div>
      <div class="quiz-question-card">
        <div class="quiz-question-text">${escapeHtml(card.front)}</div>
      </div>
      ${mult > 1 ? `<div class="quiz-mult-notify">🔥 Množilnik <strong>×${mult}</strong> aktiven!</div>` : ''}
      <div class="quiz-options" id="quizOptions">
        ${options.map((opt, i) => `
          <button class="quiz-option" data-answer="${escapeHtml(opt)}" data-correct="${escapeHtml(correct)}">
            <span class="opt-letter">${['A','B','C','D'][i]}</span>
            <span class="opt-text">${escapeHtml(opt)}</span>
          </button>
        `).join('')}
      </div>
      <div class="quiz-feedback" id="quizFeedback"></div>
      <button class="quiz-next-btn" id="quizNextBtn" style="display:none">
        ${this.index + 1 < this.cards.length ? 'Naslednje vprašanje ➡️' : '🏁 Končaj krog'}
      </button>
    `;

    document.querySelectorAll('.quiz-option').forEach(btn => {
      btn.addEventListener('click', () => this.checkAnswer(btn));
    });
    document.getElementById('quizNextBtn').addEventListener('click', () => this.nextQuestion());
  }

  checkAnswer(btn) {
    if (this.answered) return;
    this.answered = true;

    const selected = btn.dataset.answer;
    const correct  = btn.dataset.correct;
    const isCorrect = selected === correct;
    const mult = getMultiplier(this.streak);
    const card = this.cards[this.index];
    recordWordStat(card.slovenian, card.unitId, isCorrect);

    document.querySelectorAll('.quiz-option').forEach(b => {
      b.disabled = true;
      if (b.dataset.answer === correct) b.classList.add('correct');
      else if (b === btn && !isCorrect) b.classList.add('wrong');
    });

    const prevRank = getRank(this.score);
    const feedback = document.getElementById('quizFeedback');

    if (isCorrect) {
      SoundFX.correct();
      this.streak++;
      const pts = getMultiplier(this.streak);
      this.score += pts;
      localStorage.setItem(SCORE_KEY, this.score); shraniNaRacun();
      const newMult = getMultiplier(this.streak);
      feedback.className = 'quiz-feedback feedback-correct';
      feedback.innerHTML = `✅ Pravilno! <strong>+${pts} točk${pts > 1 ? ` (×${pts})` : ''}</strong>${newMult > mult ? `<br>🔥 Množilnik ×${newMult} aktiviran!` : this.streak >= 2 ? `<br>🔥 Niz: ${this.streak} zapored!` : ''}`;
    } else {
      SoundFX.wrong();
      this.streak = 0;
      this.score = Math.max(0, this.score - 1);
      localStorage.setItem(SCORE_KEY, this.score); shraniNaRacun();
      feedback.className = 'quiz-feedback feedback-wrong';
      feedback.innerHTML = `❌ Narobe! <strong>-1 točka</strong> · Pravilen odgovor: <strong>${escapeHtml(correct)}</strong>`;
    }

    updateScoreHUD(this.score, this.streak);
    checkAchievements({ quizStreak: this.streak, score: this.score });

    // Rank-up check
    const newRank = getRank(this.score);
    if (isCorrect && newRank.name !== prevRank.name) this.showRankUp(newRank);

    const nextBtn = document.getElementById('quizNextBtn');
    if (nextBtn) nextBtn.style.display = 'inline-flex';

    // Correct = instant advance; wrong = brief pause to see correct answer
    const delay = isCorrect ? 600 : 1800;
    this._autoTimer = setTimeout(() => this.nextQuestion(), delay);
  }

  showRankUp(rank) {
    SoundFX.rankUp();
    const banner = document.createElement('div');
    banner.className = 'rank-up-banner';
    banner.innerHTML = `
      <div class="rank-up-inner">
        ${getMedalSVG(rank.name, 80)}
        <div class="rank-up-text">
          <div class="rank-up-title">🎖️ Napredovanje!</div>
          <div class="rank-up-name" style="color:${rank.glow}">${rank.name}</div>
          <div class="rank-up-sub">Čestitke!</div>
        </div>
      </div>`;
    document.body.appendChild(banner);
    setTimeout(() => { banner.classList.add('rank-up-hide'); setTimeout(() => banner.remove(), 600); }, 3500);
  }

  nextQuestion() {
    if (this._autoTimer) clearTimeout(this._autoTimer);
    this.answered = false;
    this.index = (this.index + 1) % this.cards.length;
    this.render();
  }
}

// ── Flashcard App ─────────────────────────────────────────────────────────────
class FlashcardApp {
  constructor(cards) {
    this.cards        = cards;
    this.currentIndex = 0;
    this.isFlipped    = false;
    this.touchStartX  = 0;
    this.touchEndX    = 0;
    this.handleKey    = this.handleKey.bind(this);
    this.initializeElements();
    this.setupEventListeners();
    this.setupAudio();
    this.updateDisplay();
  }

  initializeElements() {
    this.cardElement    = document.getElementById('flashcard');
    this.cardFront      = document.getElementById('cardFront');
    this.cardBack       = document.getElementById('cardBack');
    this.cardCounter    = document.getElementById('cardCounter');
    this.progressBar    = document.getElementById('progressBar');
    this.directionBadge = document.getElementById('directionBadge');
    this.prevBtn        = document.getElementById('prevBtn');
    this.nextBtn        = document.getElementById('nextBtn');
    this.audioBtn       = document.getElementById('audioBtn');
  }

  setupAudio() {
    if ('speechSynthesis' in window) {
      this.audioBtn.style.display = 'inline-block';
      this.audioBtn.onclick = () => this.playAudio();
    } else {
      this.audioBtn.style.display = 'none';
    }
  }

  playAudio() {
    if (!this.cards || this.cards.length === 0) return;
    const text = this.cards[this.currentIndex].english;
    if (text && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = 'en-US'; utt.rate = 0.9;
      window.speechSynthesis.speak(utt);
    }
  }

  setupEventListeners() {
    this.cardElement.onclick      = () => this.flipCard();
    this.prevBtn.onclick          = () => this.previousCard();
    this.nextBtn.onclick          = () => this.nextCard();
    document.addEventListener('keydown', this.handleKey);
    this.cardElement.ontouchstart = e => { this.touchStartX = e.changedTouches[0].screenX; };
    this.cardElement.ontouchend   = e => { this.touchEndX = e.changedTouches[0].screenX; this.handleSwipe(); };
  }

  destroy() { document.removeEventListener('keydown', this.handleKey); }

  handleKey(e) {
    if (!this.cards || this.cards.length === 0) return;
    switch (e.code) {
      case 'ArrowLeft':  e.preventDefault(); this.previousCard(); break;
      case 'ArrowRight': e.preventDefault(); this.nextCard();     break;
      case 'Space':      e.preventDefault(); this.flipCard();     break;
    }
  }

  handleSwipe() {
    if (!this.cards || this.cards.length === 0) return;
    const diff = this.touchStartX - this.touchEndX;
    if (Math.abs(diff) > 50) { diff > 0 ? this.nextCard() : this.previousCard(); }
  }

  flipCard() {
    if (!this.cards || this.cards.length === 0) return;
    this.isFlipped = !this.isFlipped;
    this.cardElement.classList.toggle('flipped', this.isFlipped);
  }

  previousCard() {
    if (!this.cards || this.cards.length === 0) return;
    this.currentIndex = (this.currentIndex - 1 + this.cards.length) % this.cards.length;
    this.updateDisplay();
  }

  nextCard() {
    if (!this.cards || this.cards.length === 0) return;
    this.currentIndex = (this.currentIndex + 1) % this.cards.length;
    this.updateDisplay();
  }

  updateDisplay() {
    if (!this.cards || this.cards.length === 0) {
      setFaceText(this.cardFront, "Ni kartic za izbrane filtre 😕");
      setFaceText(this.cardBack,  "Označite vsaj eno kategorijo.");
      this.cardCounter.textContent = 'Kartica 0 od 0';
      if (this.progressBar) this.progressBar.style.width = '0%';
      if (this.directionBadge) { this.directionBadge.textContent = 'PRAZNO'; this.directionBadge.className = 'direction-badge slo-to-eng'; }
      this.prevBtn.disabled = this.nextBtn.disabled = this.audioBtn.disabled = true;
      this.isFlipped = false;
      this.cardElement.classList.remove('flipped');
      return;
    }
    const card = this.cards[this.currentIndex];
    setFaceText(this.cardFront, card.front);
    setFaceText(this.cardBack,  card.back);
    this.isFlipped = false;
    this.cardElement.classList.remove('flipped');
    this.cardCounter.textContent = `Kartica ${this.currentIndex + 1} od ${this.cards.length}`;
    if (this.progressBar) this.progressBar.style.width = ((this.currentIndex+1)/this.cards.length*100)+'%';
    if (this.directionBadge) {
      this.directionBadge.textContent = card.isSloToEng ? 'SLO → EN' : 'EN → SLO';
      this.directionBadge.className   = 'direction-badge ' + (card.isSloToEng ? 'slo-to-eng' : 'eng-to-slo');
    }
    this.prevBtn.disabled = this.nextBtn.disabled = this.audioBtn.disabled = false;
  }
}

// ── Timed App ─────────────────────────────────────────────────────────────────
class TimedApp {
  constructor(cards) {
    this.allCards   = shuffle([...cards]);
    this.levelIndex = 0;
    this.answered   = false;
    this.timer      = null;
    this._autoTimer = null;
    this.overlay    = null;
    this.handleKey  = this.handleKey.bind(this);
    document.addEventListener('keydown', this.handleKey);
    this.startLevel();
  }

  destroy() {
    if (this.timer)      clearInterval(this.timer);
    if (this._autoTimer) clearTimeout(this._autoTimer);
    document.removeEventListener('keydown', this.handleKey);
    this.removeOverlay();
  }

  handleKey(e) {
    if (this.answered && (e.code === 'Space' || e.code === 'ArrowRight')) {
      e.preventDefault(); this.nextQuestion();
    }
  }

  get level() { return TIMED_LEVELS[this.levelIndex]; }

  startLevel() {
    if (this.timer) clearInterval(this.timer);
    if (this._autoTimer) clearTimeout(this._autoTimer);
    this.removeOverlay();
    this.timeLeft     = this.level.timeLimit;
    this.score        = 0;
    this.streak       = 0;
    this.index        = 0;
    this.timerStarted = false;
    this.cards        = shuffle([...this.allCards]);
    this.answered     = false;
    this.timer        = null;
    this.render();
  }

  tick() {
    this.timeLeft--;
    this.updateTimerDisplay();
    if (this.timeLeft <= 0) {
      clearInterval(this.timer); this.timer = null;
      if (this._autoTimer) { clearTimeout(this._autoTimer); this._autoTimer = null; }
      if (this.score >= this.level.target) {
        this.advanceLevel();
      } else {
        this.showGameOver();
      }
    }
  }

  updateTimerDisplay() {
    const el = document.getElementById('timedClock');
    const tm = document.getElementById('timedClockTime');
    if (!el || !tm) return;
    const m = Math.floor(this.timeLeft / 60);
    const s = this.timeLeft % 60;
    tm.textContent = `${m}:${String(s).padStart(2,'0')}`;
    el.className = 'timed-clock';
    if (this.timeLeft <= 10) el.classList.add('danger');
    else if (this.timeLeft <= 25) el.classList.add('warn');
    this.updateScoreDisplay();
  }

  updateScoreDisplay() {
    const sd = document.getElementById('timedScoreDisplay');
    const pf = document.getElementById('timedProgressFill');
    const pl = document.getElementById('timedProgressLabel');
    const st = document.getElementById('timedStreakDisplay');
    if (sd) sd.innerHTML = `<strong>${this.score}</strong> <span>/ ${this.level.target} točk</span>`;
    if (pf) {
      const pct = Math.min(100, Math.round((this.score / this.level.target) * 100));
      pf.style.width = pct + '%';
      pf.style.background = pct >= 100
        ? 'linear-gradient(90deg, #28a745, #ffe066)'
        : `linear-gradient(90deg, ${this.level.color}, ${this.level.glow})`;
    }
    if (pl) {
      const remaining = Math.max(0, this.level.target - this.score);
      pl.textContent = remaining > 0 ? `Manjka še ${remaining} točk` : '🎯 Cilj dosežen!';
    }
    if (st) {
      if (this.streak >= 2) {
        const mult = getMultiplier(this.streak);
        st.innerHTML = `🔥 ${this.streak}× ${mult > 1 ? `<strong>×${mult}</strong>` : ''}`;
        st.style.display = 'inline-flex';
      } else {
        st.style.display = 'none';
      }
    }
  }

  getWrongAnswers(correct, isSloToEng) {
    const cat = getCategory(correct);
    const pool = ALL_UNITS_POOL.length > 0 ? ALL_UNITS_POOL : MASTER_DATA;
    const candidates = [...new Set(
      pool.map(item => isSloToEng
        ? (item.answer   ?? item.english   ?? "")
        : (item.question ?? item.slovenian ?? ""))
        .filter(a => a && a !== correct && getCategory(a) === cat)
    )];
    return shuffle(candidates).slice(0, 3);
  }

  render() {
    const area = document.getElementById('timedArea');
    if (!area) return;
    if (!this.cards || this.cards.length === 0) {
      area.innerHTML = `<div class="quiz-empty">Ni kartic za izbrane filtre 😕</div>`;
      return;
    }

    const card    = this.cards[this.index % this.cards.length];
    const correct = card.back;
    const wrongs  = this.getWrongAnswers(correct, card.isSloToEng);
    const options = shuffle([correct, ...wrongs]);
    const mult    = getMultiplier(this.streak);
    const timeM   = Math.floor(this.timeLeft / 60);
    const timeS   = this.timeLeft % 60;
    const clockCls = this.timeLeft <= 10 ? 'timed-clock danger' : this.timeLeft <= 25 ? 'timed-clock warn' : 'timed-clock';
    const clockContent = this.timerStarted
      ? `<div class="timed-clock-label">Čas</div>
         <div class="timed-clock-time" id="timedClockTime">${timeM}:${String(timeS).padStart(2,'0')}</div>`
      : `<div class="timed-clock-label">Čas</div>
         <div class="timed-clock-time timed-clock-ready" id="timedClockTime">${timeM}:${String(timeS).padStart(2,'0')}</div>
         <div class="timed-clock-waiting">odgovori za start</div>`;
    const pct     = Math.min(100, Math.round((this.score / this.level.target) * 100));
    const streakHTML = this.streak >= 2
      ? `<span class="timed-streak" id="timedStreakDisplay">🔥 ${this.streak}× ${mult > 1 ? `<strong>×${mult}</strong>` : ''}</span>`
      : `<span class="timed-streak" id="timedStreakDisplay" style="display:none"></span>`;

    area.innerHTML = `
      <!-- HEADER -->
      <div class="timed-header">
        <div class="timed-level-badge">
          ${getMedalSVG(this.level.medal, 36)}
          <div>
            <div class="timed-level-name" style="color:${this.level.glow}">
              ${this.level.medal}
            </div>
            <div style="font-size:0.67rem;color:rgba(255,255,255,0.38);margin-top:2px">${this.level.hint}</div>
          </div>
        </div>
        <div class="${clockCls}" id="timedClock">
          ${clockContent}
        </div>
      </div>

      <!-- SCORE ROW -->
      <div class="timed-score-row">
        <div class="timed-score-display" id="timedScoreDisplay">
          <strong>${this.score}</strong> <span>/ ${this.level.target} točk</span>
        </div>
        ${streakHTML}
      </div>

      <!-- PROGRESS BAR -->
      <div class="timed-progress-wrap">
        <div class="timed-progress-fill" id="timedProgressFill"
          style="width:${pct}%;background:linear-gradient(90deg,${this.level.color},${this.level.glow})"></div>
      </div>
      <div class="timed-progress-label" id="timedProgressLabel">
        ${Math.max(0, this.level.target - this.score) > 0 ? `Manjka še ${this.level.target - this.score} točk` : '🎯 Cilj dosežen!'}
      </div>

      <!-- DIRECTION -->
      <div class="quiz-meta">
        <div class="quiz-counter">Vprašanje ${(this.index % this.cards.length) + 1} / ${this.cards.length}</div>
        <div class="quiz-direction-badge ${card.isSloToEng ? 'slo-to-eng' : 'eng-to-slo'}">
          ${card.isSloToEng ? 'SLO → EN' : 'EN → SLO'}
        </div>
      </div>

      <!-- QUESTION -->
      <div class="quiz-question-card">
        <div class="quiz-question-text">${escapeHtml(card.front)}</div>
      </div>

      ${mult > 1 ? `<div class="timed-mult-notify">🔥 Množilnik <strong>×${mult}</strong> aktiven!</div>` : ''}

      <!-- OPTIONS -->
      <div class="quiz-options" id="timedOptions">
        ${options.map((opt, i) => `
          <button class="quiz-option" data-answer="${escapeHtml(opt)}" data-correct="${escapeHtml(correct)}">
            <span class="opt-letter">${['A','B','C','D'][i]}</span>
            <span class="opt-text">${escapeHtml(opt)}</span>
          </button>
        `).join('')}
      </div>

      <div class="quiz-feedback" id="timedFeedback"></div>
      <div class="overlay-penalty-note">❗ Napačen odgovor: −1 točka in ponastavitev niza</div>
    `;

    document.querySelectorAll('#timedOptions .quiz-option').forEach(btn => {
      btn.addEventListener('click', () => this.checkAnswer(btn));
    });
  }

  checkAnswer(btn) {
    if (this.answered) return;
    this.answered = true;

    const selected  = btn.dataset.answer;
    const correct   = btn.dataset.correct;
    const isCorrect = selected === correct;
    const mult      = getMultiplier(this.streak);
    const card = this.cards[this.index % this.cards.length];
    recordWordStat(card.slovenian, card.unitId, isCorrect);

    // Start the countdown on the very first answer
    if (!this.timerStarted) {
      this.timerStarted = true;
      this.timer = setInterval(() => this.tick(), 1000);
    }

    document.querySelectorAll('#timedOptions .quiz-option').forEach(b => {
      b.disabled = true;
      if (b.dataset.answer === correct) b.classList.add('correct');
      else if (b === btn && !isCorrect) b.classList.add('wrong');
    });

    const feedback = document.getElementById('timedFeedback');

    if (isCorrect) {
      SoundFX.correct();
      this.streak++;
      const pts = getMultiplier(this.streak);
      this.score += pts;
      const newMult = getMultiplier(this.streak);
      if (feedback) {
        feedback.className = 'quiz-feedback feedback-correct';
        feedback.innerHTML = `✅ Pravilno! <strong>+${pts} točk${pts > 1 ? ` (×${pts})` : ''}</strong>${newMult > mult ? `<br>🔥 Množilnik ×${newMult} aktiviran!` : this.streak >= 2 ? `<br>🔥 Niz: ${this.streak} zapored!` : ''}`;
      }
    } else {
      SoundFX.wrong();
      this.streak = 0;
      this.score  = Math.max(0, this.score - 1);
      if (feedback) {
        feedback.className = 'quiz-feedback feedback-wrong';
        feedback.innerHTML = `❌ Narobe! <strong>-1 točka</strong> · Pravilen odgovor: <strong>${escapeHtml(correct)}</strong>`;
      }
    }
    this.updateScoreDisplay();

    // Check if target hit mid-question
    if (this.score >= this.level.target && this.timer) {
      clearInterval(this.timer); this.timer = null;
     if (this._autoTimer) { clearTimeout(this._autoTimer); this._autoTimer = null; }
     setTimeout(() => this.advanceLevel(), isCorrect ? 600 : 1800);
     return;
    }

    this._autoTimer = setTimeout(() => this.nextQuestion(), isCorrect ? 500 : 1600);
  }

  nextQuestion() {
    if (this._autoTimer) { clearTimeout(this._autoTimer); this._autoTimer = null; }
    // Stop if time ran out
    if (!this.timer && this.timeLeft <= 0) return;
    this.answered = false;
    this.index++;
    if (this.index >= this.cards.length) {
      this.cards = shuffle([...this.allCards]);
      this.index = 0;
    }
    this.render();
  }

  advanceLevel() {
    if (this._autoTimer) { clearTimeout(this._autoTimer); this._autoTimer = null; }
    this.answered = true;
    if (this.levelIndex >= TIMED_LEVELS.length - 1) {
      this.showVictory();
      return;
    }
    this.showLevelComplete();
  }

  removeOverlay() {
    if (this.overlay && this.overlay.parentNode) {
      this.overlay.parentNode.removeChild(this.overlay);
    }
    this.overlay = null;
  }

  showGameOver() {
    SoundFX.wrong();
    SoundFX.wrong();
    this.removeOverlay();
    const div = document.createElement('div');
    div.className = 'timed-overlay';
    div.innerHTML = `
      <div class="timed-overlay-box">
        <div class="overlay-game-over-title">KONEC IGRE</div>
        <div class="overlay-divider"></div>
        ${getMedalSVG(this.level.medal, 64)}
        <div style="color:rgba(255,255,255,0.55);font-size:0.9rem">
          Raven: <strong style="color:#fff">${this.level.medal}</strong>
        </div>
        <div>
          <div class="overlay-score-label">Zbrane točke</div>
          <div class="overlay-score-big">${this.score}</div>
          <div class="overlay-score-label">cilj: ${this.level.target}</div>
        </div>
        <div class="overlay-subtitle">
          Manjkalo je ${this.level.target - this.score} točk. Poskusi znova! 💪
        </div>
        <button class="overlay-btn overlay-btn-retry" id="retryBtn">↺ Poskusi znova</button>
        <button class="overlay-btn overlay-btn-restart" id="restartBtn">⏮ Začni od začetka</button>
      </div>
    `;
    document.body.appendChild(div);
    this.overlay = div;
    div.querySelector('#retryBtn').addEventListener('click', () => this.startLevel());
    div.querySelector('#restartBtn').addEventListener('click', () => {
      this.levelIndex = 0;
      this.startLevel();
    });
  }

  showLevelComplete() {
    SoundFX.rankUp();
    this.removeOverlay();
    const nextLevel = TIMED_LEVELS[this.levelIndex + 1];
    const div = document.createElement('div');
    div.className = 'timed-overlay';
    div.innerHTML = `
      <div class="timed-overlay-box">
        <div class="overlay-level-complete-title">⭐ Raven opravljena!</div>
        <div class="overlay-divider"></div>
        ${getMedalSVG(this.level.medal, 72)}
        <div class="overlay-score-big" style="color:${this.level.glow}">${this.score}</div>
        <div class="overlay-score-label">točk / cilj ${this.level.target}</div>
        <div style="color:rgba(255,255,255,0.6);font-size:0.9rem;text-align:center">
          Naslednja raven:<br>
          <strong style="color:${nextLevel.glow};font-size:1rem">${nextLevel.medal}</strong><br>
          <span style="font-size:0.8rem;color:rgba(255,255,255,0.4)">${nextLevel.hint}</span>
        </div>
        <button class="overlay-btn overlay-btn-next" id="nextLevelBtn">Naprej ➡️</button>
      </div>
    `;
    document.body.appendChild(div);
    this.overlay = div;
    div.querySelector('#nextLevelBtn').addEventListener('click', () => {
      this.levelIndex++;
      this.startLevel();
    });
  }

  showVictory() {
    SoundFX.rankUp();
    setTimeout(() => SoundFX.rankUp(), 600);
    checkAchievements({ timedGold: true });
    this.removeOverlay();
    const div = document.createElement('div');
    div.className = 'timed-overlay';
    div.innerHTML = `
      <div class="timed-overlay-box">
        <div class="overlay-victory-title" style="color:${this.level.glow}">🏆 PRVAK! 🏆</div>
        <div class="overlay-divider"></div>
        ${getMedalSVG(this.level.medal, 80)}
        <div class="overlay-score-big" style="color:${this.level.glow}">${this.score}</div>
        <div class="overlay-score-label">točk na zlati ravni</div>
        <div class="overlay-subtitle">
          Čestitke! Premagal si vse ravni tekme s časom. 🎖️
        </div>
        <button class="overlay-btn overlay-btn-restart" id="playAgainBtn">🔄 Igraj znova</button>
      </div>
    `;
    document.body.appendChild(div);
    this.overlay = div;
    div.querySelector('#playAgainBtn').addEventListener('click', () => {
      this.levelIndex = 0;
      this.startLevel();
    });
  }
}


// ── Stats Panel ───────────────────────────────────────────────────────────────
function renderStatsPanel() {
  const area = document.getElementById('statsArea');
  if (!area) return;
  const stats = getUnitStats();

  const unitNames = {};
  DATASETS.forEach(d => { unitNames[d.id] = d.name; });
  // Also map url-derived keys like "unit1" from combined loading
  DATASETS.forEach(d => {
    if (d.url) unitNames[d.url.replace(/\.json$/, '')] = d.name;
  });

  const unitKeys = Object.keys(stats).filter(k => k !== '_words');

  if (unitKeys.length === 0) {
    const unlocked0 = getUnlockedAchievements();
    const achHTML0 = `
      <div class="stats-section-title">🏅 Dosežki (${unlocked0.length} / ${ACHIEVEMENTS.length})</div>
      <div class="stats-achievements">
        ${ACHIEVEMENTS.map(a => {
          const done = unlocked0.includes(a.id);
          return `<div class="stats-ach-item${done ? ' ach-done' : ''}">
            <span class="stats-ach-icon">${done ? a.icon : '🔒'}</span>
            <span class="stats-ach-name">${a.name}</span>
            <span class="stats-ach-desc">${done ? a.desc : '???'}</span>
          </div>`;
        }).join('')}
      </div>`;
    area.innerHTML = `
      <div class="stats-title">📊 Tvoj napredek</div>
      <div class="stats-empty">Še ni podatkov o napredku.<br><small>Igraj Kviz ali Tekmo s časom, da se napredek zabeleži.</small> 🎯</div>
      ${achHTML0}`;
    return;
  }

  const unitRowsHTML = unitKeys.map(unitId => {
    const u = stats[unitId];
    const acc = u.attempts > 0 ? Math.round((u.correct / u.attempts) * 100) : 0;
    const color = acc >= 75 ? '#28a745' : acc >= 50 ? '#e0a800' : '#dc3545';
    const glow  = acc >= 75 ? '#4cdb7e' : acc >= 50 ? '#ffe066' : '#ff6b6b';
    const name  = unitNames[unitId] || unitId;
    return `
      <div class="stats-unit-row">
        <div class="stats-unit-header">
          <span class="stats-unit-name">${escapeHtml(name)}</span>
          <span class="stats-unit-acc" style="color:${glow}">${acc}%</span>
        </div>
        <div class="stats-bar-wrap">
          <div class="stats-bar-fill" style="width:${acc}%;background:linear-gradient(90deg,${color},${glow})"></div>
        </div>
        <div class="stats-unit-meta">${u.correct} pravilno / ${u.attempts} skupaj</div>
      </div>`;
  }).join('');

  const words = stats._words || {};
  const weakWords = Object.entries(words)
    .filter(([, d]) => d.attempts >= 2)
    .map(([w, d]) => ({ word: w, ...d, acc: Math.round((d.correct / d.attempts) * 100) }))
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 15);

  let weakHTML = '';
  if (weakWords.length > 0) {
    weakHTML = `
      <div class="stats-section-title">Besede za vadbo 📌</div>
      <div class="stats-weak-list">
        ${weakWords.map(w => {
          const c = w.acc >= 75 ? '#4cdb7e' : w.acc >= 50 ? '#ffe066' : '#ff6b6b';
          const unitLabel = unitNames[w.unitId] || w.unitId;
          return `<div class="stats-weak-item">
            <span class="stats-weak-word">${escapeHtml(w.word)}</span>
            <span class="stats-weak-unit">${escapeHtml(unitLabel)}</span>
            <span class="stats-weak-acc" style="color:${c}">${w.acc}%</span>
          </div>`;
        }).join('')}
      </div>`;
  }

  // Achievements section
  const unlocked = getUnlockedAchievements();
  const achHTML = `
    <div class="stats-section-title">🏅 Dosežki (${unlocked.length} / ${ACHIEVEMENTS.length})</div>
    <div class="stats-achievements">
      ${ACHIEVEMENTS.map(a => {
        const done = unlocked.includes(a.id);
        return `<div class="stats-ach-item${done ? ' ach-done' : ''}">
          <span class="stats-ach-icon">${done ? a.icon : '🔒'}</span>
          <span class="stats-ach-name">${a.name}</span>
          <span class="stats-ach-desc">${done ? a.desc : '???'}</span>
        </div>`;
      }).join('')}
    </div>`;

  area.innerHTML = `
    <div class="stats-title">📊 Tvoj napredek</div>
    <div class="stats-section-title">Točnost po enotah</div>
    <div class="stats-units">${unitRowsHTML}</div>
    ${weakHTML}
    ${achHTML}
    ${jePrijavljen() ? '' : '<button class="stats-reset-btn" id="statsResetBtn">↺ Ponastavi statistiko</button>'}
  `;

  const resetBtn = document.getElementById('statsResetBtn');
  if (resetBtn) resetBtn.addEventListener('click', () => {
    if (confirm('Res želiš ponastaviti vso statistiko napredka?')) {
      localStorage.removeItem(UNIT_STATS_KEY);
      renderStatsPanel();
    }
  });
}

// ── Matching Game ─────────────────────────────────────────────────────────────
class MatchingApp {
  constructor(cards) {
    this.selected      = null;
    this.matched       = new Set();
    this.flipping      = false;
    this.attempts      = 0;
    this.mistakes      = 0;
    this.startTime     = null;
    this.timerInterval = null;

    // Pick up to 8 random pairs
    const picked = shuffle([...cards]).slice(0, 8);
    this.pairs = picked.map((c, i) => ({ id: i, slo: c.slovenian, eng: c.english }));
    this.totalPairs = this.pairs.length;
    this.render();
  }

  destroy() {
    if (this.timerInterval) clearInterval(this.timerInterval);
  }

  startTimer() {
    if (this.startTime !== null) return;
    this.startTime = Date.now();
    this.timerInterval = setInterval(() => this._tickTimer(), 1000);
  }

  _tickTimer() {
    const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
    const m = Math.floor(elapsed / 60), s = elapsed % 60;
    const el = document.getElementById('matchTimer');
    if (el) el.textContent = `${m}:${s.toString().padStart(2,'0')}`;
  }

  render() {
    const area = document.getElementById('matchingArea');
    if (!area) return;
    if (!this.pairs.length) {
      area.innerHTML = `<div class="quiz-empty">Ni kartic za spajanje 😕</div>`;
      return;
    }

    // Build 16 tiles: one slo + one eng per pair, then shuffle
    const tiles = [];
    this.pairs.forEach(p => {
      tiles.push({ pairId: p.id, lang: 'slo', text: p.slo });
      tiles.push({ pairId: p.id, lang: 'eng', text: p.eng });
    });
    const shuffled = shuffle(tiles);

    area.innerHTML = `
      <div class="matching-header">
        <div class="matching-stat">🧩 <span id="matchPairs">0</span> / ${this.totalPairs}</div>
        <div class="matching-stat">⏱️ <span id="matchTimer">0:00</span></div>
        <div class="matching-stat">❌ <span id="matchMistakes">0</span></div>
      </div>
      <div class="matching-hint">Spoji slovensko besedo z angleškim prevodom!</div>
      <div class="matching-grid" id="matchingGrid">
        ${shuffled.map((t, i) => `
          <div class="match-tile" data-pair="${t.pairId}" data-lang="${t.lang}" data-idx="${i}">
            <span class="match-tile-lang">${t.lang === 'slo' ? 'SLO' : 'EN'}</span>
            <span class="match-tile-text">${escapeHtml(t.text)}</span>
          </div>`).join('')}
      </div>`;

    document.querySelectorAll('.match-tile').forEach(tile =>
      tile.addEventListener('click', () => this.handleClick(tile))
    );
  }

  handleClick(tile) {
    if (this.flipping) return;
    const pairId = parseInt(tile.dataset.pair);
    if (this.matched.has(pairId)) return;

    // Deselect if clicking the already-selected tile
    if (tile.classList.contains('selected')) {
      tile.classList.remove('selected');
      this.selected = null;
      return;
    }

    this.startTimer();

    if (!this.selected) {
      tile.classList.add('selected');
      this.selected = tile;
      return;
    }

    // Second tile selected
    const firstPair = parseInt(this.selected.dataset.pair);
    const firstLang = this.selected.dataset.lang;
    const secondLang = tile.dataset.lang;

    if (firstPair === pairId && firstLang !== secondLang) {
      // ✅ Match!
      SoundFX.correct();
      this.matched.add(pairId);
      this.selected.classList.remove('selected');
      this.selected.classList.add('matched');
      tile.classList.add('matched');
      this.selected = null;
      const el = document.getElementById('matchPairs');
      if (el) el.textContent = this.matched.size;
      if (this.matched.size === this.totalPairs) this.gameComplete();
    } else {
      // ❌ No match
      SoundFX.wrong();
      this.attempts++;
      this.mistakes++;
      this.flipping = true;
      tile.classList.add('selected');
      const el = document.getElementById('matchMistakes');
      if (el) el.textContent = this.mistakes;
      const prev = this.selected;
      setTimeout(() => {
        prev.classList.remove('selected');
        tile.classList.remove('selected');
        this.selected = null;
        this.flipping = false;
      }, 750);
    }
  }

  gameComplete() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
    const m = Math.floor(elapsed / 60), s = elapsed % 60;
    const timeStr = `${m}:${s.toString().padStart(2,'0')}`;
    SoundFX.rankUp();
    checkAchievements({ matchingWin: true, matchingPerfect: this.mistakes === 0 });

    setTimeout(() => {
      const area = document.getElementById('matchingArea');
      if (!area) return;
      area.innerHTML = `
        <div class="match-complete">
          <div class="match-complete-icon">🧩</div>
          <h2 class="match-complete-title">Zmaga! 🎉</h2>
          ${this.mistakes === 0 ? '<div class="match-perfect">✨ Brez napake! Odlično!</div>' : ''}
          <div class="match-complete-stats">
            <div class="match-stat-item"><span>⏱️ Čas</span><strong>${timeStr}</strong></div>
            <div class="match-stat-item"><span>❌ Napake</span><strong>${this.mistakes}</strong></div>
            <div class="match-stat-item"><span>🎯 Pari</span><strong>${this.totalPairs}</strong></div>
          </div>
          <button class="btn" id="matchAgainBtn">🔄 Igraj znova</button>
        </div>`;
      document.getElementById('matchAgainBtn').addEventListener('click', () => reinitMatchingApp());
    }, 800);
  }
}

function reinitMatchingApp() {
  if (window.matchingApp) { window.matchingApp.destroy(); window.matchingApp = null; }
  if (MASTER_DATA.length === 0) {
    const area = document.getElementById('matchingArea');
    if (area) area.innerHTML = `<div class="quiz-empty">Najprej naloži nabor kartic 👆</div>`;
    return;
  }
  const cards = applyFilters();
  window.matchingApp = new MatchingApp(cards);
}

function switchMode(mode) {
  currentMode = mode;
  const fcPanel  = document.getElementById('flashcardPanel');
  const qzPanel  = document.getElementById('quizPanel');
  const tmPanel  = document.getElementById('timedPanel');
  const mxPanel  = document.getElementById('matchingPanel');
  const stPanel  = document.getElementById('statsPanel');
  const scoreHUD = document.getElementById('scoreHUD');
  const sel      = document.getElementById('modeSelect');
  if (sel && sel.value !== mode) sel.value = mode;

  if (window.app)         { window.app.destroy();         window.app         = null; }
  if (window.quizApp)     { window.quizApp.destroy();     window.quizApp     = null; }
  if (window.timedApp)    { window.timedApp.destroy();    window.timedApp    = null; }
  if (window.matchingApp) { window.matchingApp.destroy(); window.matchingApp = null; }

  fcPanel.style.display  = 'none';
  qzPanel.style.display  = 'none';
  if (tmPanel) tmPanel.style.display = 'none';
  if (mxPanel) mxPanel.style.display = 'none';
  if (stPanel) stPanel.style.display = 'none';
  scoreHUD.style.display = 'none';

  if (mode === 'flashcard') {
    fcPanel.style.display = 'flex';
    clearDomListeners();
    const cards = applyFilters();
    window.app = new FlashcardApp(cards);
  } else if (mode === 'quiz') {
    qzPanel.style.display  = 'flex';
    scoreHUD.style.display = 'flex';
    reinitQuizApp();
  } else if (mode === 'timed') {
    if (tmPanel) tmPanel.style.display = 'flex';
    reinitTimedApp();
  } else if (mode === 'matching') {
    if (mxPanel) mxPanel.style.display = 'flex';
    reinitMatchingApp();
  } else if (mode === 'stats') {
    if (stPanel) stPanel.style.display = 'flex';
    renderStatsPanel();
  }
}

function reinitFlashcardApp() {
  if (window.app) { window.app.destroy(); window.app = null; }
  clearDomListeners();
  const cards = applyFilters();
  window.app = new FlashcardApp(cards);
}

function reinitQuizApp() {
  if (window.quizApp) { window.quizApp.destroy(); window.quizApp = null; }
  if (MASTER_DATA.length === 0) {
    const area = document.getElementById('quizArea');
    if (area) area.innerHTML = `<div class="quiz-empty">Najprej naloži nabor kartic 👆</div>`;
    return;
  }
  const cards = applyFilters();
  window.quizApp = new QuizApp(cards);
}

function reinitTimedApp() {
  if (window.timedApp) { window.timedApp.destroy(); window.timedApp = null; }
  if (MASTER_DATA.length === 0) {
    const area = document.getElementById('timedArea');
    if (area) area.innerHTML = `<div class="quiz-empty">Najprej naloži nabor kartic 👆</div>`;
    return;
  }
  const cards = applyFilters();
  window.timedApp = new TimedApp(cards);
}


// ── Load full distractor pool from ALL unit files for current subject ─────────
async function loadAllUnitsPool() {
  // Build the pool from all datasets belonging to the current subject
  const subjectDatasets = DATASETS.filter(d => d.subject === currentSubject);
  const urlSet = new Set();
  subjectDatasets.forEach(ds => {
    if (ds.combined) ds.combined.forEach(u => urlSet.add(u));
    else if (ds.url) urlSet.add(ds.url);
  });
  const t = Date.now();
  let combined = [];
  for (const url of urlSet) {
    try {
      const resp = await fetch(url + '?t=' + t);
      if (resp.ok) combined = combined.concat(await resp.json());
    } catch(e) {}
  }
  ALL_UNITS_POOL = combined;
}

// ── Init ──────────────────────────────────────────────────────────────────────
buildSubjectSelect();
const reloadBtn = document.getElementById("reloadBtn");

// Subject change
document.getElementById("subject").addEventListener("change", function() {
  currentSubject = this.value;
  localStorage.setItem(SUBJECT_KEY, currentSubject);
  buildDatasetSelect();
  // Reset cards
  MASTER_DATA = [];
  ALL_UNITS_POOL = [];
  if (window.app)     { window.app.destroy();    window.app     = null; }
  if (window.quizApp) { window.quizApp.destroy(); window.quizApp = null; }
  clearDomListeners();
  const ds = currentDataset();
  if (!ds) {
    setFaceText(document.getElementById('cardFront'), "Ta predmet še nima naborov 📚");
    setFaceText(document.getElementById('cardBack'),  "Kmalu prihaja!");
    ['prevBtn','nextBtn','audioBtn'].forEach(id => { const b = document.getElementById(id); if(b) b.disabled = true; });
    return;
  }
  loadAllUnitsPool().then(() => reloadBtn.click());
});

function clearDomListeners() {
  ['prevBtn','nextBtn','audioBtn','flashcard'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const clone = el.cloneNode(true);
    el.parentNode.replaceChild(clone, el);
  });
}

function reinitApp() {
  if (currentMode === 'flashcard')  reinitFlashcardApp();
  else if (currentMode === 'quiz')  reinitQuizApp();
  else if (currentMode === 'timed') reinitTimedApp();
  else if (currentMode === 'matching') reinitMatchingApp();
}

['chkWords','chkPhrases','chkSentences'].forEach(id => {
  document.getElementById(id).addEventListener('change', () => {
    if (MASTER_DATA.length > 0) reinitApp();
  });
});

reloadBtn.addEventListener("click", async () => {
  const ds = currentDataset();
  if (!ds) return;
  localStorage.setItem(SELECT_KEY, ds.id);
  if (window.app)         { window.app.destroy();         window.app         = null; }
  if (window.quizApp)     { window.quizApp.destroy();     window.quizApp     = null; }
  if (window.timedApp)    { window.timedApp.destroy();    window.timedApp    = null; }
  if (window.matchingApp) { window.matchingApp.destroy(); window.matchingApp = null; }
  clearDomListeners();
  setLoadingUI(true);
  try {
    MASTER_DATA = await fetchRawData(ds);
    if (!MASTER_DATA.length) throw new Error("No cards loaded");
    if (currentMode === 'flashcard') {
      const cards = applyFilters();
      window.app = new FlashcardApp(cards);
    } else if (currentMode === 'quiz') {
      reinitQuizApp();
    } else if (currentMode === 'timed') {
      reinitTimedApp();
    } else if (currentMode === 'matching') {
      reinitMatchingApp();
    }
    // Toolbar collapse is now handled by the toggle button only
  } catch (err) {
    console.error(err);
    setFaceText(document.getElementById('cardFront'), "Napaka pri nalaganju kartic 😢");
    setFaceText(document.getElementById('cardBack'),  "(preveri JSON datoteke)");
  } finally {
    setLoadingUI(false);
  }
});

updateScoreHUD(parseInt(localStorage.getItem(SCORE_KEY) || '0'), 0);
markDailyActivity();
renderStreakBadge();
checkAchievements();
loadDatasets()
  .then(() => {
    buildDatasetSelect();
    if (typeof updateSummary === 'function') updateSummary();
    return loadAllUnitsPool();
  })
  .then(() => reloadBtn.click())
  .catch(err => {
    console.error(err);
    setFaceText(document.getElementById('cardFront'), "Napaka pri nalaganju naborov 😢");
    setFaceText(document.getElementById('cardBack'),  "(preveri nabori.json)");
  });
