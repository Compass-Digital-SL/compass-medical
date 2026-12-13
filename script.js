// Fernline Medical Centre, a Compass Digital concept.
// Contact details live in CONFIG. Replace them before a real launch.

const CONFIG = {
  brand: 'Fernline Medical Centre',
  whatsapp: '94763651998',
  whatsappDisplay: '+94 76 365 1998',
  phone: '+94763651998',
  phoneDisplay: '+94 76 365 1998',
  email: 'info@compassdigital.space',
  address: 'Colombo, Sri Lanka',
  hours: 'Opening hours to be added',
};

const STEPS = ['Arrive', 'Triage', 'Doctor', 'Tests', 'Pharmacy', 'Home'];
const CHAPTERS = STEPS.length;
const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const visit = document.querySelector('#visit');
const inside = document.querySelector('#inside');
const request = document.querySelector('#request');
const chapters = [...document.querySelectorAll('.ch')];
const tabs = [...document.querySelectorAll('[data-tab]')];
const flap = document.querySelector('[data-flap]');
const queueStep = document.querySelector('[data-queue-step]');
const trace = document.querySelector('.trace-svg');
const canvas = document.querySelector('.scene');
const state = { s: 0, px: 0, py: 0 };
const pointer = { x: 0, y: 0 };
const layout = { visitTop: 0, visitRun: 1, visitEnd: 0, insideTop: 0, requestTop: 0 };
let scene = null;
let shownQueue = '06';
let ticking = false;

root.classList.replace('no-js', 'js');

/* Contacts */
document.querySelectorAll('[data-contact]').forEach((el) => {
  const kind = el.dataset.contact;
  if (kind === 'wa') { el.href = `https://wa.me/${CONFIG.whatsapp}`; el.textContent = `WhatsApp ${CONFIG.whatsappDisplay}`; el.target = '_blank'; el.rel = 'noopener'; }
  if (kind === 'phone') { el.href = `tel:${CONFIG.phone}`; el.textContent = CONFIG.phoneDisplay; }
  if (kind === 'email') { el.href = `mailto:${CONFIG.email}`; el.textContent = CONFIG.email; }
  if (kind === 'address') el.textContent = CONFIG.address;
  if (kind === 'hours') el.textContent = CONFIG.hours;
});

/* Layout and scroll */
function measure() {
  const y = scrollY;
  layout.visitTop = visit.getBoundingClientRect().top + y;
  layout.visitRun = Math.max(1, visit.offsetHeight - innerHeight);
  layout.visitEnd = layout.visitTop + visit.offsetHeight;
  layout.insideTop = inside.getBoundingClientRect().top + y;
  layout.requestTop = request.getBoundingClientRect().top + y;
}

function setQueue(num, step) {
  if (num !== shownQueue) {
    shownQueue = num;
    flap.classList.remove('is-flip');
    void flap.offsetWidth;
    flap.textContent = num;
    if (!reduceMotion.matches) flap.classList.add('is-flip');
  }
  if (queueStep.textContent !== step) queueStep.textContent = step;
}

function setTab(index) {
  tabs.forEach((t, i) => {
    if (i === index) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    t.classList.toggle('is-done', i < index);
  });
}

function sectionIndex(y) {
  const mid = y + innerHeight * 0.5;
  if (mid >= layout.requestTop) return 7;
  if (mid >= layout.insideTop) return 6;
  return -1;
}

function update3D() {
  const y = scrollY;
  state.s = y < layout.visitTop
    ? Math.max(0, y / Math.max(1, layout.visitTop))
    : 1 + CHAPTERS * Math.min(1, (y - layout.visitTop) / layout.visitRun);
  const g = Math.min(Math.max(state.s - 1, 0), CHAPTERS - 1e-4);
  const i = Math.floor(g);
  const t = g - i;
  chapters.forEach((ch, j) => ch.classList.toggle('is-on', state.s >= 1 && j === i && t > 0.3 && t < 0.9));
  const after = sectionIndex(y);
  if (after === 7) { setQueue('00', 'Your turn'); setTab(7); }
  else if (after === 6) { setQueue('00', 'Inside a visit'); setTab(6); }
  else { setQueue(String(CHAPTERS - i).padStart(2, '0'), STEPS[i]); setTab(state.s < 0.6 ? -1 : i); }
  const live = y < layout.visitEnd;
  root.classList.toggle('scene-off', !live);
  if (scene) { if (live) scene.play(); else scene.pause(); }
}

function updateFlat() {
  const y = scrollY;
  const p = Math.min(1, Math.max(0, (y + innerHeight * 0.6 - layout.visitTop) / Math.max(1, visit.offsetHeight)));
  trace.style.setProperty('--draw', reduceMotion.matches ? 1 : p.toFixed(4));
  let current = 0;
  chapters.forEach((ch, j) => {
    const r = ch.getBoundingClientRect();
    if (r.top < innerHeight * 0.85) ch.classList.add('is-seen');
    if (r.top < innerHeight * 0.55) current = j;
  });
  const after = sectionIndex(y);
  if (after === 7) { setQueue('00', 'Your turn'); setTab(7); }
  else if (after === 6) { setQueue('00', 'Inside a visit'); setTab(6); }
  else { setQueue(String(CHAPTERS - current).padStart(2, '0'), STEPS[current]); setTab(y + innerHeight * 0.5 < layout.visitTop ? -1 : current); }
}

function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    if (root.classList.contains('gl')) update3D(); else updateFlat();
    tiltLightbox();
  });
}

addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { measure(); onScroll(); });

/* Tabs: in 3D mode the chapters live inside one pinned stage, so scroll to each one's place in the run */
tabs.forEach((tab) => {
  tab.addEventListener('click', (e) => {
    const i = Number(tab.dataset.tab);
    if (!root.classList.contains('gl') || i > 5) return;
    e.preventDefault();
    measure();
    scrollTo({ top: layout.visitTop + layout.visitRun * ((i + 0.62) / CHAPTERS), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    chapters[i].setAttribute('tabindex', '-1');
    chapters[i].focus({ preventScroll: true });
  });
});

/* Pointer: parallax for the scene and the light-box wall */
const lightbox = document.querySelector('[data-lightbox]');
function tiltLightbox() {
  if (reduceMotion.matches) return;
  const r = lightbox.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
  lightbox.style.setProperty('--rx', `${(k * 10 - pointer.y * 4).toFixed(2)}deg`);
  lightbox.style.setProperty('--ry', `${(pointer.x * 7).toFixed(2)}deg`);
}
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  pointer.x = e.clientX / innerWidth * 2 - 1;
  pointer.y = e.clientY / innerHeight * 2 - 1;
  state.px = pointer.x;
  state.py = -pointer.y;
  tiltLightbox();
}, { passive: true });

/* Drag to turn the stethoscope */
let dragX = null;
canvas.addEventListener('pointerdown', (e) => { dragX = e.clientX; canvas.classList.add('is-drag'); if (e.pointerType !== 'touch') canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (dragX === null || !scene) return; scene.turn(e.clientX - dragX); dragX = e.clientX; });
const endDrag = () => { dragX = null; canvas.classList.remove('is-drag'); };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

/* Request card */
const form = document.querySelector('[data-vcard]');
const summary = document.querySelector('[data-summary]');
const summaryList = document.querySelector('[data-summary-list]');
const statusLine = document.querySelector('[data-status]');
const daysBox = document.querySelector('[data-days]');
const sendWa = document.querySelector('[data-send="wa"]');
const sendMail = document.querySelector('[data-send="mail"]');
const dayName = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const dayFull = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

for (let d = 0; d < 7; d += 1) {
  const date = new Date();
  date.setDate(date.getDate() + d);
  const label = document.createElement('label');
  label.className = 'chip';
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = 'day';
  input.value = dayFull.format(date);
  const span = document.createElement('span');
  const b = document.createElement('b');
  b.textContent = String(date.getDate());
  const small = document.createElement('small');
  small.textContent = d === 0 ? 'Today' : d === 1 ? 'Tmrw' : dayName.format(date);
  span.append(b, small);
  label.append(input, span);
  daysBox.append(label);
}

function turnTo(side) {
  form.classList.toggle('is-back', side === 'back');
  const face = form.querySelector(`[data-face="${side}"]`);
  const first = face.querySelector('input:checked, input, textarea');
  setTimeout(() => first && first.focus({ preventScroll: true }), reduceMotion.matches ? 0 : 420);
}

function showError(id, on, input) {
  document.getElementById(id).hidden = !on;
  if (input) input.setAttribute('aria-invalid', on ? 'true' : 'false');
}

function checkFront() {
  const reason = form.elements.reason.value;
  const day = form.elements.day.value;
  showError('e-reason', !reason);
  showError('e-day', !day);
  if (!reason) { form.querySelector('[name="reason"]').focus(); return false; }
  if (!day) { form.querySelector('[name="day"]').focus(); return false; }
  return true;
}

function checkBack() {
  const name = form.elements.name;
  const phone = form.elements.phone;
  const nameBad = name.value.trim().length < 2;
  const phoneBad = phone.value.replace(/\D/g, '').length < 9;
  showError('e-name', nameBad, name);
  showError('e-phone', phoneBad, phone);
  if (nameBad) { name.focus(); return false; }
  if (phoneBad) { phone.focus(); return false; }
  return true;
}

form.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-turn]');
  if (!btn) return;
  if (btn.dataset.turn === 'back' && !checkFront()) return;
  turnTo(btn.dataset.turn);
});
form.addEventListener('change', (e) => {
  if (e.target.name === 'reason') showError('e-reason', false);
  if (e.target.name === 'day') showError('e-day', false);
});
form.addEventListener('input', (e) => {
  if (e.target.name === 'name' && e.target.getAttribute('aria-invalid') === 'true') showError('e-name', e.target.value.trim().length < 2, e.target);
  if (e.target.name === 'phone' && e.target.getAttribute('aria-invalid') === 'true') showError('e-phone', e.target.value.replace(/\D/g, '').length < 9, e.target);
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!checkFront()) { turnTo('front'); return; }
  if (!checkBack()) return;
  const f = form.elements;
  const rows = [
    ['Reason', f.reason.value],
    ['Day', f.day.value],
    ['Time', f.time.value],
    ['For', f.for.value],
    ['Name', f.name.value.trim()],
    ['Phone', f.phone.value.trim()],
  ];
  if (f.note.value.trim()) rows.push(['Note', f.note.value.trim()]);
  summaryList.replaceChildren(...rows.flatMap(([k, v]) => {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    return [dt, dd];
  }));
  const text = [`Visit request for ${CONFIG.brand}`, ...rows.map(([k, v]) => `${k}: ${v}`), '', 'This is a request, not a confirmed booking.'].join('\n');
  sendWa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
  sendMail.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(`Visit request: ${f.reason.value}, ${f.day.value}`)}&body=${encodeURIComponent(text)}`;
  form.hidden = true;
  summary.hidden = false;
  summary.focus();
  statusLine.textContent = 'Your request card is ready to send.';
});

summary.querySelector('[data-edit]').addEventListener('click', () => {
  summary.hidden = true;
  form.hidden = false;
  statusLine.textContent = '';
  turnTo('front');
});

/* 3D: only with WebGL and without a reduced-motion setting. Otherwise the stacked page stays. */
function canUseGL() {
  if (reduceMotion.matches) return false;
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

function fallBackToFlat() {
  if (scene) scene.dispose();
  scene = null;
  root.classList.remove('gl', 'scene-off');
  chapters.forEach((ch) => ch.classList.remove('is-on'));
  measure();
  updateFlat();
}

function bootScene() {
  measure();
  updateFlat();
  if (!canUseGL()) return;
  root.classList.add('gl');
  measure();
  update3D();
  import('./assets/js/scene.js')
    .then((m) => {
      scene = m.start({
        canvas,
        state,
        photos: chapters.map((ch) => ch.querySelector('img').currentSrc || ch.querySelector('img').src),
      });
      update3D();
    })
    .catch(fallBackToFlat);
  reduceMotion.addEventListener('change', (e) => { if (e.matches) fallBackToFlat(); });
}

// Start last, after every constant above exists.
bootScene();
