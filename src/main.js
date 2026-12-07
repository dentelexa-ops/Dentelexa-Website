import './style.css';
import { SIGNUP_URL, LOGIN_URL, CONTACT_EMAIL, WHATSAPP_NUMBER } from './config.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------------- Links from config ---------------- */
$$('[data-signup]').forEach((a) => { a.href = SIGNUP_URL; });
if (LOGIN_URL) $$('[data-login]').forEach((a) => { a.href = LOGIN_URL; a.hidden = false; });
const mailBtn = $('#mailBtn');
if (CONTACT_EMAIL) { mailBtn.href = `mailto:${CONTACT_EMAIL}`; $('#mailText').textContent = CONTACT_EMAIL; } else mailBtn.hidden = true;
if (WHATSAPP_NUMBER) {
  const wa = $('#waBtn');
  wa.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi, I'd like a demo of Dentelexa for my clinic.")}`;
  wa.hidden = false;
}
$('#year').textContent = new Date().getFullYear();

/* ---------------- Nav: glass on scroll, light over light sections ---------------- */
const nav = $('#nav');
const darkZones = $$('.hero, .dark, .footer');
const progress = $('#progressBar');
const navLinks = $$('.nav-links a');
const linkTargets = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);

let ticking = false;
function onScroll() {
  ticking = false;
  const y = window.scrollY;
  nav.classList.toggle('scrolled', y > 20);
  const probe = 40; // nav centre line
  const overDark = darkZones.some((el) => { const r = el.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe; });
  nav.classList.toggle('light', !overDark);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

  // Active nav link
  let current = null;
  for (const t of linkTargets) if (t.getBoundingClientRect().top < window.innerHeight * 0.4) current = t;
  navLinks.forEach((a) => a.classList.toggle('active', current && a.getAttribute('href') === `#${current.id}`));

  updateJourney();
  updatePhone();
}
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
window.addEventListener('scrollend', onScroll);
window.addEventListener('resize', () => { onScroll(); placeInk(); placeToggle(); });

// Mobile menu
const toggle = $('#navToggle');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
});
navLinks.forEach((a) => a.addEventListener('click', () => {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.querySelector('use').setAttribute('href', '#i-menu');
}));

/* ---------------- Reveal on scroll (with sibling stagger) ---------------- */
const revealObs = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in');
    revealObs.unobserve(e.target);
  }
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
$$('[data-reveal]').forEach((el) => {
  const sibs = $$(':scope > [data-reveal]', el.parentElement);
  const i = sibs.indexOf(el);
  if (i > 0) el.style.setProperty('--d', `${Math.min(i, 6) * 0.08}s`);
  revealObs.observe(el);
});

/* ---------------- Counters ---------------- */
const countObs = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    countObs.unobserve(e.target);
    const end = Number(e.target.dataset.count);
    if (still) { e.target.textContent = end; continue; }
    const t0 = performance.now();
    const dur = 1600;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      e.target.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}, { threshold: 0.6 });
$$('[data-count]').forEach((el) => countObs.observe(el));

/* ---------------- Marquee: duplicate for a seamless loop ---------------- */
const track = $('.marquee-track');
[...track.children].forEach((c) => { const d = c.cloneNode(true); d.setAttribute('aria-hidden', 'true'); track.appendChild(d); });

/* ---------------- Typing effect in the command bar ---------------- */
$$('.typing').forEach((el) => {
  const words = el.dataset.words.split('|');
  if (still) { el.textContent = words[0]; return; }
  let w = 0, i = 0, del = false;
  const tick = () => {
    const word = words[w];
    i += del ? -1 : 1;
    el.textContent = word.slice(0, i);
    let wait = del ? 40 : 85;
    if (!del && i === word.length) { del = true; wait = 1600; }
    else if (del && i === 0) { del = false; w = (w + 1) % words.length; wait = 350; }
    setTimeout(tick, wait);
  };
  tick();
});

/* ---------------- 3D tilt + cursor spotlight ---------------- */
if (finePointer && !still) {
  $$('.tilt').forEach((el) => {
    const max = el.classList.contains('plan') ? 5 : 7;
    let raf = 0;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const lift = el.classList.contains('plan-hot') ? ' translateY(-12px)' : '';
        el.style.transform = `perspective(1000px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg)${lift}`;
        el.style.setProperty('--mx', `${px * 100}%`);
        el.style.setProperty('--my', `${py * 100}%`);
      });
    });
    el.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); el.style.transform = ''; });
  });

  // Magnetic primary button
  $$('.magnetic').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.15}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });

  // Hero floating cards: depth parallax
  const cards = $$('.float-card');
  window.addEventListener('pointermove', (e) => {
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    for (const c of cards) {
      const d = Number(c.dataset.depth || 30);
      c.style.transform = `translate3d(${x * d}px, ${y * d}px, 0) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
    }
  }, { passive: true });
}

/* ---------------- Journey: active step follows scroll ---------------- */
const steps = $$('#journeySteps li');
const jFill = $('#journeyFill');
const jNow = $('#journeyNow');
function updateJourney() {
  if (!steps.length) return;
  const mid = window.innerHeight * 0.55;
  let active = -1;
  steps.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) active = i; });
  steps.forEach((s, i) => s.classList.toggle('on', i === active));
  const idx = Math.max(0, active);
  jFill.style.transform = `scaleX(${(active + 1) / steps.length})`;
  jNow.textContent = String(idx + 1).padStart(2, '0');
}

/* ---------------- Patient app phone: rotates as it scrolls through ---------------- */
const phoneScene = $('#phoneScene');
const phone = $('.phone');
let pointerTilt = { x: 0, y: 0 };
function updatePhone() {
  if (still || !phone) return;
  const r = phoneScene.getBoundingClientRect();
  const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight));
  phone.style.setProperty('--ry', `${-18 + p * 26 + pointerTilt.x * 12}deg`);
  phone.style.setProperty('--rx', `${8 + p * -6 + pointerTilt.y * -8}deg`);
}
if (finePointer && phoneScene) {
  phoneScene.addEventListener('pointermove', (e) => {
    const r = phoneScene.getBoundingClientRect();
    pointerTilt = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 };
    updatePhone();
  });
  phoneScene.addEventListener('pointerleave', () => { pointerTilt = { x: 0, y: 0 }; updatePhone(); });
}

/* ---------------- Workspace tabs ---------------- */
const tabs = $$('[role="tab"]');
const ink = $('.tab-ink');
function placeInk() {
  const sel = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  if (!sel) return;
  ink.style.width = `${sel.offsetWidth}px`;
  ink.style.transform = `translateX(${sel.offsetLeft}px)`;
}
function selectTab(tab, focus) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $(`#${t.getAttribute('aria-controls')}`).hidden = !on;
  }
  if (focus) tab.focus();
  tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  placeInk();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectTab(t));
  t.addEventListener('keydown', (e) => {
    const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (k) { e.preventDefault(); selectTab(tabs[(i + k + tabs.length) % tabs.length], true); }
  });
});

/* ---------------- Pricing toggle ---------------- */
const cycleBtns = $$('[data-cycle]');
const tInk = $('.toggle-ink');
function placeToggle() {
  const on = cycleBtns.find((b) => b.classList.contains('on'));
  tInk.style.width = `${on.offsetWidth}px`;
  tInk.style.transform = `translateX(${on.offsetLeft - 5}px)`;
  tInk.style.left = '5px';
}
cycleBtns.forEach((b) => b.addEventListener('click', () => {
  const cycle = b.dataset.cycle;
  cycleBtns.forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  $$('.price b, .price small').forEach((el) => {
    el.textContent = el.dataset[cycle];
    if (el.tagName === 'B') { el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); }
  });
  $$('[data-year-only]').forEach((el) => { el.hidden = cycle !== 'year'; });
  placeToggle();
}));

/* ---------------- Demo form → email ---------------- */
$('#demoForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const req = $$('[required]', f);
  let ok = true;
  for (const el of req) { const bad = !el.value.trim(); el.classList.toggle('bad', bad); if (bad && ok) { el.focus(); ok = false; } }
  const note = $('#formNote');
  if (!ok) { note.textContent = 'Please fill in your name, clinic and mobile.'; return; }
  const fd = new FormData(f);
  const d = Object.fromEntries(fd);
  const wants = fd.getAll('interest');
  const body = `Name: ${d.name}\nClinic: ${d.clinic}\nMobile: ${d.phone}\nBranches: ${d.branches}\nCity: ${d.city || ''}${wants.length ? `\nInterested in: ${wants.join(', ')}` : ''}\n\nI'd like a demo of Dentelexa.`;
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Dentelexa demo: ${d.clinic}`)}&body=${encodeURIComponent(body)}`;
  note.textContent = 'Thanks! Your email app should open now. Send the message and we\'ll get back to you.';
});

/* ---------------- 3D scenes (lazy) ---------------- */
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
const webgl = hasWebGL();
if (!webgl) document.documentElement.classList.add('no-webgl');

const heroStage = $('#heroStage');
if (webgl) {
  const startHero = () => import('./hero.js').then(({ initHero }) => initHero(heroStage)).catch(() => heroStage.classList.add('no-webgl'));
  if (document.readyState === 'complete') startHero(); else window.addEventListener('load', startHero, { once: true });
}

const archStage = $('#archStage');
const archObs = new IntersectionObserver(async ([e]) => {
  if (!e.isIntersecting) return;
  archObs.disconnect();
  if (!webgl) return;
  try {
    const { initArch, CONDITIONS } = await import('./arch.js');
    const tip = $('#archTip');
    const legend = $('#archLegend');
    const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
    legend.innerHTML = CONDITIONS.map((c) => `<li data-k="${c.key}"><i style="background:${hex(c.color)};color:${hex(c.color)}"></i>${c.label}<b>0</b></li>`).join('');
    let prev = {};
    const api = initArch(archStage, {
      onHover(h) {
        if (!h) { tip.hidden = true; return; }
        tip.hidden = false;
        tip.innerHTML = `<b>#${h.fdi}</b> ${h.name}<br>${h.condition}`;
        tip.style.left = `${h.x}px`;
        tip.style.top = `${h.y}px`;
      },
      onChange(state) {
        const counts = {};
        Object.values(state).forEach((k) => { counts[k] = (counts[k] || 0) + 1; });
        for (const c of CONDITIONS) {
          const b = $(`li[data-k="${c.key}"] b`, legend);
          const n = counts[c.key] || 0;
          if (prev[c.key] !== undefined && prev[c.key] !== n) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
          b.textContent = n;
        }
        prev = counts;
      },
    });
    $('#archReset').addEventListener('click', () => api.reset());
  } catch {
    document.documentElement.classList.add('no-webgl');
  }
}, { rootMargin: '400px' });
archObs.observe(archStage);

/* ---------------- Init ---------------- */
onScroll();
placeInk();
placeToggle();
document.fonts?.ready.then(() => { placeInk(); placeToggle(); });
