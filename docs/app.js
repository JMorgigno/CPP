'use strict';

/* =========================================================
   Rhythm — routines, energy and goals for an ADHD brain
   ========================================================= */

const STORE_KEY = 'rhythm.v1';
const AREAS = { personal: 'Personal', work: 'Professional' };
const TIMES = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening'], ['anytime', 'Anytime']];
const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const ALL = [0, 1, 2, 3, 4, 5, 6];
const WKD = [1, 2, 3, 4, 5];

const CATS = {
  home:   { e: '🏠', n: 'Home',          area: 'personal' },
  health: { e: '💪', n: 'Health',        area: 'personal' },
  social: { e: '💬', n: 'Social',        area: 'personal' },
  work:   { e: '💼', n: 'Professional',  area: 'work' },
  money:  { e: '💸', n: 'Money & admin', area: 'personal' },
};
const ENERGY = {
  low:  { e: '🪫', n: 'Low',  lv: 1, desc: 'Running on fumes' },
  med:  { e: '🔋', n: 'Okay', lv: 2, desc: 'Getting by' },
  high: { e: '⚡', n: 'High', lv: 3, desc: 'Ready to go' },
};

/* ---------- Starter packs ----------
   time 'peak' is placed at the user's best-energy time. */
const PACKS = {
  home: [
    { id: 'h1', t: '10-minute room reset', mini: 'Put 5 things away', en: 'med', time: 'evening', days: ALL },
    { id: 'h2', t: 'Dishes done before bed', mini: 'Just clear the sink', en: 'low', time: 'evening', days: ALL },
    { id: 'h3', t: 'Start a load of laundry', mini: 'Toss clothes in the hamper', en: 'med', time: 'morning', days: [0, 3] },
    { id: 'h4', t: 'Launch pad: keys, wallet, bag by the door', en: 'low', time: 'evening', days: ALL },
    { id: 'h5', t: 'Take out trash & recycling', en: 'low', time: 'evening', days: [2] },
    { id: 'h6', t: 'Water the plants', en: 'low', time: 'anytime', days: [6] },
    { id: 'h7', t: 'Fridge check & grocery list', mini: 'Write down 3 things you need', en: 'med', time: 'anytime', days: [6] },
    { id: 'h8', t: "Pack kids' bags for tomorrow", en: 'low', time: 'evening', days: WKD },
  ],
  health: [
    { id: 'he1', t: 'Take medication', en: 'low', time: 'morning', days: ALL },
    { id: 'he2', t: 'Fill your water bottle', mini: 'Take 3 big sips', en: 'low', time: 'morning', days: ALL },
    { id: 'he3', t: 'Eat a real breakfast', mini: 'Grab something with protein', en: 'low', time: 'morning', days: ALL },
    { id: 'he4', t: 'Lunch check: have you eaten?', en: 'low', time: 'afternoon', days: ALL },
    { id: 'he5', t: 'Move for 20 minutes', mini: '2-minute stretch', en: 'high', time: 'peak', days: ALL },
    { id: 'he6', t: 'Movement break', mini: 'Stand up and stretch', en: 'low', time: 'afternoon', days: WKD },
    { id: 'he7', t: 'Wind down: screens off', mini: 'Charge your phone across the room', en: 'med', time: 'evening', days: ALL },
    { id: 'he8', t: "Lay out tomorrow's clothes", en: 'low', time: 'evening', days: ALL },
    { id: 'he9', t: 'Get outside for daylight', mini: 'Step outside for 2 minutes', en: 'low', time: 'morning', days: ALL },
  ],
  social: [
    { id: 's1', t: 'Text someone you care about', mini: 'Send a meme or an emoji', en: 'low', time: 'anytime', days: ALL },
    { id: 's2', t: 'Reply to messages you owe', mini: 'Reply to just one', en: 'med', time: 'anytime', days: ALL },
    { id: 's3', t: 'Make a plan with a friend', mini: 'Suggest a day', en: 'high', time: 'anytime', days: [5] },
    { id: 's4', t: 'Check upcoming birthdays', en: 'low', time: 'anytime', days: [0] },
    { id: 's5', t: 'Recharge time (no plans)', en: 'low', time: 'evening', days: [0] },
    { id: 's6', t: 'One-on-one time with your kid', mini: '10 minutes of their choice', en: 'med', time: 'evening', days: ALL },
  ],
  work: [
    { id: 'w1', t: "Pick today's ONE thing", mini: 'Write it on a sticky note', en: 'low', time: 'morning', days: WKD },
    { id: 'w2', t: 'Deep work block', mini: 'Open the file and work 2 minutes', en: 'high', time: 'peak', days: WKD },
    { id: 'w3', t: 'Process inbox', mini: 'Clear 5 emails', en: 'med', time: 'afternoon', days: WKD },
    { id: 'w4', t: 'Shutdown: note where you left off', mini: "One sentence on what's next", en: 'low', time: 'evening', days: WKD },
    { id: 'w5', t: 'Weekly plan & deadline check', en: 'med', time: 'morning', days: [1] },
    { id: 'w6', t: 'Send one follow-up or networking message', mini: 'Draft it, send later', en: 'med', time: 'anytime', days: [3] },
    { id: 'w7', t: 'Log your wins this week', en: 'low', time: 'afternoon', days: [5] },
    { id: 'w8', t: 'Review class notes', mini: 'Read one page', en: 'med', time: 'peak', days: WKD },
    { id: 'w9', t: 'Check assignments & due dates', en: 'low', time: 'morning', days: WKD },
    { id: 'w10', t: 'Get dressed & start-of-day walk', mini: 'Change out of pajamas', en: 'low', time: 'morning', days: WKD },
  ],
  money: [
    { id: 'm1', t: 'Check upcoming bills', mini: 'Open your banking app', en: 'low', time: 'anytime', days: [1] },
    { id: 'm2', t: '5-minute spending check', en: 'low', time: 'anytime', days: [0] },
    { id: 'm3', t: 'Life admin hour', mini: 'Do one form or email', en: 'high', time: 'peak', days: [6] },
  ],
};
const PRESET = Object.fromEntries(Object.entries(PACKS).flatMap(([cat, items]) => items.map(i => [i.id, { ...i, cat }])));

const STAGES = [
  ['student', '🎓', 'Student', 'Classes, assignments, exams'],
  ['working', '🏢', 'Working on-site', 'Commute, meetings, office days'],
  ['remote', '💻', 'Remote or freelance', 'Home is also the office'],
  ['parent', '🧸', 'Parent or caregiver', "Juggling other people's needs too"],
  ['shift', '🌙', 'Shift work', 'Schedule changes week to week'],
];
const STAGE_PICKS = {
  student: ['he2', 'he3', 'w9', 'w8', 'w1', 'h1', 'h4', 's1', 'he7'],
  working: ['he2', 'he3', 'w1', 'w2', 'w3', 'w4', 'h1', 'h4', 's1', 'he7'],
  remote:  ['w10', 'w1', 'w2', 'w4', 'he4', 'he6', 'h1', 's1', 'he7'],
  parent:  ['he2', 'he4', 'w1', 'h8', 'h2', 'h4', 's6', 'he7'],
  shift:   ['he2', 'he3', 'he5', 'h1', 'h4', 's1', 'he7', 'm1'],
};
const STRUGGLES = [
  ['starting', '🧊', 'Getting started'],
  ['remembering', '🫥', 'Remembering things'],
  ['time', '⏳', 'Losing track of time'],
  ['finishing', '🏁', 'Finishing what I start'],
  ['overwhelm', '🌊', 'Feeling overwhelmed'],
];
const STRUGGLE_PICKS = { starting: ['w1'], remembering: ['h4', 'm1'], time: ['he8', 'w4'], finishing: ['w7'], overwhelm: [] };

const PRAISE = ['Nice! ✨', 'That counts! 💚', 'Boom. Done. ✅', 'Look at you go! 🚀', 'One less thing on your mind 🧠', 'Momentum! 🌱', 'Brain: 1, chores: 0 🏆'];
const MINI_PRAISE = ['2 minutes counts! 🌱', 'Small start, real win 💚', "You started. That's the hard part ✨"];
const ALL_DONE = ['Everything done today! 🎉', 'Clean sweep! 🏆', 'Whole day complete! 🌟'];

/* ---------- Dates ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => ymd(new Date());
const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
const fmt = (d, opts) => d.toLocaleDateString(undefined, opts);
const weekdayName = (d, style = 'long') => fmt(new Date(2024, 0, 7 + d), { weekday: style });

function periodFor(kind, offset) {
  const now = new Date();
  if (kind === 'week') {
    const start = addDays(mondayOf(now), offset * 7), end = addDays(start, 6);
    const label = `${fmt(start, { month: 'short', day: 'numeric' })} – ${fmt(end, start.getMonth() === end.getMonth() ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`;
    const rel = ['Last week', 'This week', 'Next week'][offset + 1] || label;
    return { key: 'w:' + ymd(start), label, rel };
  }
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const label = fmt(start, { month: 'long', year: 'numeric' });
  const rel = ['Last month', 'This month', 'Next month'][offset + 1] || label;
  return { key: 'm:' + ymd(start).slice(0, 7), label, rel };
}

/* ---------- State ---------- */
const DEFAULT_PREFS = { style: 'playful', sound: true, showMini: true };
function blank() { return { routines: [], log: {}, minis: {}, energy: {}, goals: [], notes: {}, profile: null, prefs: { ...DEFAULT_PREFS } }; }
function migrate(s) {
  s = Object.assign(blank(), s);
  s.prefs = Object.assign({ ...DEFAULT_PREFS }, s.prefs);
  s.routines.forEach(r => {
    if (!r.energy) r.energy = 'med';
    if (r.cat === undefined) r.cat = r.area === 'work' ? 'work' : null;
    if (r.mini === undefined) r.mini = '';
  });
  delete s.seeded;
  return s;
}
function load() {
  try { const raw = localStorage.getItem(STORE_KEY); if (raw) return migrate(JSON.parse(raw)); } catch (e) { /* ignore */ }
  return blank();
}
let state = load();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch (e) { toast('Could not save. Storage is full or blocked.'); }
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const rand = a => a[Math.floor(Math.random() * a.length)];
const playful = () => state.prefs.style === 'playful';

const ui = { tab: 'today', day: today(), area: 'all', goalKind: 'week', goalOffset: 0, range: 7, laterOpen: false };

/* ---------- Routine logic ---------- */
const isDone = (rid, day) => (state.log[day] || []).includes(rid);
const isMini = (rid, day) => (state.minis[day] || []).includes(rid);
const scheduledOn = (r, day) => !r.archived && r.days.includes(parse(day).getDay()) && r.createdAt <= day;
const routinesOn = (day, area = 'all') => state.routines.filter(r => scheduledOn(r, day) && (area === 'all' || r.area === area));
const fits = (r, energy) => !energy || ENERGY[r.energy].lv <= ENERGY[energy].lv;

function setDone(rid, day, done, mini = false) {
  const log = state.log[day] || (state.log[day] = []);
  const ms = state.minis[day] || (state.minis[day] = []);
  const drop = (arr, v) => { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); };
  drop(log, rid); drop(ms, rid);
  if (done) { log.push(rid); if (mini) ms.push(rid); }
  if (!log.length) delete state.log[day];
  if (!ms.length) delete state.minis[day];
  save();
}

/* Streaks forgive one missed scheduled day in any 7-day stretch. */
function streakOf(r) {
  let d = new Date();
  if (!isDone(r.id, ymd(d))) d = addDays(d, -1);
  let n = 0, lastMiss = null;
  for (let i = 0; i < 400; i++) {
    const s = ymd(d);
    if (s < r.createdAt) break;
    if (r.days.includes(d.getDay())) {
      if (isDone(r.id, s)) n++;
      else {
        if (lastMiss && (lastMiss - d) / 864e5 < 7) break;
        lastMiss = d;
      }
    }
    d = addDays(d, -1);
  }
  return n;
}

function dayRate(day, area = 'all') {
  const rs = routinesOn(day, area);
  return rs.length ? rs.filter(r => isDone(r.id, day)).length / rs.length : null;
}
function routineRate(r, days) {
  let sched = 0, done = 0;
  for (let i = 0; i < days; i++) {
    const s = ymd(addDays(new Date(), -i));
    if (scheduledOn(r, s)) { sched++; if (isDone(r.id, s)) done++; }
  }
  return sched ? done / sched : null;
}

/* ---------- Goals ---------- */
const goalsFor = (key, area = 'all') => state.goals.filter(g => g.key === key && (area === 'all' || g.area === area));
const goalDone = g => g.progress >= g.target;

/* ---------- Helpers ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = x => Math.round(x * 100) + '%';
const $ = sel => document.querySelector(sel);
const ICON = {
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
};
const areaTag = area => `<span class="tag ${area}">${AREAS[area]}</span>`;

function ring(value, label) {
  const r = 26, c = 2 * Math.PI * r, off = c * (1 - (value || 0));
  return `<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="${esc(label)}">
    <circle class="track" cx="32" cy="32" r="${r}"/>
    <circle class="fill" cx="32" cy="32" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/>
    <text x="32" y="37" text-anchor="middle">${value == null ? '–' : Math.round(value * 100) + '%'}</text></svg>`;
}
function segmented(name, options, current) {
  return `<div class="seg" role="group">${options.map(([v, l]) =>
    `<button data-action="${name}" data-value="${v}" aria-pressed="${v === current}">${l}</button>`).join('')}</div>`;
}
const AREA_SEG = [['all', 'All'], ['personal', 'Personal'], ['work', 'Professional']];

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

/* ---------- Celebrations ---------- */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fx = { cv: null, ctx: null, parts: [], raf: 0 };
const CONFETTI = ['#16a34a', '#22c55e', '#86efac', '#facc15', '#fb7185', '#38bdf8'];

function confetti(x, y, count = 18, rain = false) {
  if (reduceMotion) return;
  if (!fx.cv) {
    fx.cv = document.createElement('canvas'); fx.cv.className = 'fx';
    document.body.appendChild(fx.cv); fx.ctx = fx.cv.getContext('2d');
  }
  const dpr = devicePixelRatio || 1;
  fx.cv.width = innerWidth * dpr; fx.cv.height = innerHeight * dpr;
  fx.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (let i = 0; i < count; i++) {
    const a = rain ? Math.PI / 2 : Math.random() * Math.PI * 2;
    const sp = rain ? 2 + Math.random() * 3 : 3 + Math.random() * 5;
    fx.parts.push({
      x: rain ? Math.random() * innerWidth : x, y: rain ? -20 - Math.random() * innerHeight * 0.5 : y,
      vx: Math.cos(a) * sp + (rain ? (Math.random() - .5) * 2 : 0), vy: Math.sin(a) * sp - (rain ? 0 : 3),
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - .5) * .3,
      c: rand(CONFETTI), life: rain ? 220 : 70,
    });
  }
  if (!fx.raf) fx.raf = requestAnimationFrame(tick);
}
function tick() {
  const { ctx } = fx;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  fx.parts = fx.parts.filter(p => p.life-- > 0 && p.y < innerHeight + 30);
  for (const p of fx.parts) {
    p.vy += 0.18; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.globalAlpha = Math.min(1, p.life / 20);
    ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
  }
  fx.raf = fx.parts.length ? requestAnimationFrame(tick) : 0;
  if (!fx.raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
}

let actx;
function chime(big) {
  if (!state.prefs.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = big ? [523, 659, 784, 1047] : playful() ? [660, 990] : [660];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.08;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.32);
    });
  } catch (e) { /* audio unavailable */ }
}

function celebrate(rect, kind) {
  const all = kind === 'all';
  chime(all);
  if (playful()) {
    if (rect) confetti(rect.left + rect.width / 2, rect.top + rect.height / 2, all ? 30 : 16);
    if (all) setTimeout(() => confetti(0, 0, 140, true), 150);
    toast(all ? rand(ALL_DONE) : kind === 'mini' ? rand(MINI_PRAISE) : rand(PRAISE));
  } else if (all) toast('All done for today 🌿');
  else if (kind === 'mini') toast('2 minutes counts 🌿');
}

/* ---------- Views ---------- */
function routineItem(r, day) {
  const dn = isDone(r.id, day), mini = isMini(r.id, day), st = streakOf(r);
  const cat = r.cat && CATS[r.cat];
  return `<div class="item routine ${dn ? 'done' : ''}">
    <button class="check" data-action="toggle" data-id="${r.id}" aria-label="${dn ? 'Mark not done' : 'Mark done'}: ${esc(r.title)}">${ICON.check}</button>
    <div class="body">
      <button class="title" data-action="toggle" data-id="${r.id}">${cat ? `<span class="emo" aria-hidden="true">${cat.e}</span>` : ''}${esc(r.title)}</button>
      <div class="meta">
        <span class="en en-${r.energy}" title="${ENERGY[r.energy].n} energy">${ENERGY[r.energy].e} ${ENERGY[r.energy].n}</span>
        ${st ? `<span class="streak">🔥 ${st}</span>` : ''}
        ${mini && dn ? '<span class="mini-done">2-min version ✓</span>' : ''}
      </div>
      ${!dn && r.mini && state.prefs.showMini ? `<button class="mini" data-action="mini" data-id="${r.id}"><b>⏱ 2-min version</b> ${esc(r.mini)}</button>` : ''}
    </div></div>`;
}

function energyCard() {
  const e = state.energy[ui.day];
  if (ui.day !== today()) return '';
  if (e) {
    const tips = { low: 'Easy wins only. Anything counts today.', med: 'Steady day. Low and medium tasks up front.', high: "Big energy! Tackle the hard stuff first." };
    return `<div class="energy-set"><span class="energy-pill en-${e}">${ENERGY[e].e} ${ENERGY[e].n} energy</span>
      <span class="small">${tips[e]}</span><button data-action="energy-reset">Change</button></div>`;
  }
  return `<div class="energy-card"><div class="q">How's your energy right now?</div>
    <div class="energy-opts">${Object.entries(ENERGY).map(([k, v]) =>
      `<button data-action="energy" data-value="${k}"><span class="big-emo">${v.e}</span><b>${v.n}</b><span>${v.desc}</span></button>`).join('')}</div></div>`;
}

function viewToday() {
  const d = parse(ui.day), isToday = ui.day === today();
  const rel = isToday ? 'Today' : ui.day === ymd(addDays(new Date(), -1)) ? 'Yesterday' : fmt(d, { weekday: 'long' });
  const rs = routinesOn(ui.day, ui.area);
  const done = rs.filter(r => isDone(r.id, ui.day)).length;
  const rate = rs.length ? done / rs.length : null;
  const energy = isToday ? state.energy[ui.day] : null;

  let html = `<header class="head">
      <div><h1>${rel}</h1><div class="sub">${fmt(d, { weekday: isToday ? 'long' : undefined, month: 'long', day: 'numeric' })}</div></div>
      <div class="navbtns">
        <button class="iconbtn" data-action="day" data-value="-1" aria-label="Previous day">${ICON.left}</button>
        <button class="iconbtn" data-action="day" data-value="1" aria-label="Next day" ${isToday ? 'disabled' : ''}>${ICON.right}</button>
      </div></header>`;
  html += installHint();

  if (!state.routines.length) {
    return html + `<div class="card empty"><div class="big-emo">🌱</div>
        <p><b>Let's build your day.</b><br>Answer 5 quick questions and Rhythm suggests routines that fit your life.</p>
        <button class="btn" data-action="onboard">Start setup</button>
        <button class="btn ghost" data-action="new-routine">Add my own routine</button></div>`;
  }

  const msg = rate == null ? 'Nothing scheduled. Enjoy it!' : rate === 1 ? 'All done. You crushed it! 🎉'
    : done === 0 ? 'Pick the easiest one to start.' : `${rs.length - done} to go. Keep rolling.`;
  html += `<div class="hero">${ring(rate, `${done} of ${rs.length} done`)}
      <div><div class="big">${done} of ${rs.length} done</div><div class="small">${msg}</div></div></div>`;
  html += energyCard();
  html += segmented('area', AREA_SEG, ui.area);

  const now = rs.filter(r => fits(r, energy));
  const later = rs.filter(r => !fits(r, energy));
  // With high energy, put the demanding tasks first in each group.
  const order = energy === 'high' ? (a, b) => ENERGY[b.energy].lv - ENERGY[a.energy].lv : () => 0;

  for (const [t, label] of TIMES) {
    const group = now.filter(r => r.time === t).sort(order);
    if (!group.length) continue;
    html += `<div class="section-title"><span>${label}</span><span>${group.filter(r => isDone(r.id, ui.day)).length}/${group.length}</span></div>
      <div class="list">${group.map(r => routineItem(r, ui.day)).join('')}</div>`;
  }
  if (!rs.length) html += `<div class="card empty"><p>Nothing scheduled${ui.area !== 'all' ? ' in ' + AREAS[ui.area] : ''} for this day.</p></div>`;
  else if (!now.length) html += `<div class="card empty"><p>Nothing here matches low energy. Rest is productive too. 💚</p></div>`;

  if (later.length) {
    html += `<details class="later" ${ui.laterOpen ? 'open' : ''}><summary data-action="later">
        <span>Save for when you have more energy</span><span class="count-pill">${later.length}</span></summary>
      <div class="list">${later.map(r => routineItem(r, ui.day)).join('')}</div></details>`;
  }
  html += `<div class="spacer"></div><button class="btn ghost" data-action="new-routine">＋ Add a routine</button>`;
  return html;
}

function viewGoals() {
  const p = periodFor(ui.goalKind, ui.goalOffset);
  const gs = goalsFor(p.key, ui.area);
  const done = gs.filter(goalDone).length;
  const prev = periodFor(ui.goalKind, ui.goalOffset - 1);
  const carried = new Set(goalsFor(p.key).map(g => g.from).filter(Boolean));
  const carryable = goalsFor(prev.key).filter(g => !goalDone(g) && !carried.has(g.id));

  let html = `<header class="head">
      <div><h1>${p.rel}</h1><div class="sub">${p.label}</div></div>
      <div class="navbtns">
        <button class="iconbtn" data-action="period" data-value="-1" aria-label="Previous">${ICON.left}</button>
        <button class="iconbtn" data-action="period" data-value="1" aria-label="Next">${ICON.right}</button>
      </div></header>`;
  html += segmented('goalkind', [['week', 'Weekly'], ['month', 'Monthly']], ui.goalKind);
  if (gs.length) {
    html += `<div class="hero">${ring(done / gs.length, `${done} of ${gs.length} goals met`)}
      <div><div class="big">${done} of ${gs.length} goals met</div><div class="small">${done === gs.length ? 'Every goal hit! 🏆' : 'Small steps add up.'}</div></div></div>`;
  }
  html += segmented('area', AREA_SEG, ui.area);

  for (const area of ['personal', 'work']) {
    if (ui.area !== 'all' && ui.area !== area) continue;
    const group = gs.filter(g => g.area === area);
    html += `<div class="section-title"><span>${AREAS[area]}</span><span>${group.length ? group.filter(goalDone).length + '/' + group.length : ''}</span></div><div class="list">`;
    for (const g of group) {
      const dn = goalDone(g);
      if (g.target === 1) {
        html += `<div class="item ${dn ? 'done' : ''}">
          <button class="check" data-action="goal-check" data-id="${g.id}" aria-label="${dn ? 'Mark not done' : 'Mark done'}: ${esc(g.title)}">${ICON.check}</button>
          <div class="body"><button class="title" data-action="edit-goal" data-id="${g.id}">${esc(g.title)}</button></div></div>`;
      } else {
        html += `<div class="item ${dn ? 'done' : ''}">
          <div class="body"><button class="title" data-action="edit-goal" data-id="${g.id}">${esc(g.title)}</button>
            <div class="bar"><i style="width:${Math.min(100, g.progress / g.target * 100)}%"></i></div></div>
          <div class="stepper">
            <button data-action="goal-step" data-id="${g.id}" data-value="-1" aria-label="Decrease">−</button>
            <span class="count">${g.progress}/${g.target}</span>
            <button data-action="goal-step" data-id="${g.id}" data-value="1" aria-label="Increase">+</button>
          </div></div>`;
      }
    }
    html += `<button class="item add-row" data-action="new-goal" data-area="${area}"><span class="plus">＋</span>Add ${AREAS[area].toLowerCase()} goal</button></div>`;
  }
  if (carryable.length) {
    html += `<div class="spacer"></div><button class="btn ghost" data-action="carry">↪ Carry over ${carryable.length} unfinished from the previous ${ui.goalKind}</button>`;
  }
  html += `<div class="section-title"><span>Reflection</span></div>
    <textarea class="note" data-note="${p.key}" placeholder="What went well? What will you try differently?">${esc(state.notes[p.key] || '')}</textarea>`;
  return html;
}

function viewProgress() {
  const n = ui.range, days = [];
  for (let i = n - 1; i >= 0; i--) days.push(ymd(addDays(new Date(), -i)));
  const rates = days.map(d => dayRate(d, ui.area));
  const valid = rates.filter(r => r != null);
  const avg = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  const active = state.routines.filter(r => !r.archived && (ui.area === 'all' || r.area === ui.area));
  const best = active.reduce((m, r) => Math.max(m, streakOf(r)), 0);
  let minis = 0;
  days.forEach(d => { minis += (state.minis[d] || []).length; });

  let html = `<header class="head"><div><h1>Progress</h1><div class="sub">Every check counts</div></div></header>`;
  html += segmented('range', [['7', '7 days'], ['30', '30 days'], ['90', '90 days']], String(n));
  html += segmented('area', AREA_SEG, ui.area);
  html += `<div class="stats">
    <div class="stat"><div class="v">${avg == null ? '–' : pct(avg)}</div><div class="l">Avg. done</div></div>
    <div class="stat"><div class="v">🔥 ${best}</div><div class="l">Best streak</div></div>
    <div class="stat"><div class="v">${minis}</div><div class="l">2-min wins</div></div></div>`;

  html += `<div class="section-title"><span>Daily completion</span></div><div class="card chart"><div class="bars">`;
  days.forEach((d, i) => {
    const r = rates[i];
    const title = `${fmt(parse(d), { month: 'short', day: 'numeric' })}: ${r == null ? 'nothing scheduled' : pct(r)}`;
    html += `<div class="col ${r == null ? 'none' : ''} ${d === today() ? 'today' : ''} ${r === 1 ? 'full' : ''}" title="${title}" aria-label="${title}" role="img"><i style="height:${r == null ? 0 : Math.max(r * 100, r > 0 ? 3 : 0)}%"></i></div>`;
  });
  html += `</div><div class="axis"><span>${fmt(parse(days[0]), { month: 'short', day: 'numeric' })}</span><span>Today</span></div></div>`;

  const goalRow = p => {
    const gs = goalsFor(p.key, ui.area), d = gs.filter(goalDone).length;
    return `<div class="item"><div class="body"><div class="title static">${p.rel}</div>
      <div class="bar"><i style="width:${gs.length ? d / gs.length * 100 : 0}%"></i></div></div>
      <span class="rate">${gs.length ? `${d}/${gs.length}` : '–'}</span></div>`;
  };
  const wk = [0, -1, -2, -3].map(i => periodFor('week', i));
  const mo = [0, -1, -2].map(i => periodFor('month', i));
  html += `<div class="section-title"><span>Weekly goals met</span></div><div class="list">${wk.map(goalRow).join('')}</div>`;
  html += `<div class="section-title"><span>Monthly goals met</span></div><div class="list">${mo.map(goalRow).join('')}</div>`;

  if (active.length) {
    html += `<div class="section-title"><span>Routines · last ${n} days</span></div><div class="list">`;
    for (const r of active) {
      const rr = routineRate(r, n), st = streakOf(r), cat = r.cat && CATS[r.cat];
      html += `<div class="item"><div class="body"><div class="title static">${cat ? `<span class="emo">${cat.e}</span>` : ''}${esc(r.title)}</div>
        <div class="meta">${areaTag(r.area)}${st ? `<span class="streak">🔥 ${st}</span>` : ''}</div>
        <div class="bar"><i style="width:${rr == null ? 0 : rr * 100}%"></i></div></div>
        <span class="rate">${rr == null ? '–' : pct(rr)}</span></div>`;
    }
    html += '</div>';
  }
  return html;
}

const daysText = r => r.days.length === 7 ? 'Every day'
  : r.days.join() === WKD.join() ? 'Weekdays'
  : r.days.join() === '0,6' ? 'Weekends'
  : r.days.map(d => weekdayName(d, 'short')).join(', ');

function viewSettings() {
  const p = state.prefs;
  let html = `<header class="head"><div><h1>Manage</h1><div class="sub">Routines, style and backups</div></div></header>
    <div class="grid2">
      <button class="tile" data-action="packs"><span class="big-emo">📦</span><b>Starter packs</b><span>Home, health, social, work, money</span></button>
      <button class="tile" data-action="new-routine"><span class="big-emo">✏️</span><b>New routine</b><span>Make your own</span></button>
    </div>`;
  for (const [t, label] of TIMES) {
    const group = state.routines.filter(r => !r.archived && r.time === t);
    if (!group.length) continue;
    html += `<div class="section-title"><span>${label}</span><span>${group.length}</span></div><div class="list">`;
    for (const r of group) {
      const cat = r.cat && CATS[r.cat];
      html += `<button class="item" data-action="edit-routine" data-id="${r.id}"><div class="body">
        <div class="title static">${cat ? `<span class="emo">${cat.e}</span>` : ''}${esc(r.title)}</div>
        <div class="meta">${areaTag(r.area)}<span>${ENERGY[r.energy].e} ${ENERGY[r.energy].n}</span><span>${daysText(r)}</span></div></div>${ICON.chev}</button>`;
    }
    html += '</div>';
  }

  html += `<div class="section-title"><span>Style</span></div>
    ${segmented('pref-style', [['playful', '🎉 Playful'], ['calm', '🌿 Calm']], p.style)}
    <div class="list">
      <label class="item switch"><div class="body"><div class="title static">Sounds</div><div class="meta">A little chime when you check things off</div></div>
        <input type="checkbox" data-pref="sound" ${p.sound ? 'checked' : ''}><i></i></label>
      <label class="item switch"><div class="body"><div class="title static">Show 2-minute versions</div><div class="meta">A tiny way to start, which still counts</div></div>
        <input type="checkbox" data-pref="showMini" ${p.showMini ? 'checked' : ''}><i></i></label>
      <button class="item" data-action="onboard"><div class="body"><div class="title static">Redo setup quiz</div><div class="meta">Update your life stage, energy and picks</div></div>${ICON.chev}</button>
    </div>
    <p class="hint">Streaks forgive one missed day a week, so a single off day never wipes out your progress.</p>

    <div class="section-title"><span>Backup</span></div>
    <div class="list">
      <button class="item" data-action="export"><div class="body"><div class="title static">Export backup</div><div class="meta">Save your data as a file, e.g. to iCloud Drive</div></div>${ICON.chev}</button>
      <label class="item" style="cursor:pointer"><div class="body"><div class="title static">Restore from backup</div><div class="meta">Replaces what's on this phone</div></div>${ICON.chev}
        <input type="file" accept="application/json,.json" data-action="import" hidden></label>
    </div>
    <p class="hint">Your data stays on this phone and is never uploaded.</p>
    <div class="spacer"></div><button class="btn danger" data-action="reset">Erase all data</button>`;
  return html;
}

function installHint() {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  let hidden = false;
  try { hidden = !!localStorage.getItem('rhythm.hideInstall'); } catch (e) { /* ignore */ }
  if (standalone || hidden) return '';
  return `<div class="install"><b>📲 Install on your iPhone</b>In Safari, tap Share, then <b class="inline">Add to Home Screen</b>.
    <div><button data-action="hide-install">Got it</button></div></div>`;
}

/* ---------- Onboarding ---------- */
let ob = null;
function startOnboard(step = 0) {
  const prof = state.profile || {};
  ob = { step, stage: prof.stage || null, peak: prof.peak || null, struggles: (prof.struggles || []).slice(),
    style: state.prefs.style, meds: prof.meds || 'none', picks: new Set(), packsOnly: step === 5 };
  if (step === 5) ob.picks = new Set();
  renderOnboard();
}
function recommendedPicks() {
  // Meds first, then what helps their struggles, then life-stage basics. Keep it small.
  const s = new Set(ob.meds !== 'none' ? ['he1'] : []);
  ob.struggles.forEach(k => (STRUGGLE_PICKS[k] || []).forEach(id => s.add(id)));
  (STAGE_PICKS[ob.stage] || STAGE_PICKS.working).forEach(id => s.add(id));
  const cap = ob.struggles.includes('overwhelm') ? 5 : 8;
  return new Set([...s].filter(id => !hasPreset(id)).slice(0, cap));
}
const hasPreset = id => state.routines.some(r => r.preset === id || r.title === PRESET[id].t);
const resolveTime = t => t === 'peak' ? ({ morning: 'morning', afternoon: 'afternoon', evening: 'evening' }[ob.peak] || 'anytime') : t;

function obChoice(action, value, emo, title, sub, selected) {
  return `<button class="choice" data-action="${action}" data-value="${value}" aria-pressed="${!!selected}">
    <span class="big-emo">${emo}</span><span><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span></button>`;
}

function renderOnboard() {
  const el = $('#onboard');
  if (!ob) { el.hidden = true; el.innerHTML = ''; document.body.classList.remove('locked'); return; }
  document.body.classList.add('locked');
  el.hidden = false;
  const total = 6, s = ob.step;
  const top = s < total && !ob.packsOnly ? `<div class="ob-top">
      ${s > 0 ? '<button data-action="ob-back">‹ Back</button>' : '<span></span>'}
      <div class="dots">${Array.from({ length: total }, (_, i) => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>
      <button data-action="ob-skip">Skip</button></div>` : '';
  let body = '';
  if (s === 0) {
    body = `<div class="ob-hero"><div class="logo-emo">🌱</div><h1>Hi! Let's set up Rhythm for <span class="hl">your</span> brain.</h1>
      <p>5 quick taps. No wrong answers, and you can change everything later.</p></div>
      <button class="btn big" data-action="ob-next">Let's go</button>`;
  } else if (s === 1) {
    body = `<h2>What does life look like right now?</h2><div class="choices">
      ${STAGES.map(([k, e, t, sub]) => obChoice('ob-stage', k, e, t, sub, ob.stage === k)).join('')}</div>`;
  } else if (s === 2) {
    body = `<h2>When does your brain work best?</h2><p class="lead">Rhythm puts demanding tasks here.</p><div class="choices">
      ${[['morning', '🌅', 'Morning'], ['afternoon', '☀️', 'Afternoon'], ['evening', '🌙', 'Evening'], ['varies', '🎲', 'It varies']]
        .map(([k, e, t]) => obChoice('ob-peak', k, e, t, '', ob.peak === k)).join('')}</div>`;
  } else if (s === 3) {
    body = `<h2>What trips you up most?</h2><p class="lead">Pick any that apply.</p><div class="choices">
      ${STRUGGLES.map(([k, e, t]) => obChoice('ob-struggle', k, e, t, '', ob.struggles.includes(k))).join('')}</div>
      <button class="btn big" data-action="ob-next">${ob.struggles.length ? 'Next' : 'None of these'}</button>`;
  } else if (s === 4) {
    body = `<h2>How should wins feel?</h2><div class="choices">
      ${obChoice('ob-style', 'playful', '🎉', 'Playful', 'Confetti, chimes and cheers', ob.style === 'playful')}
      ${obChoice('ob-style', 'calm', '🌿', 'Calm', 'Quiet checkmarks, gentle notes', ob.style === 'calm')}</div>
      <h2 class="mt">Do you take medication on a schedule?</h2><p class="lead">Optional. Adds a reminder routine.</p><div class="choices row">
      ${[['morning', '💊 Morning'], ['twice', '💊💊 Twice a day'], ['none', 'No / skip']].map(([k, t]) =>
        `<button class="chip" data-action="ob-meds" data-value="${k}" aria-pressed="${ob.meds === k}">${t}</button>`).join('')}</div>
      <button class="btn big" data-action="ob-next">Next</button>`;
  } else if (s === 5) {
    const n = ob.picks.size;
    body = `<h2>${ob.packsOnly ? 'Starter packs' : 'Pick your starters'}</h2>
      <p class="lead">${ob.packsOnly ? 'Tap to choose. Anything already in your list is marked.' : "We picked a few to start. Fewer is better: you can add more anytime."}</p>
      ${Object.entries(PACKS).map(([cat, items]) => {
        return `<div class="pack"><div class="pack-head"><span class="big-emo">${CATS[cat].e}</span><b>${CATS[cat].n}</b></div>
          ${items.map(i => {
            const have = hasPreset(i.id), on = ob.picks.has(i.id);
            return `<button class="pick ${have ? 'have' : ''}" data-action="ob-pick" data-value="${i.id}" aria-pressed="${on}" ${have ? 'disabled' : ''}>
              <span class="box">${have || on ? ICON.check : ''}</span>
              <span class="pt"><b>${esc(i.t)}</b><span>${ENERGY[i.en].e} ${ENERGY[i.en].n} · ${daysText(i)}${have ? ' · Already added' : ''}</span></span></button>`;
          }).join('')}</div>`;
      }).join('')}
      <div class="ob-sticky"><button class="btn big" data-action="ob-finish">${n ? `Add ${n} routine${n === 1 ? '' : 's'}` : ob.packsOnly ? 'Close' : 'Skip for now'}</button></div>`;
  } else {
    body = `<div class="ob-hero"><div class="logo-emo">🎉</div><h1>You're all set!</h1>
      <ul class="tips">
        <li><span>🔋</span>Check in your energy each morning. Rhythm shows what fits.</li>
        <li><span>⏱</span>Stuck? Tap the 2-minute version. It counts as done.</li>
        <li><span>🔥</span>Streaks forgive one missed day a week. No guilt.</li>
        <li><span>✏️</span>Edit anything in Manage.</li></ul></div>
      <button class="btn big" data-action="ob-done">Let's go!</button>`;
  }
  el.innerHTML = `<div class="ob-inner">${top}${body}</div>`;
  el.scrollTop = 0;
}

function finishPicks() {
  const t = today();
  for (const id of ob.picks) {
    const p = PRESET[id];
    const add = (title, time) => state.routines.push({ id: uid(), preset: id, title, area: CATS[p.cat].area, cat: p.cat,
      time, days: p.days.slice(), energy: p.en, mini: p.mini || '', createdAt: t });
    if (id === 'he1' && ob.meds === 'twice') { add('Take morning medication', 'morning'); add('Take evening medication', 'evening'); }
    else add(p.t, resolveTime(p.time));
  }
  const n = ob.picks.size;
  save();
  return n;
}

/* ---------- Sheets ---------- */
let sheetCtx = null;
function openSheet(html, ctx) {
  sheetCtx = ctx;
  const s = $('#sheet');
  s.innerHTML = `<div class="grab"></div>` + html;
  s.hidden = false; $('#sheet-backdrop').hidden = false;
  document.body.classList.add('locked');
  const first = s.querySelector('input[type=text]');
  if (first && !ctx.id) setTimeout(() => first.focus(), 250);
}
function closeSheet() {
  $('#sheet').hidden = true; $('#sheet-backdrop').hidden = true;
  if (!ob) document.body.classList.remove('locked');
  sheetCtx = null;
}
function setPressed(action, value) {
  document.querySelectorAll(`#sheet [data-action="${action}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.value === value));
}

function routineSheet(r) {
  const v = r || { title: '', area: ui.area === 'work' ? 'work' : 'personal', cat: ui.area === 'work' ? 'work' : null, time: 'morning', days: ALL.slice(), energy: 'med', mini: '' };
  openSheet(`<div class="sheet-head"><button class="cancel" data-action="close">Cancel</button>
      <h2>${r ? 'Edit routine' : 'New routine'}</h2><button data-action="save-routine">Save</button></div>
    <div class="field"><label for="f-title">Routine</label><input id="f-title" type="text" maxlength="80" value="${esc(v.title)}" placeholder="e.g. Meditate 10 minutes" enterkeyhint="done"></div>
    <div class="field"><label for="f-mini">2-minute version <span class="opt">optional</span></label><input id="f-mini" type="text" maxlength="80" value="${esc(v.mini)}" placeholder="e.g. Sit and breathe for 5 breaths" enterkeyhint="done"></div>
    <div class="field"><span class="lbl">Category</span><div class="chips">${Object.entries(CATS).map(([k, c]) =>
      `<button class="chip" data-action="f-cat" data-value="${k}" aria-pressed="${v.cat === k}">${c.e} ${c.n}</button>`).join('')}</div></div>
    <div class="field"><span class="lbl">Area</span>${segmented('f-area', [['personal', 'Personal'], ['work', 'Professional']], v.area)}</div>
    <div class="field"><span class="lbl">Energy it takes</span>${segmented('f-energy', Object.entries(ENERGY).map(([k, e]) => [k, `${e.e} ${e.n}`]), v.energy)}</div>
    <div class="field"><span class="lbl">Time of day</span>${segmented('f-time', TIMES, v.time)}</div>
    <div class="field"><span class="lbl">Repeat on</span><div class="days">${ALL.map(d =>
      `<button data-action="f-day" data-value="${d}" aria-pressed="${v.days.includes(d)}" aria-label="${weekdayName(d)}">${DAY_LETTERS[d]}</button>`).join('')}</div></div>
    ${r ? `<button class="btn danger" data-action="delete-routine">Delete routine</button>` : ''}`,
    { kind: 'routine', id: r && r.id, area: v.area, cat: v.cat, energy: v.energy, time: v.time, days: v.days.slice() });
}

function goalSheet(g, area) {
  const p = periodFor(ui.goalKind, ui.goalOffset);
  const v = g || { title: '', area: area || 'personal', target: 1 };
  openSheet(`<div class="sheet-head"><button class="cancel" data-action="close">Cancel</button>
      <h2>${g ? 'Edit goal' : 'New goal'}</h2><button data-action="save-goal">Save</button></div>
    <div class="field"><label for="f-title">Goal for ${p.rel.toLowerCase()}</label><input id="f-title" type="text" maxlength="100" value="${esc(v.title)}" placeholder="${ui.goalKind === 'week' ? 'e.g. Finish the project proposal' : 'e.g. Read 2 books'}" enterkeyhint="done"></div>
    <div class="field"><span class="lbl">Area</span>${segmented('f-area', [['personal', 'Personal'], ['work', 'Professional']], v.area)}</div>
    <div class="field"><label for="f-target">How many times?</label><input id="f-target" type="number" inputmode="numeric" min="1" max="999" value="${v.target}">
      <p class="hint">Leave at 1 for a single to-do. Use a number for repeat targets, like 4 workouts.</p></div>
    ${g ? `<button class="btn danger" data-action="delete-goal">Delete goal</button>` : ''}`,
    { kind: 'goal', id: g && g.id, area: v.area, key: g ? g.key : p.key });
}

/* ---------- Actions ---------- */
function afterCheck(rid, rect, mini) {
  const rs = routinesOn(ui.day, 'all');
  const all = rs.length > 1 && rs.every(r => isDone(r.id, ui.day));
  celebrate(rect, all ? 'all' : mini ? 'mini' : 'one');
}

const actions = {
  tab: v => { ui.tab = v; if (v === 'today') ui.day = today(); scrollTo(0, 0); },
  area: v => { ui.area = v; },
  day: v => { const n = ymd(addDays(parse(ui.day), +v)); if (n <= today()) ui.day = n; },
  toggle: (_, el) => {
    const id = el.dataset.id, now = !isDone(id, ui.day);
    const rect = el.closest('.item').querySelector('.check').getBoundingClientRect();
    setDone(id, ui.day, now);
    render();
    if (now) afterCheck(id, rect, false);
    return false;
  },
  mini: (_, el) => {
    const id = el.dataset.id, rect = el.closest('.item').querySelector('.check').getBoundingClientRect();
    setDone(id, ui.day, true, true); render(); afterCheck(id, rect, true);
    return false;
  },
  energy: v => { state.energy[today()] = v; ui.laterOpen = false; save(); },
  'energy-reset': () => { delete state.energy[today()]; save(); },
  later: () => { ui.laterOpen = !ui.laterOpen; },
  'new-routine': () => { routineSheet(null); return false; },
  'edit-routine': (_, el) => { routineSheet(state.routines.find(r => r.id === el.dataset.id)); return false; },
  'f-area': v => { sheetCtx.area = v; setPressed('f-area', v); return false; },
  'f-time': v => { sheetCtx.time = v; setPressed('f-time', v); return false; },
  'f-energy': v => { sheetCtx.energy = v; setPressed('f-energy', v); return false; },
  'f-cat': v => {
    sheetCtx.cat = sheetCtx.cat === v ? null : v;
    setPressed('f-cat', sheetCtx.cat);
    if (sheetCtx.cat) { sheetCtx.area = CATS[v].area; setPressed('f-area', sheetCtx.area); }
    return false;
  },
  'f-day': (v, el) => {
    const d = +v, i = sheetCtx.days.indexOf(d);
    if (i >= 0) sheetCtx.days.splice(i, 1); else sheetCtx.days.push(d);
    sheetCtx.days.sort();
    el.setAttribute('aria-pressed', i < 0);
    return false;
  },
  'save-routine': () => {
    const title = $('#f-title').value.trim();
    if (!title) { toast('Give the routine a name'); return false; }
    if (!sheetCtx.days.length) { toast('Pick at least one day'); return false; }
    const data = { title, mini: $('#f-mini').value.trim(), area: sheetCtx.area, cat: sheetCtx.cat, energy: sheetCtx.energy, time: sheetCtx.time, days: sheetCtx.days.slice() };
    if (sheetCtx.id) Object.assign(state.routines.find(r => r.id === sheetCtx.id), data);
    else state.routines.push({ id: uid(), createdAt: today(), ...data });
    save(); closeSheet(); toast('Saved ✓');
  },
  'delete-routine': () => {
    if (!confirm('Delete this routine? Its history is removed from your stats.')) return false;
    const id = sheetCtx.id;
    state.routines = state.routines.filter(r => r.id !== id);
    for (const map of [state.log, state.minis]) for (const d of Object.keys(map)) {
      map[d] = map[d].filter(x => x !== id);
      if (!map[d].length) delete map[d];
    }
    save(); closeSheet();
  },
  goalkind: v => { ui.goalKind = v; ui.goalOffset = 0; },
  period: v => { ui.goalOffset += +v; },
  'new-goal': (_, el) => { goalSheet(null, el.dataset.area); return false; },
  'edit-goal': (_, el) => { goalSheet(state.goals.find(g => g.id === el.dataset.id)); return false; },
  'save-goal': () => {
    const title = $('#f-title').value.trim();
    if (!title) { toast('Give the goal a name'); return false; }
    const target = Math.max(1, Math.min(999, parseInt($('#f-target').value, 10) || 1));
    if (sheetCtx.id) {
      const g = state.goals.find(x => x.id === sheetCtx.id);
      Object.assign(g, { title, area: sheetCtx.area, target, progress: Math.min(g.progress, target) });
    } else state.goals.push({ id: uid(), key: sheetCtx.key, title, area: sheetCtx.area, target, progress: 0 });
    save(); closeSheet();
  },
  'delete-goal': () => {
    if (!confirm('Delete this goal?')) return false;
    state.goals = state.goals.filter(g => g.id !== sheetCtx.id); save(); closeSheet();
  },
  'goal-check': (_, el) => {
    const g = state.goals.find(x => x.id === el.dataset.id), rect = el.getBoundingClientRect();
    g.progress = goalDone(g) ? 0 : g.target; save(); render();
    if (goalDone(g)) celebrate(rect, 'one');
    return false;
  },
  'goal-step': (v, el) => {
    const g = state.goals.find(x => x.id === el.dataset.id), was = goalDone(g), rect = el.getBoundingClientRect();
    g.progress = Math.max(0, Math.min(g.target, g.progress + +v)); save(); render();
    if (!was && goalDone(g)) { celebrate(rect, 'one'); toast('Goal met! 🏆'); }
    return false;
  },
  carry: () => {
    const p = periodFor(ui.goalKind, ui.goalOffset), prev = periodFor(ui.goalKind, ui.goalOffset - 1);
    const carried = new Set(goalsFor(p.key).map(g => g.from).filter(Boolean));
    const list = goalsFor(prev.key).filter(g => !goalDone(g) && !carried.has(g.id));
    list.forEach(g => state.goals.push({ id: uid(), key: p.key, title: g.title, area: g.area, target: g.target, progress: 0, from: g.id }));
    save(); toast(`Carried over ${list.length} goal${list.length === 1 ? '' : 's'}`);
  },
  range: v => { ui.range = +v; },
  'pref-style': v => { state.prefs.style = v; save(); toast(v === 'playful' ? 'Playful mode on 🎉' : 'Calm mode on 🌿'); },
  'hide-install': () => { try { localStorage.setItem('rhythm.hideInstall', '1'); } catch (e) { /* ignore */ } },
  export: () => { exportData(); return false; },
  reset: () => {
    if (!confirm('Erase all routines, goals and history from this phone? This cannot be undone.')) return false;
    state = blank(); save(); toast('All data erased');
  },
  close: () => { closeSheet(); return false; },

  // Onboarding
  onboard: () => { startOnboard(0); return false; },
  packs: () => { startOnboard(5); return false; },
  'ob-next': () => { ob.step++; if (ob.step === 5) ob.picks = recommendedPicks(); renderOnboard(); return false; },
  'ob-back': () => { ob.step--; renderOnboard(); return false; },
  'ob-skip': () => { ob = null; if (!state.profile) state.profile = { skipped: true }; save(); renderOnboard(); },
  'ob-stage': v => { ob.stage = v; ob.step = 2; renderOnboard(); return false; },
  'ob-peak': v => { ob.peak = v; ob.step = 3; renderOnboard(); return false; },
  'ob-struggle': v => {
    const i = ob.struggles.indexOf(v);
    if (i >= 0) ob.struggles.splice(i, 1); else ob.struggles.push(v);
    renderOnboard(); return false;
  },
  'ob-style': v => { ob.style = v; renderOnboard(); return false; },
  'ob-meds': v => { ob.meds = v; renderOnboard(); return false; },
  'ob-pick': v => { if (ob.picks.has(v)) ob.picks.delete(v); else ob.picks.add(v); renderOnboard(); return false; },
  'ob-finish': () => {
    const n = finishPicks();
    if (ob.packsOnly) { ob = null; renderOnboard(); if (n) toast(`Added ${n} routine${n === 1 ? '' : 's'} 🌱`); return; }
    state.profile = { stage: ob.stage, peak: ob.peak, struggles: ob.struggles, meds: ob.meds, at: today() };
    state.prefs.style = ob.style; state.prefs.sound = ob.style === 'playful';
    save(); ob.step = 6; renderOnboard();
    if (ob.style === 'playful') confetti(innerWidth / 2, innerHeight / 3, 40);
    return false;
  },
  'ob-done': () => {
    ob = null; renderOnboard(); ui.tab = 'today'; ui.day = today();
    render();
    if (playful()) confetti(0, 0, 120, true);
    chime(true);
    return false;
  },
};

async function exportData() {
  const json = JSON.stringify({ app: 'rhythm', version: 2, exportedAt: new Date().toISOString(), data: state }, null, 2);
  const name = `rhythm-backup-${today()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Rhythm backup' }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result), data = parsed.data || parsed;
      if (!Array.isArray(data.routines) || !Array.isArray(data.goals)) throw new Error('bad');
      if (!confirm('Replace everything on this phone with this backup?')) return;
      state = migrate(data); save(); render(); toast('Backup restored');
    } catch (e) { toast("That file isn't a Rhythm backup"); }
  };
  reader.readAsText(file);
}

/* ---------- Render & events ---------- */
function render() {
  const views = { today: viewToday, goals: viewGoals, progress: viewProgress, settings: viewSettings };
  $('#view').innerHTML = views[ui.tab]();
  document.querySelectorAll('.tab').forEach(t =>
    t.dataset.tab === ui.tab ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'));
}

document.addEventListener('click', e => {
  const tabBtn = e.target.closest('[data-tab]');
  if (tabBtn) { actions.tab(tabBtn.dataset.tab); render(); return; }
  if (e.target.id === 'sheet-backdrop') { closeSheet(); return; }
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT' || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (!fn) return;
  e.preventDefault();
  if (fn(el.dataset.value, el) !== false) render();
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.action === 'import' && t.files[0]) { importData(t.files[0]); t.value = ''; }
  if (t.dataset.pref) { state.prefs[t.dataset.pref] = t.checked; save(); if (t.dataset.pref === 'sound' && t.checked) chime(false); }
});

document.addEventListener('input', e => {
  const key = e.target.dataset.note;
  if (key == null) return;
  const v = e.target.value;
  if (v.trim()) state.notes[key] = v; else delete state.notes[key];
  save();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && sheetCtx) closeSheet();
  if (e.key === 'Enter' && sheetCtx && e.target.tagName === 'INPUT') {
    e.preventDefault();
    if (actions[sheetCtx.kind === 'routine' ? 'save-routine' : 'save-goal']() !== false) render();
  }
});

// Refresh "Today" when the app is reopened on a new day.
let lastDay = today();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && today() !== lastDay) {
    if (ui.day === lastDay) ui.day = today();
    lastDay = today(); render();
  }
});

render();
if (!state.profile) startOnboard(0);

if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
