/* Brihta-ANG: prijava z Brihta računom, shranjevanje napredka, pregled za učitelja.
 *
 * Računi so isti kot na Šoli in v Brihta-MAT. Vse tri strani so na brihta.github.io,
 * zato si delijo localStorage: kdor je prijavljen na Šoli, je prijavljen tudi tukaj.
 *   brihta_profile_v1  učenec {id, username, emoji, display_name}
 *   sola_ucitelj_v2    učitelj {seja, username, potece}
 *
 * Stanje igre (točke, niz dni, dosežki, statistika) je v ključih anki_*. Ključi vedno
 * pripadajo »lastniku« (anki_lastnik: id učenca ali '' za gosta). Ob prijavi se gostovo
 * stanje odloži v anki_gost_v1 in se ob odjavi vrne, da se dva otroka na isti napravi
 * ne pomešata. Baza: supabase_anglescina.sql.
 *
 * Naloži se PRED script.js (preklop lastnika mora biti narejen, preden script.js bere).
 */
const Racun = (() => {
  const SUPABASE = window.BRIHTA_SUPABASE_TEST   // samo za lokalni preizkus z lažnim strežnikom
    || { url: 'https://ldczgbajbarlgwqzcggh.supabase.co', key: 'sb_publishable_888IYcEb-nSmGO0d67hEwA_rBFuXnv8' };
  const NEDOSEGLJIVO = { nedosegljivo: true };
  const K_UCENEC = 'brihta_profile_v1', K_UCITELJ = 'sola_ucitelj_v2';
  const K_LASTNIK = 'anki_lastnik', K_GOST = 'anki_gost_v1';
  const K = {
    score: 'anki_quiz_score', stats: 'anki_unit_stats', last: 'anki_last_date',
    count: 'anki_daily_streak', max: 'anki_max_streak', ach: 'anki_achievements',
  };
  const ZIVALI = ['🐘','🦁','🦊','🐊','🐬','🦉','🐸','🐢','🦒','🐧','🐝','🐙'];
  const SOLA = 'https://brihta.github.io/sola/';

  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const json = (k, d) => { try { return JSON.parse(ls.get(k) || 'null') ?? d; } catch (e) { return d; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function rpc(fn, params, keepalive) {
    try {
      const r = await fetch(`${SUPABASE.url}/rest/v1/rpc/${fn}`, {
        method: 'POST', keepalive: !!keepalive,
        headers: { apikey: SUPABASE.key, Authorization: `Bearer ${SUPABASE.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(params || {}),
      });
      if (r.status >= 500) return NEDOSEGLJIVO;
      if (!r.ok) return null;
      const t = await r.text();
      return t ? JSON.parse(t) : null;
    } catch (e) { return NEDOSEGLJIVO; }
  }

  // ── Kdo je prijavljen ──
  let ucenec = json(K_UCENEC, null);
  if (!(ucenec && ucenec.id && ucenec.username)) ucenec = null;
  let ucitelj = json(K_UCITELJ, null);
  if (!(ucitelj && ucitelj.seja && ucitelj.username && new Date(ucitelj.potece) > new Date())) ucitelj = null;

  // ── Stanje ↔ ključi ──
  function beri() {
    const stats = json(K.stats, {});
    const words = stats._words || {};
    const units = {};
    Object.keys(stats).forEach(k => { if (k !== '_words') units[k] = stats[k]; });
    return {
      score: parseInt(ls.get(K.score) || '0') || 0,
      streak: { last: ls.get(K.last) || null, count: parseInt(ls.get(K.count) || '0') || 0, max: parseInt(ls.get(K.max) || '0') || 0 },
      achievements: json(K.ach, []),
      units, words,
    };
  }
  function pisi(s) {
    s = s || {};
    const st = s.streak || {};
    ls.set(K.score, String(s.score || 0));
    if (st.last) ls.set(K.last, st.last); else ls.del(K.last);
    ls.set(K.count, String(st.count || 0));
    ls.set(K.max, String(st.max || 0));
    ls.set(K.ach, JSON.stringify(Array.isArray(s.achievements) ? s.achievements : []));
    ls.set(K.stats, JSON.stringify(Object.assign({}, s.units || {}, { _words: s.words || {} })));
  }
  function pocisti() { Object.values(K).forEach(ls.del); }
  const prazno = () => ({ score: 0, streak: {}, achievements: [], units: {}, words: {} });

  // ── Preklop lastnika (sinhrono, pred script.js) ──
  (function preklop() {
    const lastnik = ls.get(K_LASTNIK) || '';
    const zdaj = ucenec ? ucenec.id : '';
    if (lastnik === zdaj) return;
    if (lastnik === '') ls.set(K_GOST, JSON.stringify(beri()));   // gost → učenec: odloži gosta
    if (zdaj === '') pisi(json(K_GOST, prazno()));                 // učenec → gost: vrni gosta
    else pocisti();                                                // drug učenec: začni prazno, baza napolni
    ls.set(K_LASTNIK, zdaj);
  })();

  // ── Sinhronizacija ──
  let verzija = 0, poslana = -1, casovnik = null, vTeku = false, stanjePovezave = 'ok';

  function spremeba() {
    if (!ucenec) return;
    verzija++;
    clearTimeout(casovnik);
    casovnik = setTimeout(shrani, 2500);
  }

  async function shrani(keepalive) {
    if (!ucenec || vTeku || poslana === verzija) return;
    vTeku = true;
    const v = verzija;
    const r = await rpc('ang_shrani', { p_student: ucenec.id, p_stanje: beri() }, keepalive);
    vTeku = false;
    if (r === NEDOSEGLJIVO || !r) {
      stanjePovezave = r === NEDOSEGLJIVO ? 'brez' : 'napaka';
      osveziGumb();
      clearTimeout(casovnik);
      casovnik = setTimeout(shrani, 20000);
      return;
    }
    stanjePovezave = 'ok';
    poslana = v;
    if (verzija === v) { pisi(r); osveziIgro(r); }   // vmes ni bilo novih odgovorov
    else spremeba();
    osveziGumb();
  }

  async function nalozi() {
    if (!ucenec) return;
    verzija++;              // pošlji tudi lokalno stanje: baza vrne združeno
    await shrani();
  }

  function osveziIgro(s) {
    try {
      if (window.quizApp && typeof s.score === 'number') window.quizApp.score = s.score;
      if (typeof updateScoreHUD === 'function') updateScoreHUD(s.score || 0, window.quizApp ? window.quizApp.streak : 0);
      if (typeof renderStreakBadge === 'function') renderStreakBadge();
    } catch (e) {}
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) shrani(true); });
  window.addEventListener('pagehide', () => shrani(true));

  // ── Gumb v orodni vrstici ──
  function osveziGumb() {
    const b = document.getElementById('racunBtn');
    if (!b) return;
    const opozorilo = ucenec && stanjePovezave !== 'ok' ? ' ⚠️' : '';
    if (ucitelj) b.innerHTML = `<span class="rc-av">👨‍🏫</span><span class="rc-ime">${esc(ucitelj.username)}</span>`;
    else if (ucenec) b.innerHTML = `<span class="rc-av">${esc(ucenec.emoji || '🦉')}</span><span class="rc-ime">${esc(ucenec.display_name || ucenec.username)}${opozorilo}</span>`;
    else b.innerHTML = `<span class="rc-av">👤</span><span class="rc-ime">Prijava</span>`;
    b.title = ucenec && stanjePovezave !== 'ok' ? 'Napredek se trenutno ne shranjuje (ni povezave). Poskušam znova.' : 'Račun';
  }

  // ── Okno ──
  function okno(html, siroko) {
    zapri();
    const o = document.createElement('div');
    o.className = 'rc-overlay'; o.id = 'rcOverlay';
    o.innerHTML = `<div class="rc-box${siroko ? ' rc-wide' : ''}" role="dialog" aria-modal="true">
      <button class="rc-x" type="button" aria-label="Zapri">✕</button>${html}</div>`;
    o.addEventListener('click', e => { if (e.target === o || e.target.closest('.rc-x')) zapri(); });
    document.body.appendChild(o);
    return o.querySelector('.rc-box');
  }
  function zapri() { const o = document.getElementById('rcOverlay'); if (o) o.remove(); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') zapri(); });

  function izbiraZivali() {
    const el = document.createElement('div');
    let zap = [];
    el.innerHTML = `<div class="rc-slots"></div><div class="rc-animals">${ZIVALI.map((z, i) => `<button type="button" data-z="${i}" aria-label="${z}">${z}</button>`).join('')}</div>
      <div class="rc-animals-row"><span class="rc-kaj"></span><button type="button" class="rc-link" data-pocisti>⌫ Počisti</button></div>`;
    const izris = () => {
      el.querySelector('.rc-slots').innerHTML = [0, 1, 2, 3].map(i => `<span class="${zap[i] != null ? 'full' : ''}">${zap[i] != null ? ZIVALI[zap[i]] : ''}</span>`).join('');
      el.querySelector('.rc-kaj').textContent = zap.length < 4 ? `Izberi še ${4 - zap.length}` : '✓ Geslo izbrano';
    };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-z]');
      if (b && zap.length < 4) { zap.push(+b.dataset.z); izris(); }
      if (e.target.closest('[data-pocisti]')) { zap = []; izris(); }
    });
    izris();
    return { el, geslo: () => zap.length === 4 ? zap.join(',') : null };
  }

  function odpri(pogled) {
    if (ucitelj && !pogled) return oknoUcitelj();
    if (ucenec && !pogled) return oknoUcenec();
    if (pogled === 'ucitelj') return prijavaUcitelj();
    prijavaUcenec();
  }

  function oknoUcenec() {
    const box = okno(`
      <div class="rc-big">${esc(ucenec.emoji || '🦉')}</div>
      <h2>${esc(ucenec.display_name || ucenec.username)}</h2>
      <p class="rc-sub">Prijavljen/-a kot <b>${esc(ucenec.username)}</b>. Tvoj napredek se shranjuje in ga vidiš na vsaki napravi.</p>
      ${stanjePovezave !== 'ok' ? '<p class="rc-msg">⚠️ Trenutno ni povezave s strežnikom. Vadiš lahko naprej, shranim, ko bo povezava.</p>' : ''}
      <button class="rc-btn rc-btn-sec" type="button" id="rcOdjava">Odjava</button>
      <p class="rc-note">Odjava te odjavi tudi na Šoli in v Brihta-MAT.</p>`);
    box.querySelector('#rcOdjava').addEventListener('click', async () => {
      await shrani();
      ls.del(K_UCENEC);
      location.reload();
    });
  }

  function prijavaUcenec() {
    const box = okno(`
      <div class="rc-big">🦉</div>
      <h2>Prijava</h2>
      <p class="rc-sub">Z istim računom kot na Šoli in v Brihta-MAT.</p>
      <label class="rc-label" for="rcIme">Uporabniško ime</label>
      <input class="rc-input" id="rcIme" autocomplete="username" autocapitalize="none" spellcheck="false">
      <label class="rc-label">Geslo: poklikaj svoje 4 živali</label>
      <div id="rcZivali"></div>
      <button class="rc-btn" type="button" id="rcOk">Prijava</button>
      <div class="rc-msg" id="rcMsg"></div>
      <a class="rc-link" href="${SOLA}" target="_blank" rel="noopener">✨ Še nimaš računa? Ustvari ga na Šoli</a>
      <button class="rc-link" type="button" id="rcUcitelj">👨‍🏫 Prijava za učitelje</button>`);
    const z = izbiraZivali(); box.querySelector('#rcZivali').appendChild(z.el);
    box.querySelector('#rcUcitelj').addEventListener('click', () => odpri('ucitelj'));
    const ok = box.querySelector('#rcOk'), msg = box.querySelector('#rcMsg');
    ok.addEventListener('click', async () => {
      const ime = box.querySelector('#rcIme').value.trim().toLowerCase();
      if (!ime) return void (msg.textContent = 'Vpiši uporabniško ime.');
      if (!z.geslo()) return void (msg.textContent = 'Izberi vse 4 živali.');
      ok.disabled = true; ok.textContent = 'Preverjam …';
      const r = await rpc('login_student', { p_username: ime, p_pin: z.geslo() });
      ok.disabled = false; ok.textContent = 'Prijava';
      if (r === NEDOSEGLJIVO) return void (msg.textContent = 'Strežnik ni dosegljiv. Preveri povezavo.');
      if (!Array.isArray(r) || !r.length) {
        msg.innerHTML = 'Napačno uporabniško ime ali geslo.<br>🙋 Si pozabil/-a geslo? <b>Povej učitelju</b>, ponastavi ti ga.';
        return;
      }
      ls.set(K_UCENEC, JSON.stringify({ id: r[0].id, username: r[0].username, emoji: r[0].emoji, display_name: r[0].display_name }));
      ls.del(K_UCITELJ);
      location.reload();
    });
    setTimeout(() => box.querySelector('#rcIme').focus(), 50);
  }

  function prijavaUcitelj() {
    const box = okno(`
      <div class="rc-big">👨‍🏫</div>
      <h2>Prijava za učitelje</h2>
      <p class="rc-sub">Isti račun kot na Šoli. Učitelj vidi napredek razredov.</p>
      <label class="rc-label" for="rcMail">E-naslov</label>
      <input class="rc-input" id="rcMail" type="email" autocomplete="username">
      <label class="rc-label" for="rcPass">Geslo</label>
      <input class="rc-input" id="rcPass" type="password" autocomplete="current-password">
      <button class="rc-btn" type="button" id="rcOk">Prijava</button>
      <div class="rc-msg" id="rcMsg"></div>
      <button class="rc-link" type="button" id="rcNazaj">← Prijava za učence</button>`);
    box.querySelector('#rcNazaj').addEventListener('click', () => odpri('ucenec'));
    const ok = box.querySelector('#rcOk'), msg = box.querySelector('#rcMsg');
    ok.addEventListener('click', async () => {
      const mail = box.querySelector('#rcMail').value.trim(), pass = box.querySelector('#rcPass').value;
      if (!mail || !pass) return void (msg.textContent = 'Vpiši e-naslov in geslo.');
      ok.disabled = true; ok.textContent = 'Preverjam …';
      const r = await rpc('sola_ucitelj_prijava', { p_email: mail, p_password: pass });
      ok.disabled = false; ok.textContent = 'Prijava';
      if (r === NEDOSEGLJIVO) return void (msg.textContent = 'Strežnik ni dosegljiv.');
      const x = Array.isArray(r) && r[0];
      if (!x || !x.seja) {
        return void (msg.textContent = x && x.napaka === 'NEPOTRJEN' ? 'Račun še ni potrjen.'
          : x && x.napaka === 'ZAMENJAJ_GESLO' ? 'Najprej se prijavi v Brihta-MAT in zamenjaj začetno geslo.'
          : 'Napačen e-naslov ali geslo.');
      }
      ls.set(K_UCITELJ, JSON.stringify({ seja: x.seja, username: x.username, potece: x.potece }));
      ls.del(K_UCENEC);
      location.reload();
    });
    setTimeout(() => box.querySelector('#rcMail').focus(), 50);
  }

  // ── Učitelj: pregled razreda ──
  const odstotek = (pr, odg) => odg ? Math.round(pr / odg * 100) : null;
  const barva = p => p == null ? '' : p >= 80 ? 'rc-ok' : p >= 60 ? 'rc-mid' : 'rc-low';
  function kdaj(iso) {
    if (!iso) return '—';
    const d = new Date(iso), dni = Math.floor((Date.now() - d) / 86400000);
    return dni <= 0 ? 'danes' : dni === 1 ? 'včeraj' : dni < 7 ? `pred ${dni} dnevi` : d.toLocaleDateString('sl-SI', { day: 'numeric', month: 'numeric' });
  }
  function angleskoZa(slo) {
    const pool = (typeof ALL_UNITS_POOL !== 'undefined' && ALL_UNITS_POOL) || [];
    const x = pool.find(i => i.question === slo);
    return x ? x.answer : '';
  }
  function imeEnote(id) {
    const d = (typeof DATASETS !== 'undefined' ? DATASETS : []).find(x => x.id === id || (x.url && x.url.replace(/\.json$/, '') === id));
    return d ? d.name : id;
  }

  async function oknoUcitelj() {
    const box = okno(`
      <h2>📊 Napredek razredov</h2>
      <p class="rc-sub">Prijavljen kot <b>${esc(ucitelj.username)}</b>. Šteje se vaja prijavljenih učencev (kviz, tekma, povezovanje).</p>
      <div class="rc-row"><select class="rc-input rc-sel" id="rcRazred"><option>Nalagam …</option></select>
        <button class="rc-btn rc-btn-sec rc-small" type="button" id="rcOdjava">Odjava</button></div>
      <div id="rcVsebina"></div>`, true);
    box.querySelector('#rcOdjava').addEventListener('click', async () => {
      await rpc('sola_ucitelj_odjava', { p_seja: ucitelj.seja });
      ls.del(K_UCITELJ); location.reload();
    });
    const sel = box.querySelector('#rcRazred'), vs = box.querySelector('#rcVsebina');
    const r = await rpc('ang_razredi', { p_seja: ucitelj.seja });
    if (!Array.isArray(r)) {
      sel.innerHTML = '';
      vs.innerHTML = `<p class="rc-msg">${r === NEDOSEGLJIVO ? 'Strežnik ni dosegljiv.' : 'Seja je potekla. Odjavi se in se prijavi znova.'}</p>`;
      return;
    }
    if (!r.length) { sel.innerHTML = ''; vs.innerHTML = '<p class="rc-sub">Ni še nobenega učenca.</p>'; return; }
    const shranjen = ls.get('anki_ucitelj_razred');
    sel.innerHTML = r.map(x => `<option value="${esc(x.razred)}">${esc(x.razred === 'OBISK' ? 'Obiskovalci' : x.razred)} · vadilo ${x.vadilo}/${x.ucencev}</option>`).join('');
    if (shranjen && r.some(x => x.razred === shranjen)) sel.value = shranjen;
    else { const z = r.find(x => x.vadilo > 0); if (z) sel.value = z.razred; }
    const prikazi = async () => {
      ls.set('anki_ucitelj_razred', sel.value);
      vs.innerHTML = '<p class="rc-sub">Nalagam …</p>';
      const d = await rpc('ang_razred', { p_seja: ucitelj.seja, p_razred: sel.value });
      if (!d || d === NEDOSEGLJIVO) { vs.innerHTML = '<p class="rc-msg">Ni podatkov (strežnik ali seja).</p>'; return; }
      vs.innerHTML = izrisRazreda(d);
    };
    sel.addEventListener('change', prikazi);
    prikazi();
  }

  function izrisRazreda(d) {
    const ucenci = d.ucenci || [];
    const enote = [...new Set(ucenci.flatMap(u => Object.keys(u.enote || {})))].sort((a, b) => a.localeCompare(b, 'sl', { numeric: true }));
    const vadili = ucenci.filter(u => u.odgovorov > 0).length;
    const vrstice = ucenci.map(u => {
      const p = odstotek(u.pravilnih, u.odgovorov);
      return `<tr class="${u.odgovorov ? '' : 'rc-nic'}">
        <td class="rc-uc"><span>${esc(u.emoji || '🦉')}</span> ${esc(u.ime)}</td>
        <td class="rc-num">${u.teden || '—'}</td>
        <td class="rc-num">${u.odgovorov || '—'}</td>
        <td class="rc-num"><span class="rc-pill ${barva(p)}">${p == null ? '—' : p + ' %'}</span></td>
        ${enote.map(e => { const x = (u.enote || {})[e]; const q = x ? odstotek(x.correct, x.attempts) : null;
          return `<td class="rc-num"><span class="rc-pill ${barva(q)}" title="${x ? `${x.correct}/${x.attempts}` : ''}">${q == null ? '·' : q}</span></td>`; }).join('')}
        <td class="rc-num">${u.dni || '—'}</td>
        <td class="rc-num">${kdaj(u.zadnjic)}</td>
      </tr>`;
    }).join('');
    const tezke = (d.tezke || []).map(t => {
      const p = odstotek(t.pravilnih, t.odgovorov), en = angleskoZa(t.beseda);
      return `<li><span class="rc-pill ${barva(p)}">${p} %</span> <b>${esc(en || t.beseda)}</b>${en ? ` <span class="rc-dim">= ${esc(t.beseda)}</span>` : ''}
        <span class="rc-dim">· ${esc(imeEnote(t.enota))} · ${t.odgovorov} odg., ${t.ucencev} uč.</span></li>`;
    }).join('');
    return `
      <p class="rc-sub">Vadilo je <b>${vadili}</b> od ${ucenci.length} učencev.</p>
      <div class="rc-table-wrap"><table class="rc-table">
        <thead><tr><th>Učenec</th><th title="Odgovorov v zadnjih 7 dneh">Ta teden</th><th>Skupaj</th><th>Točnost</th>
          ${enote.map(e => `<th title="Točnost v %">${esc(imeEnote(e))}</th>`).join('')}<th title="Število dni z vajo">Dni</th><th>Zadnjič</th></tr></thead>
        <tbody>${vrstice}</tbody></table></div>
      <h3>🧗 Najtežje besede v razredu</h3>
      ${tezke ? `<ul class="rc-tezke">${tezke}</ul>` : '<p class="rc-sub">Še premalo odgovorov (beseda pride na seznam po 3 odgovorih).</p>'}`;
  }

  // ── Zagon ──
  function zazeni() {
    const top = document.querySelector('.toolbar-top');
    if (top && !document.getElementById('racunBtn')) {
      const b = document.createElement('button');
      b.type = 'button'; b.id = 'racunBtn'; b.className = 'racun-btn';
      b.addEventListener('click', e => { e.stopPropagation(); odpri(); });
      top.insertBefore(b, document.getElementById('toolbarToggle'));
    }
    osveziGumb();
    nalozi();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', zazeni); else zazeni();

  return {
    spremeba, odpri,
    get ucenec() { return ucenec; },
    get ucitelj() { return ucitelj; },
  };
})();
