// Majhni pomočniki za izris.

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function premesaj(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

export const casStr = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Prvi del pri »Miš / Miši« (za izgovorjavo in kratek prikaz).
export const prviDel = t => String(t || '').split('/')[0].trim();

let toastVrsta = Promise.resolve();
export function toast(html, { cas = 3200, vrsta = '' } = {}) {
  toastVrsta = toastVrsta.then(() => new Promise(done => {
    const t = document.createElement('div');
    t.className = 'toast ' + vrsta;
    t.innerHTML = html;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('on'));
    setTimeout(() => { t.classList.remove('on'); setTimeout(() => { t.remove(); done(); }, 350); }, cas);
  }));
}

// Konfeti iz emojijev (brez knjižnic).
export function konfeti(n = 28) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const znaki = ['🎉', '⭐', '✨', '🎈', '💛', '🌟'];
  const box = document.createElement('div');
  box.className = 'konfeti';
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.textContent = znaki[i % znaki.length];
    s.style.left = Math.random() * 100 + 'vw';
    s.style.animationDelay = Math.random() * 0.6 + 's';
    s.style.fontSize = 16 + Math.random() * 18 + 'px';
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3200);
}

// Medalja (SVG) za rang.
export function medalja(barva, velikost = 44) {
  const s = velikost;
  return `<svg class="medalja" width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M20 4h10l4 18h-10z" fill="#e5484d"/><path d="M44 4H34l-4 18h10z" fill="#2f6fed"/>
    <circle cx="32" cy="40" r="20" fill="${barva}" stroke="rgba(0,0,0,.18)" stroke-width="2"/>
    <circle cx="32" cy="40" r="14" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>
    <path d="M32 30l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3 1.2-6.8-5-4.9 6.9-1z" fill="rgba(255,255,255,.92)"/>
  </svg>`;
}
