'use strict';

/* ---------- Constants ---------- */
const STORE_KEY = 'rhythm.v1';
const AREAS = { personal: 'Personal', work: 'Professional' };
const TIMES = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening'], ['anytime', 'Anytime']];
const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

const STARTER_ROUTINES = [
  ['Drink a glass of water', 'personal', 'morning', ALL_DAYS],
  ['Plan top 3 priorities', 'work', 'morning', WEEKDAYS],
  ['Move for 30 minutes', 'personal', 'morning', ALL_DAYS],
  ['Inbox to zero', 'work', 'afternoon', WEEKDAYS],
  ['Deep work block', 'work', 'afternoon', WEEKDAYS],
  ['Read 20 minutes', 'personal', 'evening', ALL_DAYS],
  ['Review the day and plan tomorrow', 'work', 'evening', WEEKDAYS],
];

/* ---------- Dates ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => ymd(new Date());
const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
const fmt = (d, opts) => d.toLocaleDateString(undefined, opts);

function periodFor(kind, offset) {
  const now = new Date();
  if (kind === 'week') {
    const start = addDays(mondayOf(now), offset * 7);
    const end = addDays(start, 6);
    const sameMonth = start.getMonth() === end.getMonth();
    const label = `${fmt(start, { month: 'short', day: 'numeric' })} – ${fmt(end, sameMonth ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`;
    const rel = offset === 0 ? 'This week' : offset === -1 ? 'Last week' : offset === 1 ? 'Next week' : label;
    return { key: 'w:' + ymd(start), label, rel, start, end };
  }
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
  const label = fmt(start, { month: 'long', year: 'numeric' });
  const rel = offset === 0 ? 'This month' : offset === -1 ? 'Last month' : offset === 1 ? 'Next month' : label;
  return { key: 'm:' + ymd(start).slice(0, 7), label, rel, start, end };
}

/* ---------- State ---------- */
function blank() { return { routines: [], log: {}, goals: [], notes: {}, seeded: false }; }
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return Object.assign(blank(), JSON.parse(raw));
  } catch (e) { /* fall through */ }
  return blank();
}
let state = load();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch (e) { toast('Could not save — storage is full or blocked'); }
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const ui = { tab: 'today', day: today(), area: 'all', goalKind: 'week', goalOffset: 0, range: 7 };

/* ---------- Routine logic ---------- */
const isDone = (rid, day) => (state.log[day] || []).includes(rid);
const scheduledOn = (r, dayStr) => !r.archived && r.days.includes(parse(dayStr).getDay()) && r.createdAt <= dayStr;
const routinesOn = (dayStr, area = 'all') =>
  state.routines.filter(r => scheduledOn(r, dayStr) && (area === 'all' || r.area === area));

function toggleRoutine(rid, day) {
  const list = state.log[day] || (state.log[day] = []);
  const i = list.indexOf(rid);
  if (i >= 0) list.splice(i, 1); else list.push(rid);
  if (!list.length) delete state.log[day];
  save();
}

function streakOf(r) {
  let d = new Date();
  if (!isDone(r.id, ymd(d))) d = addDays(d, -1);
  let n = 0;
  for (let i = 0; i < 400; i++) {
    const s = ymd(d);
    if (s < r.createdAt) break;
    if (r.days.includes(d.getDay())) { if (isDone(r.id, s)) n++; else break; }
    d = addDays(d, -1);
  }
  return n;
}

function dayRate(dayStr, area = 'all') {
  const rs = routinesOn(dayStr, area);
  if (!rs.length) return null;
  return rs.filter(r => isDone(r.id, dayStr)).length / rs.length;
}

function routineRate(r, days) {
  let sched = 0, done = 0;
  for (let i = 0; i < days; i++) {
    const s = ymd(addDays(new Date(), -i));
    if (scheduledOn(r, s)) { sched++; if (isDone(r.id, s)) done++; }
  }
  return sched ? done / sched : null;
}

/* ---------- Goal logic ---------- */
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
const tag = area => `<span class="tag ${area}">${AREAS[area]}</span>`;

function ring(value, label) {
  const r = 26, c = 2 * Math.PI * r, off = c * (1 - (value || 0));
  return `<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="${esc(label)}">
    <circle class="track" cx="32" cy="32" r="${r}"/>
    <circle class="fill" cx="32" cy="32" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/>
    <text x="32" y="37" text-anchor="middle">${value == null ? '–' : Math.round(value * 100)}</text></svg>`;
}

function segmented(name, options, current) {
  return `<div class="seg" role="group">${options.map(([v, l]) =>
    `<button data-action="${name}" data-value="${v}" aria-pressed="${v === current}">${l}</button>`).join('')}</div>`;
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

/* ---------- Views ---------- */
function viewToday() {
  const d = parse(ui.day);
  const isToday = ui.day === today();
  const rel = isToday ? 'Today' : ui.day === ymd(addDays(new Date(), -1)) ? 'Yesterday' : fmt(d, { weekday: 'long' });
  const rs = routinesOn(ui.day, ui.area);
  const done = rs.filter(r => isDone(r.id, ui.day)).length;
  const rate = rs.length ? done / rs.length : null;

  let html = `<header class="head">
      <div><h1>${rel}</h1><div class="sub">${fmt(d, { weekday: isToday ? 'long' : undefined, month: 'long', day: 'numeric' })}</div></div>
      <div class="navbtns">
        <button class="iconbtn" data-action="day" data-value="-1" aria-label="Previous day">${ICON.left}</button>
        <button class="iconbtn" data-action="day" data-value="1" aria-label="Next day" ${isToday ? 'disabled' : ''}>${ICON.right}</button>
      </div></header>`;

  html += installHint();
  html += segmented('area', [['all', 'All'], ['personal', 'Personal'], ['work', 'Professional']], ui.area);

  if (!state.routines.length) {
    return html + `<div class="list"><div class="empty">
        <p>No routines yet. Add your own, or start with a set of common ones you can edit.</p>
        <button class="btn" data-action="seed">Use starter routines</button>
        <button class="btn ghost" data-action="new-routine">Add a routine</button></div></div>`;
  }

  const msg = rate == null ? 'Nothing scheduled' : rate === 1 ? 'All done. Nice work.' : `${rs.length - done} left`;
  html += `<div class="summary">${ring(rate, `${done} of ${rs.length} done`)}
      <div><div class="big">${done} of ${rs.length} done</div><div class="small">${msg}</div></div></div>`;

  for (const [t, label] of TIMES) {
    const group = rs.filter(r => r.time === t);
    if (!group.length) continue;
    html += `<div class="section-title"><span>${label}</span><span>${group.filter(r => isDone(r.id, ui.day)).length}/${group.length}</span></div><div class="list">`;
    for (const r of group) {
      const dn = isDone(r.id, ui.day);
      const st = streakOf(r);
      html += `<div class="item ${dn ? 'done' : ''}">
          <button class="check" data-action="toggle" data-id="${r.id}" aria-label="${dn ? 'Mark not done' : 'Mark done'}: ${esc(r.title)}">${ICON.check}</button>
          <button class="body" data-action="toggle" data-id="${r.id}" style="text-align:left">
            <div class="title">${esc(r.title)}</div>
            <div class="meta">${tag(r.area)}${st ? `<span class="streak">${st}-day streak</span>` : ''}</div>
          </button></div>`;
    }
    html += '</div>';
  }
  if (!rs.length) html += `<div class="list"><div class="empty"><p>Nothing scheduled for this day${ui.area !== 'all' ? ' in ' + AREAS[ui.area] : ''}.</p></div></div>`;
  html += `<div style="margin-top:20px"><button class="btn ghost" data-action="new-routine">Add a routine</button></div>`;
  return html;
}

function viewGoals() {
  const p = periodFor(ui.goalKind, ui.goalOffset);
  const gs = goalsFor(p.key, ui.area);
  const done = gs.filter(goalDone).length;
  const rate = gs.length ? done / gs.length : null;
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
  html += segmented('area', [['all', 'All'], ['personal', 'Personal'], ['work', 'Professional']], ui.area);

  if (gs.length) {
    html += `<div class="summary">${ring(rate, `${done} of ${gs.length} goals met`)}
      <div><div class="big">${done} of ${gs.length} goals met</div><div class="small">${ui.goalKind === 'week' ? 'Weekly' : 'Monthly'} goals${ui.area !== 'all' ? ' · ' + AREAS[ui.area] : ''}</div></div></div>`;
  }

  for (const area of ['personal', 'work']) {
    if (ui.area !== 'all' && ui.area !== area) continue;
    const group = gs.filter(g => g.area === area);
    html += `<div class="section-title"><span>${AREAS[area]}</span><span>${group.length ? group.filter(goalDone).length + '/' + group.length : ''}</span></div><div class="list">`;
    for (const g of group) {
      const dn = goalDone(g);
      if (g.target === 1) {
        html += `<div class="item ${dn ? 'done' : ''}">
          <button class="check" data-action="goal-check" data-id="${g.id}" aria-label="${dn ? 'Mark not done' : 'Mark done'}: ${esc(g.title)}">${ICON.check}</button>
          <button class="body" data-action="edit-goal" data-id="${g.id}" style="text-align:left"><div class="title">${esc(g.title)}</div></button>
          </div>`;
      } else {
        html += `<div class="item ${dn ? 'done' : ''}">
          <button class="body" data-action="edit-goal" data-id="${g.id}" style="text-align:left">
            <div class="title">${esc(g.title)}</div>
            <div class="bar"><i style="width:${Math.min(100, g.progress / g.target * 100)}%"></i></div>
          </button>
          <div class="stepper">
            <button data-action="goal-step" data-id="${g.id}" data-value="-1" aria-label="Decrease">−</button>
            <span class="count">${g.progress}/${g.target}</span>
            <button data-action="goal-step" data-id="${g.id}" data-value="1" aria-label="Increase">+</button>
          </div></div>`;
      }
    }
    html += `<button class="item add-row" data-action="new-goal" data-area="${area}"><span class="plus">+</span>Add ${AREAS[area].toLowerCase()} goal</button></div>`;
  }

  if (carryable.length) {
    html += `<div style="margin-top:16px"><button class="btn ghost" data-action="carry">Carry over ${carryable.length} unfinished from the previous ${ui.goalKind}</button></div>`;
  }

  html += `<div class="section-title"><span>Reflection</span></div>
    <textarea class="note" data-note="${p.key}" placeholder="What went well? What will you change ${ui.goalKind === 'week' ? 'next week' : 'next month'}?">${esc(state.notes[p.key] || '')}</textarea>`;
  return html;
}

function viewProgress() {
  const n = ui.range;
  const days = [];
  for (let i = n - 1; i >= 0; i--) days.push(ymd(addDays(new Date(), -i)));
  const rates = days.map(d => dayRate(d, ui.area));
  const valid = rates.filter(r => r != null);
  const avg = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  const perfect = valid.filter(r => r === 1).length;
  const active = state.routines.filter(r => !r.archived && (ui.area === 'all' || r.area === ui.area));
  const best = active.reduce((m, r) => Math.max(m, streakOf(r)), 0);

  let html = `<header class="head"><div><h1>Progress</h1><div class="sub">How your routines and goals are going</div></div></header>`;
  html += segmented('range', [['7', '7 days'], ['30', '30 days'], ['90', '90 days']], String(n));
  html += segmented('area', [['all', 'All'], ['personal', 'Personal'], ['work', 'Professional']], ui.area);

  html += `<div class="stats">
    <div class="stat"><div class="v">${avg == null ? '–' : pct(avg)}</div><div class="l">Avg. completion</div></div>
    <div class="stat"><div class="v">${perfect}</div><div class="l">Perfect days</div></div>
    <div class="stat"><div class="v">${best}</div><div class="l">Best streak</div></div></div>`;

  html += `<div class="section-title"><span>Daily completion</span></div><div class="chart"><div class="bars">`;
  days.forEach((d, i) => {
    const r = rates[i];
    const title = `${fmt(parse(d), { month: 'short', day: 'numeric' })}: ${r == null ? 'nothing scheduled' : pct(r)}`;
    html += `<div class="col ${r == null ? 'none' : ''} ${d === today() ? 'today' : ''}" title="${title}" aria-label="${title}" role="img"><i style="height:${r == null ? 0 : Math.max(r * 100, r > 0 ? 3 : 0)}%"></i></div>`;
  });
  html += `</div><div class="axis"><span>${fmt(parse(days[0]), { month: 'short', day: 'numeric' })}</span><span>Today</span></div></div>`;

  // Goals over recent periods
  const wk = [], mo = [];
  for (let i = -5; i <= 0; i++) wk.push(periodFor('week', i));
  for (let i = -5; i <= 0; i++) mo.push(periodFor('month', i));
  const goalRow = (p) => {
    const gs = goalsFor(p.key, ui.area);
    const d = gs.filter(goalDone).length;
    return `<div class="item"><div class="body"><div class="title">${p.rel === p.label ? p.label : p.rel}</div>
      <div class="bar"><i style="width:${gs.length ? d / gs.length * 100 : 0}%"></i></div></div>
      <span class="rate">${gs.length ? `${d}/${gs.length}` : '–'}</span></div>`;
  };
  html += `<div class="section-title"><span>Weekly goals met</span></div><div class="list">${wk.reverse().map(goalRow).join('')}</div>`;
  html += `<div class="section-title"><span>Monthly goals met</span></div><div class="list">${mo.reverse().slice(0, 3).map(goalRow).join('')}</div>`;

  if (active.length) {
    html += `<div class="section-title"><span>Routines · last ${n} days</span></div><div class="list">`;
    for (const r of active) {
      const rr = routineRate(r, n);
      const st = streakOf(r);
      html += `<div class="item"><div class="body"><div class="title">${esc(r.title)}</div>
        <div class="meta">${tag(r.area)}${st ? `<span class="streak">${st}-day streak</span>` : ''}</div>
        <div class="bar"><i style="width:${rr == null ? 0 : rr * 100}%"></i></div></div>
        <span class="rate">${rr == null ? '–' : pct(rr)}</span></div>`;
    }
    html += '</div>';
  }
  return html;
}

function viewSettings() {
  const daysText = r => r.days.length === 7 ? 'Every day'
    : r.days.join() === WEEKDAYS.join() ? 'Weekdays'
    : r.days.join() === '0,6' ? 'Weekends'
    : r.days.map(d => fmt(new Date(2024, 0, 7 + d), { weekday: 'short' })).join(', ');
  let html = `<header class="head"><div><h1>Manage</h1><div class="sub">Routines, backups and data</div></div></header>`;
  for (const [t, label] of TIMES) {
    const group = state.routines.filter(r => !r.archived && r.time === t);
    if (!group.length) continue;
    html += `<div class="section-title"><span>${label}</span></div><div class="list">`;
    for (const r of group) {
      html += `<button class="item" data-action="edit-routine" data-id="${r.id}"><div class="body">
        <div class="title">${esc(r.title)}</div><div class="meta">${tag(r.area)}<span>${daysText(r)}</span></div></div>${ICON.chev}</button>`;
    }
    html += '</div>';
  }
  html += `<div style="margin-top:16px"><button class="btn" data-action="new-routine">Add a routine</button></div>`;

  html += `<div class="section-title"><span>Backup</span></div>
    <div class="list">
      <button class="item" data-action="export"><div class="body"><div class="title">Export backup</div><div class="meta">Save your data as a file, e.g. to iCloud Drive</div></div>${ICON.chev}</button>
      <label class="item" style="cursor:pointer"><div class="body"><div class="title">Restore from backup</div><div class="meta">Replaces what's on this phone</div></div>${ICON.chev}
        <input type="file" accept="application/json,.json" data-action="import" hidden></label>
    </div>
    <p class="hint">Your data stays on this phone and is never uploaded. Export a backup now and then so you don't lose it if you delete the app.</p>
    <div style="margin-top:20px"><button class="btn danger" data-action="reset">Erase all data</button></div>`;
  return html;
}

function installHint() {
  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (standalone || localStorage.getItem('rhythm.hideInstall')) return '';
  return `<div class="install"><b>Install on your iPhone</b>In Safari, tap the Share button, then <b style="display:inline">Add to Home Screen</b>. Rhythm then opens full-screen and works offline.
    <div><button data-action="hide-install">Got it</button></div></div>`;
}

/* ---------- Sheets ---------- */
let sheetCtx = null;
function openSheet(html, ctx) {
  sheetCtx = ctx;
  const s = $('#sheet');
  s.innerHTML = `<div class="grab"></div>` + html;
  s.hidden = false; $('#sheet-backdrop').hidden = false;
  document.body.style.overflow = 'hidden';
  const first = s.querySelector('input[type=text]');
  if (first && !ctx.id) setTimeout(() => first.focus(), 250);
}
function closeSheet() {
  $('#sheet').hidden = true; $('#sheet-backdrop').hidden = true;
  document.body.style.overflow = ''; sheetCtx = null;
}

function routineSheet(r) {
  const v = r || { title: '', area: ui.area === 'work' ? 'work' : 'personal', time: 'morning', days: ALL_DAYS.slice() };
  openSheet(`<div class="sheet-head"><button class="cancel" data-action="close">Cancel</button>
      <h2>${r ? 'Edit routine' : 'New routine'}</h2><button data-action="save-routine">Save</button></div>
    <div class="field"><label for="f-title">Routine</label><input id="f-title" type="text" maxlength="80" value="${esc(v.title)}" placeholder="e.g. Meditate 10 minutes" enterkeyhint="done"></div>
    <div class="field"><span class="lbl">Area</span>${segmented('f-area', [['personal', 'Personal'], ['work', 'Professional']], v.area)}</div>
    <div class="field"><span class="lbl">Time of day</span>${segmented('f-time', TIMES, v.time)}</div>
    <div class="field"><span class="lbl">Repeat on</span><div class="days">${ALL_DAYS.map(d =>
      `<button data-action="f-day" data-value="${d}" aria-pressed="${v.days.includes(d)}" aria-label="${fmt(new Date(2024, 0, 7 + d), { weekday: 'long' })}">${DAY_LETTERS[d]}</button>`).join('')}</div></div>
    ${r ? `<button class="btn danger" data-action="delete-routine">Delete routine</button>` : ''}`,
    { kind: 'routine', id: r && r.id, area: v.area, time: v.time, days: v.days.slice() });
}

function goalSheet(g, area) {
  const p = periodFor(ui.goalKind, ui.goalOffset);
  const v = g || { title: '', area: area || 'personal', target: 1 };
  openSheet(`<div class="sheet-head"><button class="cancel" data-action="close">Cancel</button>
      <h2>${g ? 'Edit goal' : 'New goal'}</h2><button data-action="save-goal">Save</button></div>
    <div class="field"><label for="f-title">Goal for ${p.rel.toLowerCase()}</label><input id="f-title" type="text" maxlength="100" value="${esc(v.title)}" placeholder="${ui.goalKind === 'week' ? 'e.g. Finish the project proposal' : 'e.g. Read 2 books'}" enterkeyhint="done"></div>
    <div class="field"><span class="lbl">Area</span>${segmented('f-area', [['personal', 'Personal'], ['work', 'Professional']], v.area)}</div>
    <div class="field"><label for="f-target">How many times?</label><input id="f-target" type="number" inputmode="numeric" min="1" max="999" value="${v.target}">
      <p class="hint">Leave at 1 for a single to-do. Use a number for repeat targets, e.g. 4 workouts this week.</p></div>
    ${g ? `<button class="btn danger" data-action="delete-goal">Delete goal</button>` : ''}`,
    { kind: 'goal', id: g && g.id, area: v.area, key: g ? g.key : p.key });
}

/* ---------- Actions ---------- */
function setPressed(action, value) {
  document.querySelectorAll(`#sheet [data-action="${action}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.value === value));
}

const actions = {
  tab: v => { ui.tab = v; if (v === 'today') ui.day = today(); window.scrollTo(0, 0); },
  area: v => { ui.area = v; },
  day: v => { const n = ymd(addDays(parse(ui.day), +v)); if (n <= today()) ui.day = n; },
  toggle: (_, el) => {
    toggleRoutine(el.dataset.id, ui.day);
    if (navigator.vibrate) navigator.vibrate(8);
    const rs = routinesOn(ui.day, ui.area);
    if (rs.length && rs.every(r => isDone(r.id, ui.day)) && isDone(el.dataset.id, ui.day)) toast('Every routine done');
  },
  seed: () => {
    const t = today();
    STARTER_ROUTINES.forEach(([title, area, time, days]) =>
      state.routines.push({ id: uid(), title, area, time, days: days.slice(), createdAt: t }));
    state.seeded = true; save(); toast('Starter routines added. Edit them in Manage.');
  },
  'new-routine': () => { routineSheet(null); return false; },
  'edit-routine': (_, el) => { routineSheet(state.routines.find(r => r.id === el.dataset.id)); return false; },
  'f-area': v => { sheetCtx.area = v; setPressed('f-area', v); return false; },
  'f-time': v => { sheetCtx.time = v; setPressed('f-time', v); return false; },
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
    const data = { title, area: sheetCtx.area, time: sheetCtx.time, days: sheetCtx.days.slice() };
    if (sheetCtx.id) Object.assign(state.routines.find(r => r.id === sheetCtx.id), data);
    else state.routines.push({ id: uid(), createdAt: today(), ...data });
    save(); closeSheet();
  },
  'delete-routine': () => {
    if (!confirm('Delete this routine? Its history is removed from your stats.')) return false;
    const id = sheetCtx.id;
    state.routines = state.routines.filter(r => r.id !== id);
    for (const d of Object.keys(state.log)) {
      state.log[d] = state.log[d].filter(x => x !== id);
      if (!state.log[d].length) delete state.log[d];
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
    } else {
      state.goals.push({ id: uid(), key: sheetCtx.key, title, area: sheetCtx.area, target, progress: 0 });
    }
    save(); closeSheet();
  },
  'delete-goal': () => {
    if (!confirm('Delete this goal?')) return false;
    state.goals = state.goals.filter(g => g.id !== sheetCtx.id); save(); closeSheet();
  },
  'goal-check': (_, el) => {
    const g = state.goals.find(x => x.id === el.dataset.id);
    g.progress = goalDone(g) ? 0 : g.target; save();
    if (navigator.vibrate) navigator.vibrate(8);
  },
  'goal-step': (v, el) => {
    const g = state.goals.find(x => x.id === el.dataset.id);
    const was = goalDone(g);
    g.progress = Math.max(0, Math.min(g.target, g.progress + +v)); save();
    if (!was && goalDone(g)) toast('Goal met');
  },
  carry: () => {
    const p = periodFor(ui.goalKind, ui.goalOffset), prev = periodFor(ui.goalKind, ui.goalOffset - 1);
    const carried = new Set(goalsFor(p.key).map(g => g.from).filter(Boolean));
    const list = goalsFor(prev.key).filter(g => !goalDone(g) && !carried.has(g.id));
    list.forEach(g => state.goals.push({ id: uid(), key: p.key, title: g.title, area: g.area, target: g.target, progress: 0, from: g.id }));
    save(); toast(`Carried over ${list.length} goal${list.length === 1 ? '' : 's'}`);
  },
  range: v => { ui.range = +v; },
  'hide-install': () => { try { localStorage.setItem('rhythm.hideInstall', '1'); } catch (e) {} },
  export: () => { exportData(); return false; },
  reset: () => {
    if (!confirm('Erase all routines, goals and history from this phone? This cannot be undone.')) return false;
    state = blank(); save(); toast('All data erased');
  },
  close: () => { closeSheet(); return false; },
};

async function exportData() {
  const json = JSON.stringify({ app: 'rhythm', version: 1, exportedAt: new Date().toISOString(), data: state }, null, 2);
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
      const parsed = JSON.parse(reader.result);
      const data = parsed.data || parsed;
      if (!Array.isArray(data.routines) || !Array.isArray(data.goals)) throw new Error('bad');
      if (!confirm('Replace everything on this phone with this backup?')) return;
      state = Object.assign(blank(), data); save(); render(); toast('Backup restored');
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
  if (!el || el.tagName === 'INPUT') return;
  const fn = actions[el.dataset.action];
  if (!fn) return;
  e.preventDefault();
  if (fn(el.dataset.value, el) !== false) render();
});

document.addEventListener('change', e => {
  if (e.target.dataset.action === 'import' && e.target.files[0]) { importData(e.target.files[0]); e.target.value = ''; }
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
    actions[sheetCtx.kind === 'routine' ? 'save-routine' : 'save-goal']();
    render();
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

if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
