const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;

/* ---------- Split headline into animated words ---------- */
$$('.split').forEach(el => {
  el.innerHTML = el.textContent.trim().split(' ')
    .map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(' ');
});

/* ---------- Rotating word ---------- */
const rot = $('#rotator');
if (rot && !reduce) {
  const words = $$('span', rot);
  let idx = 0;
  const fit = () => rot.style.width = words[idx].offsetWidth + 'px';
  fit();
  if (document.fonts) document.fonts.ready.then(fit);
  addEventListener('resize', fit);
  setInterval(() => {
    const cur = words[idx];
    cur.classList.remove('active'); cur.classList.add('out');
    setTimeout(() => cur.classList.remove('out'), 700);
    idx = (idx + 1) % words.length;
    words[idx].classList.add('active');
    fit();
  }, 2400);
}

/* ---------- Duplicate testimonial tracks for a seamless loop ---------- */
$$('.wall-track').forEach(t => { t.innerHTML += t.innerHTML; });

/* ---------- Stagger index for grouped reveals ---------- */
$$('[data-stagger]').forEach(g => $$(':scope > [data-reveal]', g).forEach((el, i) => el.style.setProperty('--i', i)));

/* ---------- Count-up helper ---------- */
const tween = (from, to, dur, cb) => {
  const t0 = performance.now();
  const step = t => {
    const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
    cb(from + (to - from) * e, p);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
const fmt = n => Math.round(n).toLocaleString();

/* ---------- Reveal on scroll ---------- */
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add('in');
    $$('[data-count]', el).forEach(c => {
      if (c.dataset.done) return; c.dataset.done = 1;
      tween(0, +c.dataset.count, 1600, v => c.textContent = fmt(v) + (c.dataset.suffix || ''));
    });
    const inbox = $('#inboxCount', el);
    if (inbox && !inbox.dataset.done) {
      inbox.dataset.done = 1;
      tween(+inbox.dataset.from, 0, 2600, v => inbox.textContent = fmt(v));
    }
    io.unobserve(el);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
$$('[data-reveal]').forEach(el => io.observe(el));

/* ---------- Scroll: progress bar, nav, app tilt, how-it-works ---------- */
const nav = $('#nav'), bar = $('#progress'), app = $('#app');
const howSteps = $('#howSteps'), howFill = $('#howFill'), steps = $$('.how-step');
const sections = $$('section[id]'), links = $$('.nav-links a');
let lastY = 0, ticking = false;

function onScroll() {
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;

  nav.classList.toggle('hide', y > lastY && y > 400 && !nav.classList.contains('open'));
  lastY = y;

  if (app && !reduce) {
    const p = Math.min(Math.max(y / (innerHeight * 0.55), 0), 1);
    app.style.setProperty('--rx', `${22 * (1 - p)}deg`);
    app.style.setProperty('--sc', 0.92 + 0.08 * p);
  }

  if (howSteps) {
    const r = howSteps.getBoundingClientRect(), mid = innerHeight * 0.55;
    const p = Math.min(Math.max((mid - r.top) / r.height, 0), 1);
    howFill.style.height = `${p * 100}%`;
    steps.forEach(s => {
      const sr = s.getBoundingClientRect();
      s.classList.toggle('active', sr.top < mid && sr.bottom > innerHeight * 0.2 || (sr.top < mid && s === steps[steps.length - 1] && p > .9));
    });
  }

  let current = '';
  sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.4) current = s.id; });
  links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + current));
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
onScroll();

/* ---------- Mobile menu ---------- */
$('#menuBtn').addEventListener('click', () => nav.classList.toggle('open'));
links.forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

/* ---------- Live dashboard ---------- */
const appDate = $('#appDate');
if (appDate) appDate.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const hr = new Date().getHours();
const greet = $('.app-head h4');
if (greet) greet.textContent = `Good ${hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : 'evening'}, Alex`;

const activity = [
  ['✈', 'Flight PR 501 verified against confirmation', 'Travel'],
  ['✉', 'Drafted reply to partnership proposal', 'Inbox'],
  ['📅', 'Moved 1:1 to avoid investor call conflict', 'Calendar'],
  ['✓', 'HMO enrollment submitted for new hire', 'HR'],
  ['📄', 'Board deck formatted & shared to Drive', 'Docs'],
  ['🔎', 'Shortlisted 3 hotels near venue', 'Travel'],
  ['✉', 'Archived 12 newsletters, flagged 2 urgent', 'Inbox'],
  ['👤', 'Scheduled 2 candidate interviews', 'Hiring'],
  ['📊', 'Weekly summary report sent', 'Reports'],
  ['📅', 'Booked dinner reservation for 4 · 7:30 PM', 'Calendar'],
];
const feed = $('#feed'), kInbox = $('#kInbox'), sideInbox = $('#sideInbox'), kTasks = $('#kTasks'), kTaskBar = $('#kTaskBar'), kHours = $('#kHours');
const toast = $('#toast');
let ai = 0, inbox = 48, tasks = 14, hours = 11.5;
const bump = el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };

function pushActivity(animate = true) {
  const [ic, text, cat] = activity[ai % activity.length];
  ai++;
  const li = document.createElement('li');
  li.innerHTML = `<span class="fi">${ic}</span><span>${text}</span><small>${cat}</small>`;
  if (!animate) li.style.animation = 'none';
  feed.prepend(li);
  while (feed.children.length > 6) feed.lastChild.remove();

  if (animate) {
    inbox = Math.max(0, inbox - Math.ceil(Math.random() * 7));
    tasks = Math.min(24, tasks + 1);
    hours = +(hours + 0.5).toFixed(1);
    kInbox.textContent = inbox; sideInbox.textContent = inbox;
    kTasks.textContent = tasks; kHours.textContent = hours;
    kTaskBar.style.width = `${(tasks / 24) * 100}%`;
    [kInbox, kTasks, kHours].forEach(bump);
    if (inbox === 0) { inbox = 48; }
    if (ai % 3 === 0) {
      $('#toastTitle').textContent = text;
      $('#toastSub').textContent = `Completed by Evolerie · just now`;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2600);
    }
  }
}
if (feed) {
  for (let i = 0; i < 4; i++) pushActivity(false);
  if (!reduce) setInterval(pushActivity, 2800);
}

/* ---------- Spotlight cards ---------- */
if (fine) $$('.spot').forEach(c => c.addEventListener('pointermove', e => {
  const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', `${e.clientX - r.left}px`);
  c.style.setProperty('--my', `${e.clientY - r.top}px`);
}));

/* ---------- Magnetic buttons ---------- */
if (fine && !reduce) $$('.magnetic').forEach(b => {
  b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect();
    b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.2}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
  });
  b.addEventListener('pointerleave', () => b.style.transform = '');
});

/* ---------- 3D tilt on portfolio cards ---------- */
if (fine && !reduce) $$('.tilt').forEach(c => {
  c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    c.style.transform = `perspective(1000px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-4px)`;
  });
  c.addEventListener('pointerleave', () => c.style.transform = '');
});

/* ---------- Portfolio tabs ---------- */
const ink = $('#tabInk'), tabs = $$('.tab');
const moveInk = t => { ink.style.width = t.offsetWidth + 'px'; ink.style.transform = `translateX(${t.offsetLeft}px)`; };
tabs.forEach(tab => tab.addEventListener('click', () => {
  tabs.forEach(t => t.classList.remove('active'));
  tab.classList.add('active'); moveInk(tab);
  const f = tab.dataset.filter, cases = $$('.case');
  cases.forEach(c => c.classList.add('fading'));
  setTimeout(() => {
    cases.forEach(c => c.classList.toggle('hide', f !== 'all' && c.dataset.cat !== f));
    requestAnimationFrame(() => requestAnimationFrame(() => cases.forEach(c => c.classList.remove('fading'))));
  }, 300);
}));

/* ---------- Pricing toggle ---------- */
const tInk = $('.toggle-ink'), tBtns = $$('#billing button');
const moveTInk = b => { tInk.style.width = b.offsetWidth + 'px'; tInk.style.transform = `translateX(${b.offsetLeft - 5}px)`; };
tBtns.forEach(btn => btn.addEventListener('click', () => {
  tBtns.forEach(b => b.classList.remove('active'));
  btn.classList.add('active'); moveTInk(btn);
  $$('.price span[data-monthly]').forEach(s => {
    const from = +s.textContent.replace(/,/g, ''), to = +s.dataset[btn.dataset.mode];
    tween(from, to, 700, v => s.textContent = fmt(v));
  });
}));

const placeInks = () => { const a = $('.tab.active'); if (a) moveInk(a); const b = $('#billing .active'); if (b) moveTInk(b); };
addEventListener('resize', placeInks);
addEventListener('load', placeInks);
document.fonts && document.fonts.ready.then(placeInks);
placeInks();

/* ---------- Accordion ---------- */
$$('.acc-item').forEach(item => $('.acc-q', item).addEventListener('click', () => {
  const open = item.classList.contains('open');
  $$('.acc-item').forEach(i => i.classList.remove('open'));
  if (!open) item.classList.add('open');
}));

/* ---------- Contact form → pre-filled email ---------- */
$('#contactForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const needs = f.getAll('need').join(', ') || 'Not specified';
  const body = `Hi Evolerie,\n\nName: ${f.get('name')}\nEmail: ${f.get('email')}\nNeeds: ${needs}\nPlan: ${f.get('plan')}\n\n${f.get('message') || ''}`;
  location.href = `mailto:evosdeguzman@gmail.com?subject=${encodeURIComponent('Discovery call request from ' + f.get('name'))}&body=${encodeURIComponent(body)}`;
  $('#formOk').style.display = 'block';
});

/* ---------- Misc ---------- */
$('#toTop').addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
$('#yr').textContent = new Date().getFullYear();
