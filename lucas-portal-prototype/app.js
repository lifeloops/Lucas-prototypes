/* Lucas Owner and PM portals prototype.
   - PM portal: S.W. property managers see the portfolio and act on escalations
     only. Day-to-day dispatch lives in Lucas's existing resident manager portal;
     this prototype only receives what rises out of it (flags, approvals over the
     resident manager's limit) and sends work back into it.
   - Owner portal: the owner's buildings, with approvals, questions, capital
     decisions and the monthly report.
   Both portals share state, so an action in one shows up in the other.
   Handymen, concierge and the tenant QR form keep the screens Lucas already has. */

/* ================= State ================= */
const store = {
  get(k, d) { try { const v = localStorage.getItem('lucas-proto3:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('lucas-proto3:' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};
const LOCK = window.LUCAS_PORTAL || new URLSearchParams(location.search).get('portal');

const state = {
  portal: LOCK || store.get('portal', 'pm'),
  view: { owner: 'overview', pm: 'portfolio' },
  notes: store.get('notes', false),
  theme: store.get('theme', null),
  ownerBuilding: 'lucas',
  pmBuilding: 'all',
  perfBuilding: 'lucas',
  wos: OPEN_WOS.map(w => ({ ...w })),
  violations: VIOLATIONS.map(v => ({ ...v })),
  certs: CERTS.map(c => ({ ...c, filed: false })),
  approvals: APPROVALS.map(a => ({ ...a })),
  history: APPROVAL_HISTORY.slice(),
  threads: THREADS.map(t => ({ ...t, msgs: t.msgs.slice(), seenByOwner: t.msgs.length })),
  activity: ACTIVITY.slice(),
  owners: JSON.parse(JSON.stringify(OWNERS)),
  budgets: Object.fromEntries(BUILDINGS.map(b => [b.id, b.budget])),
  rmLimit: RM_LIMIT_DEFAULT,
  decisions: {},
  speedBy: 'category',
  nextWo: 4160,
  flash: null,
  toast: null,
};

/* ================= Helpers ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const pct = (n, d = 0) => (n * 100).toFixed(d) + '%';
const person = id => PEOPLE[id];
const B = id => BUILDINGS.find(b => b.id === id);
const owner = bid => state.owners[B(bid).owner];
const ownerBuildings = () => BUILDINGS.filter(b => b.owner === OWNER_SEAT).map(b => b.id);
const prio = id => PRIORITIES.find(p => p.id === id);
const target = w => prio(w.priority).targetH;
const isLate = w => w.ageH > target(w);
const sev = w => ['heat', 'emergency'].includes(w.priority) ? 0 : 1;
const actor = () => state.portal;
function fmtAge(h) { if (h < 1) return Math.max(1, Math.round(h * 60)) + 'm'; if (h < 48) return Math.round(h) + 'h'; return Math.round(h / 24) + 'd'; }
function fmtDur(h) { if (h < 24) return (h < 10 ? +h.toFixed(1) : Math.round(h)) + 'h'; return (h / 24).toFixed(1) + 'd'; }
function countdown(h, heat) {
  if (heat || h <= 0) return { text: 'Now', tone: 'danger' };
  return { text: h < 48 ? Math.round(h) + 'h left' : Math.round(h / 24) + 'd left', tone: h <= 24 ? 'danger' : h <= 7 * 24 ? 'warn' : 'ok' };
}
const avatar = id => { const p = person(id); return p ? `<span class="avatar ${p.type === 'vendor' ? 'vendor' : ''}" title="${attr(p.name)}">${p.initials}</span>` : ''; };
const note = html => `<div class="note">${html}</div>`;
const bchip = bid => `<span class="chip brand">${B(bid).name}</span>`;

function approvalLevel(a) {
  const o = owner(a.b);
  if (a.toOwner || (o.gate && a.amount >= o.threshold)) return 'owner';
  return a.amount <= state.rmLimit ? 'rm' : 'pm';
}
const levelLabel = a => ({ rm: `Resident manager · ${B(a.b).rm}`, pm: `Property manager · ${MANAGER.name}`, owner: `Owner · ${owner(a.b).name}` })[approvalLevel(a)];

function addActivity(b, ico, tone, who, what) { state.activity.unshift({ b, day: 'Today', ico, tone, who, what, when: 'just now' }); }
function toast(msg) { state.toast = msg; }

const I = {
  dash: '<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
  queue: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  feed: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 14 4-4 4 4 5-6"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 6h1M14 6h1M9 10h1M14 10h1M9 14h1M14 14h1M10 22v-4h4v4"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  report: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  in: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
  ok: '<path d="m5 12 5 5 9-10"/>',
  ask: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  flag: '<path d="M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v11s-1 1-4 1-5-2-8-2-4 1-4 1"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 9M22 21a7 7 0 0 0-5-6.7"/>',
  down: '<path d="M12 3v12M6 11l6 6 6-6M4 21h16"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
const askBtn = (bid, ref) => state.portal === 'owner' ? `<button class="btn btn-sm btn-ghost ask" data-ask="${attr(bid + '|' + ref)}" title="Ask your property manager about this">${icon('chat', 'i14')} Ask</button>` : '';

/* ================= Derived reporting ================= */
const MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
function rep(bid) {
  const b = B(bid), R = REPORT[bid], wos = state.wos.filter(w => w.b === bid);
  const cats = CATEGORY_NAMES.map((n, i) => [n, Math.round(R.spend.total * SPEND_SHARE[i] / 10) * 10, Math.round(R.spend.perUnitAvg * b.units * AVG_SHARE[i] / 10) * 10]);
  const total = cats.reduce((s, c) => s + c[1], 0);
  const vs = state.violations.filter(v => v.b === bid);
  return {
    b, R, wos, cats, total, perUnit: Math.round(total / b.units), rentRoll: b.units * b.rent,
    aging: [['Under 3 days', wos.filter(w => w.ageH < 72).length], ['3–7 days', wos.filter(w => w.ageH >= 72 && w.ageH < 168).length],
      ['8–30 days', wos.filter(w => w.ageH >= 168 && w.ageH < 720).length], ['Over 30 days', wos.filter(w => w.ageH >= 720).length]],
    late: wos.filter(isLate), vs, counts: { A: vs.filter(v => v.cls === 'A').length, B: vs.filter(v => v.cls === 'B').length, C: vs.filter(v => v.cls === 'C').length },
    stages: STAGE_BASE.map(([n, a, s, c]) => [n, +(a * R.stageFactor).toFixed(1), Math.round(s * R.stageFactor), +(c * R.stageFactor).toFixed(1)]),
    costs: COST_BASE.map(([n, v, t]) => [n, Math.round(v * R.costFactor), t]),
  };
}

function escalations(bf) {
  const inB = x => bf === 'all' || x.b === bf;
  const wos = state.wos.filter(inB);
  return {
    urgentLate: wos.filter(w => sev(w) === 0 && isLate(w) && !w.flagged),
    cure: state.violations.filter(v => inB(v) && !v.wo && v.dueH <= 7 * 24),
    approvals: state.approvals.filter(a => inB(a) && a.status === 'pending' && approvalLevel(a) === 'pm'),
    longLate: wos.filter(w => sev(w) === 1 && w.ageH - target(w) > 7 * 24 && !w.flagged),
    flagged: wos.filter(w => w.flagged),
    questions: state.threads.filter(t => inB(t) && t.msgs[t.msgs.length - 1].from === 'owner'),
    decisions: Object.entries(state.decisions).filter(([, d]) => inB(d) && !d.done),
    certs: state.certs.filter(c => inB(c) && !c.filed && c.dueH <= 7 * 24),
  };
}
const escCount = e => Object.values(e).reduce((s, a) => s + a.length, 0);

/* ================= Navigation ================= */
function navDef() {
  if (state.portal === 'owner') {
    const mine = ownerBuildings();
    const appr = state.approvals.filter(a => mine.includes(a.b) && a.status === 'pending' && approvalLevel(a) === 'owner').length;
    const unread = state.threads.filter(t => mine.includes(t.b) && t.msgs.length > t.seenByOwner).length;
    return [
      { label: owner('lucas').name },
      { id: 'overview', text: 'Overview', ic: 'dash' },
      { id: 'approvals', text: 'Approvals', ic: 'check', count: appr },
      { id: 'questions', text: 'Questions', ic: 'chat', count: unread },
      { id: 'activity', text: 'Activity', ic: 'feed' },
      { id: 'reports', text: 'Reports', ic: 'report' },
    ];
  }
  const e = escalations('all');
  return [
    { label: `${MANAGER.org} portfolio` },
    { id: 'portfolio', text: 'Portfolio', ic: 'building' },
    { id: 'escalations', text: 'Escalations', ic: 'flag', count: escCount(e) },
    { id: 'approvals', text: 'Approvals', ic: 'check', count: e.approvals.length },
    { id: 'questions', text: 'Owner questions', ic: 'chat', count: e.questions.length },
    { id: 'compliance', text: 'Compliance', ic: 'shield', tag: 'V1.5' },
    { id: 'performance', text: 'Performance', ic: 'chart' },
    { id: 'settings', text: 'Owners & limits', ic: 'sliders' },
  ];
}
const viewKey = () => state.portal;

function renderSidebar() {
  const cur = state.view[viewKey()];
  $('#sidebar').innerHTML = navDef().map(n => {
    if (n.label) return `<div class="side-label">${n.label}</div>`;
    const extra = n.count ? `<span class="count">${n.count}</span>` : n.tag ? `<span class="tag-v">${n.tag}</span>` : '';
    return `<button class="nav-item" data-view="${n.id}" ${n.id === cur ? 'aria-current="page"' : ''}>${icon(n.ic)}<span>${n.text}</span>${extra}</button>`;
  }).join('') + `<div class="side-foot">${state.portal === 'owner'
    ? `<b>${owner('lucas').contact}</b>${owner('lucas').name} · Owner`
    : `<b>${MANAGER.name}</b>${MANAGER.org} · property manager`}</div>`;
  $('#crumb').innerHTML = state.portal === 'owner' ? `<b>Owner portal</b> · ${owner('lucas').name}`
    : `<b>PM portal</b> · ${MANAGER.org} · ${BUILDINGS.length} buildings, ${BUILDINGS.reduce((s, b) => s + b.units, 0)} units`;
}

/* ================= Shared rows & figures ================= */
const AGE_BUCKETS = [['Under 1d', 0, 24], ['1–3d', 24, 72], ['4–7d', 72, 168], ['8–30d', 168, 720], ['Over 30d', 720, Infinity]];

function timing(w) {
  const t = target(w), over = w.ageH - t;
  return over > 0 ? `<span class="late">${fmtAge(over)} over</span>`
    : t - w.ageH <= 24 ? `<span class="late warn">due in ${fmtAge(t - w.ageH)}</span>` : `<span class="late ok">${fmtAge(w.ageH)} old</span>`;
}
function reassignSelect(w) {
  const opts = [...CREWS[w.b], ...VENDORS].filter(id => id !== w.assignee).map(id => `<option value="${id}">${person(id).name}</option>`).join('');
  return `<select class="select select-sm" data-reassign="${w.id}" aria-label="Reassign ${w.id}"><option value="">${w.assignee ? 'Reassign…' : 'Assign…'}</option>${opts}</select>`;
}
/* mode: 'pm' (escalation: reassign only) or 'read' */
function woRow(w, mode, showB) {
  const p = prio(w.priority);
  let action = '';
  if (mode === 'pm') action = reassignSelect(w) + (w.flagged ? `<button class="btn btn-sm" data-unflag="${w.id}">Resolve</button>` : '');
  const flash = state.flash === w.id ? ' style="background:var(--success-bg)"' : '';
  return `<li class="row"${flash}><span class="pdot p-${w.priority}" aria-label="${p.name}"></span>
    <div class="row-main"><div class="row-title">${w.title}</div>
      <div class="row-meta">${showB ? bchip(w.b) : ''}<span class="chip">${w.unit}</span><span class="chip round">${p.name}</span>${timing(w)}<span class="mono" style="font-size:12px">${w.id}</span></div>
      ${w.flagged && w.flagNote ? `<div class="flag-note">${icon('flag', 'i12')} ${B(w.b).rm}: “${esc(w.flagNote)}”</div>` : ''}</div>
    <div class="row-end">${w.assignee ? avatar(w.assignee) : '<span class="chip warn">Unassigned</span>'}${action}</div></li>`;
}
function vRow(v, canAct, showB) {
  const c = countdown(v.dueH, v.heat);
  const right = v.wo ? `<span class="chip ok">${v.wo} · ${v.woStatus}</span>`
    : canAct ? `<button class="btn btn-sm btn-accent" data-createwo="${attr(v.b + '|' + v.title)}">Create work order</button>` : '<span class="chip">Not in a work order yet</span>';
  return `<li class="row"><span class="vclass ${v.cls}" aria-label="Class ${v.cls}">${v.cls}</span>
    <div class="row-main"><div class="row-title">${v.title}</div>
      <div class="row-meta">${showB ? bchip(v.b) : ''}<span class="chip">${v.where}</span><span>Issued ${v.issued}</span>${v.heat ? '<span class="chip danger">Heat: correct immediately</span>' : v.rule ? `<span class="chip round">${v.rule}</span>` : ''}</div></div>
    <div class="row-end">${right}${askBtn(v.b, `HPD Class ${v.cls}: ${v.title}, ${v.where}`)}<span class="countdown ${c.tone}">${c.text}</span></div></li>`;
}
function approvalCard(a, canAct, opts = {}) {
  const lvl = approvalLevel(a);
  const o = owner(a.b);
  return `<article class="approval">
    <div><div class="row-meta" style="margin-bottom:6px">${bchip(a.b)}<span class="chip ${lvl === 'owner' ? 'warn' : lvl === 'pm' ? 'info' : ''}">Signs: ${levelLabel(a)}</span></div>
      <h3>${a.title}</h3>
      <div class="row-meta" style="margin-top:6px"><span class="chip">${person(a.vendor)?.name ?? a.vendor}</span><span>Requested by ${a.by} · ${a.when}</span><a class="attach" href="#" onclick="return false">${icon('file')}${a.file}</a></div>
      <p class="why">${a.why}</p>
      ${a.pmNote && lvl === 'owner' ? `<p class="why" style="background:var(--info-bg);color:var(--info-ink)"><b>${MANAGER.name}, ${MANAGER.org}:</b> ${a.pmNote}</p>` : ''}
      ${opts.ownerNote && canAct ? `<input class="input" data-note-for="${a.id}" placeholder="Add a note for ${MANAGER.name} (optional)" style="margin-top:10px">` : ''}</div>
    <div><div class="amt">${money(a.amount)}</div>
      <div class="acts">${canAct ? `<button class="btn" data-decide="${a.id}" data-decision="declined">Decline</button><button class="btn btn-accent" data-decide="${a.id}" data-decision="approved">Approve</button>`
        : `<span class="chip">Waiting on ${lvl === 'owner' ? o.name : lvl === 'pm' ? MANAGER.name : B(a.b).rm}</span>`}</div>
      ${opts.sendToOwner && lvl === 'pm' ? `<div class="acts" style="margin-top:6px"><button class="btn btn-sm btn-ghost" data-toowner="${a.id}">Send to owner instead</button></div>` : ''}</div>
  </article>`;
}
function segbar(parts) {
  const total = parts.reduce((a, [, n]) => a + n, 0) || 1;
  return `<div class="segbar" role="img" aria-label="${attr(parts.map(([l, n]) => `${l}: ${n}`).join(', '))}">${parts.map(([l, n], i) => n ? `
    <div style="flex:${n};background:var(--seq-${i + 1});color:var(--seq-ink-${i + 1})" data-tip="${attr(`<b>${l}</b><br>${n} open · ${pct(n / total)}`)}">${n / total > .08 ? n : ''}</div>` : '').join('')}</div>`;
}
function rentMeter(share) {
  const max = 0.15, tone = share >= 0.12 ? 'danger' : share >= 0.09 ? 'warn' : '';
  return `<div style="margin-top:10px"><div class="meter ${tone}" role="img" aria-label="${pct(share, 1)} of rent; reference line at 12%">
      <div class="fill" style="width:${Math.min(share / max, 1) * 100}%"></div><div class="mark" style="left:80%" data-tip="12% of rent: Property Meld says owner churn rises past this. No study cited."></div></div>
    <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-top:6px"><span>0%</span><span style="margin-left:auto;margin-right:calc(20% - 14px)">12% ref.</span><span>15%</span></div></div>`;
}
const budgetPace = 16 / 30;
function budgetMeter(bid, compact) {
  const b = B(bid), budget = state.budgets[bid], used = b.mtd / budget;
  const tone = used > budgetPace + .25 ? 'danger' : used > budgetPace + .1 ? 'warn' : '';
  return `<div class="meter ${tone}" ${compact ? 'style="width:80px;flex:none"' : ''} role="img" aria-label="${money(b.mtd)} of ${money(budget)}"><div class="fill" style="width:${Math.min(used, 1) * 100}%"></div><div class="mark pace" style="left:${budgetPace * 100}%" data-tip="Even pace: ${money(budget * budgetPace)} by Nov 16"></div></div>`;
}
const budgetChip = bid => { const used = B(bid).mtd / state.budgets[bid]; return used > budgetPace + .25 ? '<span class="chip danger">Well ahead of pace</span>' : used > budgetPace + .1 ? '<span class="chip warn">Ahead of pace</span>' : '<span class="chip ok">On pace</span>'; };
function buildingSelect(key, value, withAll, ids = BUILDINGS.map(b => b.id), allLabel = 'All buildings') {
  return `<select class="select" data-bsel="${key}" aria-label="Building">${withAll ? `<option value="all">${allLabel}</option>` : ''}${ids.map(id => `<option value="${id}" ${value === id ? 'selected' : ''}>${B(id).name} · ${B(id).address}</option>`).join('')}</select>`;
}

/* ================= PM portal · property manager seat ================= */
function pmPortfolio() {
  const all = state.wos, late = all.filter(isLate);
  const cOpen = state.violations.filter(v => v.cls === 'C').length;
  const e = escalations('all');
  return `<div class="view-head"><div><h1>Portfolio</h1><p>${BUILDINGS.length} buildings, ${BUILDINGS.reduce((s, b) => s + b.units, 0)} units. Resident managers run daily work in the day-to-day portal; you see everything and act on what rises above it.</p></div></div>
  <div class="view-body">
    ${note('<b>Research:</b> NYC managers run 5–8 buildings each. Cross-building comparison scored 8/12: the same metrics side by side show which building needs you this week. Budgets are yours to set here.')}
    <div class="grid-4">
      <div class="stat"><div class="label">Open work orders</div><div class="value">${all.length}</div><div class="delta">${late.length} past target</div></div>
      <div class="stat ${late.some(w => sev(w) === 0) ? 'alert' : ''}"><div class="label">Heat or Class C past target</div><div class="value">${late.filter(w => sev(w) === 0).length}</div><div class="delta">across all buildings</div></div>
      <div class="stat ${cOpen ? 'alert' : ''}"><div class="label">Open Class C violations</div><div class="value">${cOpen}</div><div class="delta">${state.violations.length} open in all classes</div></div>
      <div class="stat"><div class="label">Escalations waiting on you</div><div class="value">${escCount(e)}</div><div class="delta"><button class="linkish" data-view="escalations">Open escalations →</button></div></div>
    </div>
    <section class="card"><div class="card-head"><div><h2>Buildings side by side</h2><p class="sub">Last 30 days. Click a building to open its performance.</p></div></div>
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Building</th><th class="r">Escalations</th><th class="r">Open</th><th class="r">Past target</th><th class="r">Class C</th><th class="r">Median days</th><th class="r">Emerg. in 24h</th><th class="r">Spend / unit</th><th>November spend · budget</th></tr></thead><tbody>
      ${BUILDINGS.map(b => {
        const r = rep(b.id), s = r.R.speed, eb = escCount(escalations(b.id)), up = s.median > s.prior3;
        return `<tr><td style="min-width:200px"><button class="linkish" data-openb="${b.id}"><b>${b.name}</b></button><div class="muted" style="font-size:12.5px">${b.address} · ${b.units} units<br>Resident manager ${b.rm}</div></td>
          <td class="r">${eb ? `<button class="linkish" data-escb="${b.id}"><span class="count-pill">${eb}</span></button>` : '<span class="muted">0</span>'}</td>
          <td class="r">${r.wos.length}</td><td class="r">${r.late.length ? `<span class="flag">${r.late.length}</span>` : 0}</td><td class="r">${r.counts.C ? `<span class="flag">${r.counts.C}</span>` : 0}</td>
          <td class="r">${s.median} <span class="${up ? 'flag' : 'muted'}" style="font-size:12px">${up ? '↑' : '↓'}</span></td>
          <td class="r">${pct(s.in24 / s.emergencies)}</td><td class="r">${money(r.perUnit)} <span class="muted" style="font-size:12px">vs ${money(r.R.spend.perUnitAvg)}</span></td>
          <td><div style="display:flex;align-items:center;gap:8px" data-tip="${attr(`${money(b.mtd)} spent of ${money(state.budgets[b.id])}`)}">${budgetMeter(b.id, true)}
            <input class="input input-num" type="number" step="100" min="0" value="${state.budgets[b.id]}" data-budget="${b.id}" aria-label="November budget for ${b.name}"></div></td></tr>`;
      }).join('')}
      </tbody></table><p class="foot-note" style="margin-top:12px">The meter marker is even pace for Nov 1–16. Edit a budget and the meters update everywhere.</p></div></section>
  </div>`;
}

function pmEscalations() {
  const bf = state.pmBuilding, e = escalations(bf);
  const band = (cls, label, n) => `<div class="band ${cls}">${label} <span class="mono">${n}</span></div>`;
  const sec = [];
  if (e.urgentLate.length) sec.push(band('danger', 'Heat and Class C past target', e.urgentLate.length) + `<ul class="rows">${e.urgentLate.map(w => woRow(w, 'pm', true)).join('')}</ul>`);
  if (e.cure.length) sec.push(band('danger', 'Cure deadline, no work order', e.cure.length) + `<ul class="rows">${e.cure.map(v => vRow(v, true, true)).join('')}</ul>`);
  if (e.approvals.length) sec.push(band('warn', `Approvals over ${money(state.rmLimit)}`, e.approvals.length) + `<ul class="rows">${e.approvals.map(a => `
    <li class="row"><span class="pdot p-urgent"></span><div class="row-main"><div class="row-title">${a.title}</div><div class="row-meta">${bchip(a.b)}<span class="chip">${money(a.amount)}</span><span>${a.by}</span></div></div>
      <div class="row-end"><button class="btn btn-sm" data-decide="${a.id}" data-decision="declined">Decline</button><button class="btn btn-sm btn-accent" data-decide="${a.id}" data-decision="approved">Approve</button></div></li>`).join('')}</ul>`);
  if (e.flagged.length) sec.push(band('warn', 'Flagged by resident managers', e.flagged.length) + `<ul class="rows">${e.flagged.map(w => woRow(w, 'pm', true)).join('')}</ul>`);
  if (e.questions.length || e.decisions.length) sec.push(band('neutral', 'Owners waiting on you', e.questions.length + e.decisions.length) + `<ul class="rows">
    ${e.questions.map(t => `<li class="row"><span class="ico">${icon('chat')}</span><div class="row-main"><div class="row-title">“${esc(t.msgs[t.msgs.length - 1].text)}”</div><div class="row-meta">${bchip(t.b)}<span>${owner(t.b).name}</span><span>${t.ref}</span></div></div>
      <div class="row-end"><button class="btn btn-sm" data-view="questions">Reply</button></div></li>`).join('')}
    ${e.decisions.map(([rid, d]) => `<li class="row"><span class="ico brand">${icon('building')}</span><div class="row-main"><div class="row-title">${d.label}</div><div class="row-meta">${bchip(d.b)}<span>${owner(d.b).name} · ${d.when}</span></div></div>
      <div class="row-end"><button class="btn btn-sm" data-decision-done="${rid}">${d.choice === 'approve' ? 'Scheduled' : d.choice === 'quotes' ? 'Quotes requested' : 'Noted'}</button></div></li>`).join('')}</ul>`);
  if (e.certs.length) sec.push(band('warn', 'Certifications due this week', e.certs.length) + `<ul class="rows">${e.certs.map(certRow).join('')}</ul>`);
  if (e.longLate.length) sec.push(band('neutral', 'Overdue more than a week', e.longLate.length) + `<ul class="rows">${e.longLate.map(w => woRow(w, 'pm', true)).join('')}</ul>`);
  return `<div class="view-head"><div><h1>Escalations</h1><p>Only what rises above the resident managers. Daily dispatch stays in their day-to-day portal.</p></div>
    <div class="head-right">${buildingSelect('pm', bf, true)}</div></div>
  <div class="view-body">
    ${note('<b>Escalations only:</b> resident managers dispatch daily work in the day-to-day portal. Reassign appears only on flagged, Class C or long-overdue jobs, so two people never dispatch the same routine job. Changes sync back to the resident manager.')}
    <section class="card">${sec.length ? sec.join('').replace('class="band', 'style="border-top:0" class="band') : '<div class="empty">Nothing needs you. The resident managers have it.</div>'}</section>
  </div>`;
}
function certRow(c) {
  const cd = countdown(c.dueH);
  return `<li class="row"><span class="ico ${c.filed ? 'ok' : ''}">${icon(c.filed ? 'ok' : 'file')}</span><div class="row-main"><div class="row-title">${c.title}</div><div class="row-meta">${bchip(c.b)}<span>${c.status}</span></div></div>
    <div class="row-end">${c.filed ? '<span class="chip ok">Filed with HPD</span>' : `<button class="btn btn-sm" data-file-cert="${c.id}">Mark filed</button><span class="countdown ${cd.tone}">${cd.text}</span>`}</div></li>`;
}

function approvalsView() {
  const a = actor();
  let mine, others, title, sub;
  if (a === 'owner') {
    const ids = ownerBuildings();
    mine = state.approvals.filter(x => ids.includes(x.b) && x.status === 'pending' && approvalLevel(x) === 'owner');
    others = state.approvals.filter(x => ids.includes(x.b) && x.status === 'pending' && approvalLevel(x) !== 'owner');
    title = 'Approvals'; sub = `You sign off on repairs of ${money(owner('lucas').threshold)} or more. Your property manager handles the rest and you see it in Activity.`;
  } else {
    mine = state.approvals.filter(x => x.status === 'pending' && approvalLevel(x) === 'pm');
    others = state.approvals.filter(x => x.status === 'pending' && approvalLevel(x) === 'owner');
    title = 'Approvals'; sub = `Requests over ${money(state.rmLimit)}, across the portfolio. Owners who opted in sign the big ones.`;
  }
  const ids = a === 'owner' ? ownerBuildings() : BUILDINGS.map(b => b.id);
  const hist = state.history.filter(h => ids.includes(h.b));
  return `<div class="view-head"><div><h1>${title}</h1><p>${sub}</p></div></div>
  <div class="view-body">
    ${note(a === 'owner' ? '<b>Research:</b> 84% of owners want to approve large repairs. The threshold is opt-in and set with your property manager.'
      : '<b>Who signs:</b> the amount decides. Up to the resident manager’s limit, the resident manager. Above it, the property manager. At or above an owner’s threshold, if that owner opted in, the owner. Gates default light.')}
    ${mine.length ? mine.map(x => approvalCard(x, true, { ownerNote: a === 'owner', sendToOwner: a === 'pm' })).join('') : `<div class="card"><div class="empty">Nothing waiting on you.</div></div>`}
    ${others.length ? `<p class="subhead" style="margin:8px 0 0">Waiting on someone else</p>${others.map(x => approvalCard(x, false)).join('')}` : ''}
    <section class="card"><div class="card-head"><div><h2>Decided</h2></div></div>
      <div class="card-body flush"><ul class="rows">${hist.map(h => `
        <li class="row"><span class="ico ${h.decision === 'approved' ? 'ok' : ''}">${icon(h.decision === 'approved' ? 'ok' : 'x')}</span>
          <div class="row-main"><div class="row-title">${h.title}</div><div class="row-meta">${bchip(h.b)}<span>${h.decision === 'approved' ? 'Approved' : 'Declined'} by ${h.by} · ${h.when}</span>${h.note ? `<span>“${esc(h.note)}”</span>` : ''}</div></div>
          <div class="row-end"><b class="num" style="font-weight:600">${money(h.amount)}</b></div></li>`).join('') || '<div class="empty">Nothing yet.</div>'}</ul></div></section>
  </div>`;
}

function questionsView() {
  const isOwner = state.portal === 'owner';
  const ids = isOwner ? ownerBuildings() : BUILDINGS.map(b => b.id);
  const ts = state.threads.filter(t => ids.includes(t.b));
  if (isOwner) ts.forEach(t => { t._unread = t.msgs.length > t.seenByOwner; t.seenByOwner = t.msgs.length; });
  const open = ts.filter(t => t.msgs[t.msgs.length - 1].from === 'owner'), done = ts.filter(t => t.msgs[t.msgs.length - 1].from === 'pm');
  const thread = t => `<article class="thread card">
    <div class="card-head"><div><div class="row-meta" style="margin-bottom:4px">${bchip(t.b)}${!isOwner ? `<span>${owner(t.b).name}</span>` : ''}${isOwner && t._unread ? '<span class="chip ok">New reply</span>' : ''}</div>
      <h2 style="font-size:16px">${esc(t.ref)}</h2></div></div>
    <div class="card-body">${t.msgs.map(m => `<div class="msg ${m.from}"><div class="msg-who">${m.from === 'owner' ? owner(t.b).contact + ' · ' + owner(t.b).name : MANAGER.name + ' · ' + MANAGER.org}<span>${m.when}</span></div><div>${esc(m.text)}</div></div>`).join('')}
      <div class="composer"><textarea class="input" rows="2" data-reply-text="${t.id}" placeholder="${isOwner ? 'Follow up…' : 'Reply to ' + owner(t.b).contact + '…'}"></textarea><button class="btn btn-accent btn-sm" data-reply="${t.id}">Send</button></div></div></article>`;
  return `<div class="view-head"><div><h1>${isOwner ? 'Questions' : 'Owner questions'}</h1><p>${isOwner ? `Ask about any job, line item or violation. ${MANAGER.name} at ${MANAGER.org} answers here.` : 'Questions owners asked from their portal, about a specific job, line item or violation.'}</p></div>
    ${isOwner ? `<div class="head-right"><button class="btn btn-accent" data-ask="${attr(state.ownerBuilding === 'all' ? 'lucas' : state.ownerBuilding)}|General question">${icon('chat', 'i14')} Ask a question</button></div>` : ''}</div>
  <div class="view-body">
    ${note('<b>Research:</b> 57% of owners left a manager over poor communication and 34% over lack of transparency. A question pinned to the exact line item turns “what is this charge?” into a one-minute answer.')}
    ${open.length ? `<p class="subhead" style="margin:0">${isOwner ? 'Waiting on your property manager' : 'Needs a reply'}</p>${open.map(thread).join('')}` : ''}
    ${done.length ? `<p class="subhead" style="margin:0">${isOwner ? 'Answered' : 'Answered · owner can follow up'}</p>${done.map(thread).join('')}` : ''}
    ${!ts.length ? '<div class="card"><div class="empty">No questions yet.</div></div>' : ''}
  </div>`;
}

function pmSettings() {
  return `<div class="view-head"><div><h1>Owners and limits</h1><p>Who signs what, and what each owner receives. Every gate is opt-in and starts light.</p></div></div>
  <div class="view-body">
    ${note('<b>Research risk:</b> “bad news shows too.” Owners see slow repairs and open violations. The answer here is control over gates and reports, not hiding the data: violations are public on NYC Open Data anyway.')}
    <section class="card"><div class="card-head"><div><h2>Resident manager approval limit</h2><p class="sub">Applies to every building. Above it, requests come to you.</p></div></div>
      <div class="card-body"><select class="select" data-rmlimit aria-label="Resident manager approval limit">${[500, 1000, 2500].map(v => `<option value="${v}" ${state.rmLimit === v ? 'selected' : ''}>${money(v)}</option>`).join('')}</select></div></section>
    ${Object.entries(state.owners).map(([oid, o]) => `
    <section class="card"><div class="card-head"><span class="avatar" style="width:40px;height:40px">${o.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span><div><h2>${o.name}</h2><p class="sub">${BUILDINGS.filter(b => b.owner === oid).map(b => b.name).join(', ')} · contact ${o.contact}</p></div></div>
      <div class="card-body flush"><ul class="rows">
        <li class="row"><div class="row-main"><div class="row-title">Owner approves large repairs</div><div class="row-meta">Opt-in. When off, you approve everything above the resident manager’s limit.</div></div>
          <label class="switch"><input type="checkbox" data-gate="${oid}" ${o.gate ? 'checked' : ''} aria-label="Owner approval gate for ${o.name}"><span></span></label></li>
        <li class="row"><div class="row-main"><div class="row-title">At or above</div></div>
          <select class="select" data-threshold="${oid}" ${o.gate ? '' : 'disabled'} aria-label="Owner approval threshold">${[2500, 5000, 10000, 25000].map(v => `<option value="${v}" ${o.threshold === v ? 'selected' : ''}>${money(v)}</option>`).join('')}</select></li>
        <li class="row"><div class="row-main"><div class="row-title">Monthly report email</div><div class="row-meta">The owner can change this from their portal too.</div></div>
          <select class="select" data-report="${oid}" aria-label="Report schedule">${[['off', 'Off'], ['monthly', 'Monthly, on the 1st'], ['weekly', 'Weekly, on Mondays']].map(([v, l]) => `<option value="${v}" ${o.report === v ? 'selected' : ''}>${l}</option>`).join('')}</select></li>
      </ul></div></section>`).join('')}
  </div>`;
}

/* ================= Shared: compliance & performance ================= */
function complianceView() {
  const a = actor(), bf = state.pmBuilding;
  const vs = state.violations.filter(v => bf === 'all' || v.b === bf).sort((x, y) => (x.heat ? -1 : x.dueH) - (y.heat ? -1 : y.dueH));
  const groups = [['Next 24 hours', v => v.heat || v.dueH <= 24, 'danger'], ['This week', v => !v.heat && v.dueH > 24 && v.dueH <= 168, 'warn'], ['Later', v => !v.heat && v.dueH > 168, 'neutral']];
  const showB = bf === 'all';
  return `<div class="view-head"><div><h1>Compliance</h1><p>Open HPD and DOB violations with their cure clocks, linked to the work orders fixing them.</p></div>
    <div class="head-right"><span class="chip round">NYC Open Data · as of Nov 15</span>${a === 'pm' ? buildingSelect('pm', bf, true) : ''}</div></div>
  <div class="view-body">
    ${note('<b>Research (10/12) · V1.5:</b> fixing a violation isn’t enough; the correction has to be certified on time or penalties keep running. SiteCompli sells this as a separate tool; linking each violation to its work order is what only a work-order system can do.')}
    <section class="card"><div class="card-head"><div><h2>Cure deadlines</h2><p class="sub">${vs.filter(v => !v.wo).length} not in a work order yet. ${a === 'pm' ? 'Creating one sends it to the resident manager’s queue in the day-to-day portal.' : 'Your property manager opens work orders for these.'}</p></div></div>
      <div class="card-body flush">${groups.map(([label, fn, tone]) => { const g = vs.filter(fn); return g.length ? `<div class="band ${tone}">${label} <span class="mono">${g.length}</span></div><ul class="rows">${g.map(v => vRow(v, a === 'pm', showB)).join('')}</ul>` : ''; }).join('')}</div></section>
    <div class="grid-2">
      <section class="card"><div class="card-head"><div><h2>Certifications of correction</h2><p class="sub">The repair is done. File the proof before the clock runs out.</p></div></div>
        <div class="card-body flush"><ul class="rows">${state.certs.filter(c => bf === 'all' || c.b === bf).map(certRow).join('') || '<div class="empty">None due.</div>'}</ul></div></section>
      <section class="card"><div class="card-head"><div><h2>Recurring filings and notices</h2><p class="sub">So nothing depends on memory.</p></div></div>
        <div class="card-body flush"><ul class="rows">${FILINGS.map(x => `<li class="row"><span class="ico">${icon('cal')}</span><div class="row-main"><div class="row-title">${x.title}</div><div class="row-meta"><span>${x.scope}</span></div></div><span class="mono" style="font-size:13px">${x.due}</span></li>`).join('')}</ul></div></section>
    </div>
  </div>`;
}

function stageRows(bid) {
  const r = rep(bid);
  if (state.speedBy === 'category') return r.stages.map(([n, a, b, c]) => ({ label: n, parts: [a, b, c], total: a + b + c })).sort((x, y) => y.total - x.total);
  const f = r.R.stageFactor;
  return [['In-house crew', 2.5, 14, 4], ['Kessler Plumbing', 5, 52, 12], ['Boro Pest Control', 7, 101, 2], ['Citywide Boiler Co.', 2, 9, 4], ["Ray's Electric", 6, 44, 7], ['Midtown Elevator Co.', 3, 38, 9]]
    .map(([n, a, b, c]) => ({ label: n, parts: [+(a * f).toFixed(1), Math.round(b * f), +(c * f).toFixed(1)], total: 0 })).map(x => ({ ...x, total: x.parts[0] + x.parts[1] + x.parts[2] })).sort((x, y) => y.total - x.total);
}
function performanceView() {
  const a = actor(), bid = state.perfBuilding, b = B(bid);
  const rows = stageRows(bid);
  const worst = rows.slice().sort((x, y) => y.parts[1] / y.total - x.parts[1] / x.total)[0];
  const share = rows.reduce((s, r) => s + r.parts[1], 0) / rows.reduce((s, r) => s + r.total, 0);
  return `<div class="view-head"><div><h1>Performance</h1><p>Last 30 days at ${b.name}, ${b.address}. Where the time and the money go.</p></div>
    <div class="head-right">${a === 'pm' ? buildingSelect('perf', bid, false) : ''}<div class="seg" role="group" aria-label="Split time by"><button data-speedby="category" aria-pressed="${state.speedBy === 'category'}">By category</button><button data-speedby="who" aria-pressed="${state.speedBy === 'who'}">Crew and vendors</button></div></div></div>
  <div class="view-body">
    <div class="grid-3">${['Reported → assigned', 'Assigned → started', 'Started → done'].map((s, i) => {
      const f = REPORT[bid].stageFactor, now = STAGE_MEDIANS[i][0] * f, prev = STAGE_MEDIANS[i][1] * f * (bid === 'gc' ? .85 : 1), up = now > prev;
      return `<div class="stat"><div class="label">${s}</div><div class="value">${fmtDur(now)}</div><div class="delta"><span class="${up ? 'up-bad' : 'down-good'}">${up ? '↑' : '↓'} ${fmtDur(Math.abs(now - prev))}</span> vs. prior 30 days</div></div>`;
    }).join('')}</div>
    <div class="callout">${icon('alert')}<div><b>${pct(share)} of the wait comes after a job is assigned.</b> ${worst.label} spends ${pct(worst.parts[1] / worst.total)} of its time between assigned and started, mostly waiting for a booked slot.</div></div>
    <section class="card"><div class="card-head"><div><h2>Where the time goes</h2><p class="sub">Median hours per stage, slowest first. The in-house crew is one row: this shows where time goes, not who to blame.</p></div></div>
      ${note('<b>Research (11/12):</b> delays tend to come after assignment, not before (Property Meld). Splitting by stage says whether to fix intake, scheduling or the work itself.')}
      <div class="card-body"><div data-chart="stageBars" data-b="${bid}"></div><div class="legend">${['Reported → assigned', 'Assigned → started', 'Started → done'].map((s, i) => `<span><i style="background:var(--seq-${i + 1})"></i>${s}</span>`).join('')}</div></div></section>
    <section class="card"><div class="card-head"><div><h2>Repeat visits</h2><p class="sub">Reopen = another request for the same unit and category within 30 days. Vendors by name; the in-house crew together.</p></div></div>
      ${note('<b>Research (9/12), adjusted:</b> the per-person staff ranking is dropped. Lucas tracks work, not people. Vendors are contracts, so they stay named.')}
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Who</th><th class="r">Jobs done</th><th class="r">Median time</th><th class="r">Reopen rate</th><th class="r">Avg. cost</th></tr></thead><tbody>
      ${WHO_PERF.map(([id, jobs, med, reo, cost]) => { const crew = id === 'crew'; return `<tr><td><div class="who">${crew ? `<span class="avatar">${icon('people', 'i14')}</span>` : avatar(id)}<div><div style="font-weight:500">${crew ? 'In-house crew' : person(id).name}</div><div class="muted" style="font-size:12.5px">${crew ? CREWS[bid].map(x => person(x).role).join(', ') : person(id).role}</div></div></div></td>
        <td class="r">${crew ? Math.round(b.units * .67) : jobs}</td><td class="r">${(med * REPORT[bid].stageFactor).toFixed(1)}d</td><td class="r">${reo > .1 ? `<span class="flag">${icon('flag', 'i12')} ${pct(reo)}</span>` : pct(reo)}</td><td class="r">${money(cost)}</td></tr>`; }).join('')}
      </tbody></table></div></section>
    <div class="split">
      <section class="card"><div class="card-head"><div><h2>Cost per job vs. budget</h2><p class="sub">Shaded band: $235–$250, typical per job across Property Meld’s network.</p></div></div>
        <div class="card-body"><div data-chart="costBars" data-b="${bid}"></div><div class="legend"><span><i style="background:var(--accent)"></i>Average cost per job</span><span><i class="tick"></i>Budget per job</span><span><i style="background:var(--info-bg);box-shadow:inset 0 0 0 1px var(--info-line)"></i>Network typical</span></div></div></section>
      <section class="card"><div class="card-head"><div><h2>November spend</h2><p class="sub">Nov 1–16 against the monthly budget${a === 'pm' ? ' you set under Portfolio' : ''}.</p></div></div>
        <div class="card-body"><div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><span style="font-size:28px;font-weight:600;letter-spacing:-.02em">${money(b.mtd)}</span><span class="muted">of ${money(state.budgets[bid])}</span><span style="margin-left:auto">${budgetChip(bid)}</span></div>
          <div style="margin-top:12px">${budgetMeter(bid)}</div><p class="foot-note" style="margin-top:10px">The marker is even pace, ${pct(budgetPace)} of the month.</p></div></section>
    </div>
  </div>`;
}

/* ================= Owner portal ================= */
function ownerHeadActions() {
  return `<button class="btn btn-sm" data-print>${icon('down', 'i14')} Download report</button>`;
}
function ownerOverview() {
  const ids = ownerBuildings(), bsel = state.ownerBuilding;
  const head = `<div class="view-head"><div><h1>${bsel === 'all' ? owner('lucas').name : `${B(bsel).name} · ${B(bsel).address}`}</h1>
      <p>${bsel === 'all' ? `${ids.length} buildings managed by ${MANAGER.org}` : `Last 30 days · ${B(bsel).units} units · managed by ${MANAGER.org} · resident manager ${B(bsel).rm}`}</p></div>
    <div class="head-right">${buildingSelect('owner', bsel, true, ids, 'All my buildings')}${bsel === 'all' ? '' : ownerHeadActions()}</div></div>`;
  if (bsel === 'all') return head + `<div class="view-body">${ownerNeedsYou(ids)}<div class="grid-2">${ids.map(id => {
    const r = rep(id), s = r.R.speed;
    return `<section class="card"><div class="card-head"><div><h2>${B(id).name}</h2><p class="sub">${B(id).address} · ${B(id).units} units</p></div><div class="card-head-right"><button class="btn btn-sm" data-ownerb="${id}">Open</button></div></div>
      <div class="card-body"><dl class="kv"><dt>Median repair time</dt><dd>${s.median} days</dd><dt>Open requests</dt><dd>${r.wos.length} · ${r.late.length} past target</dd><dt>Maintenance spend per unit</dt><dd>${money(r.perUnit)} / mo</dd><dt>Open HPD violations</dt><dd>${r.vs.length}${r.counts.C ? ` · <span class="flag">${r.counts.C} Class C</span>` : ''}</dd></dl></div></section>`;
  }).join('')}</div></div>`;

  const r = rep(bsel), s = r.R.speed, sp = r.R.spend;
  const cViol = r.vs.find(v => v.cls === 'C');
  return head + `<div class="view-body">
    ${note('<b>Owner portal, upgraded from view-only:</b> the same five analytics from the research, now with actions. Ask about any line, approve large repairs, decide on capital items, and download or schedule the report.')}
    ${ownerNeedsYou([bsel])}
    <div class="grid-4">
      <div class="stat"><div class="label">Median repair time</div><div class="value">${s.median} <small>days</small></div><div class="delta"><span class="${s.median > s.prior3 ? 'up-bad' : 'down-good'}">${s.median > s.prior3 ? '↑' : '↓'} ${Math.abs(s.prior3 - s.median).toFixed(1)} d</span> vs. prior 3 months</div></div>
      <div class="stat"><div class="label">Open requests</div><div class="value">${r.wos.length}</div><div class="delta">${r.late.length} past target</div></div>
      <div class="stat"><div class="label">Spend per unit</div><div class="value">${money(r.perUnit)} <small>/ mo</small></div><div class="delta"><span class="${r.perUnit > sp.perUnitAvg ? 'up-bad' : 'down-good'}">${r.perUnit > sp.perUnitAvg ? '↑' : '↓'} ${money(Math.abs(r.perUnit - sp.perUnitAvg))}</span> vs. 12-month average</div></div>
      <div class="stat ${r.counts.C ? 'alert' : ''}"><div class="label">Open HPD violations</div><div class="value">${r.vs.length}</div><div class="delta">${r.counts.C ? `<span class="up-bad">${r.counts.C} Class C</span> · ${countdown(cViol.dueH, cViol.heat).text}` : 'No Class C'}</div></div>
    </div>

    <section class="card"><div class="card-head"><span class="rank">1</span><div><h2>Repair speed and open backlog</h2><p class="sub">How fast requests go from reported to done, and what is still open.</p></div><div class="card-head-right">${askBtn(bsel, 'Repair speed and open backlog')}</div></div>
      ${note('<b>Research (12/12):</b> 43% of owners judge their manager on response time, 31% on turnaround. Only 2 of 25 competitor portals show this.')}
      <div class="card-body split"><div>
        <div class="hero"><span class="hero-num">${s.median}</span><span class="hero-unit">days, median from request to done</span></div>
        <div data-chart="speedLine" data-b="${bsel}" style="height:190px;margin-top:10px"></div>
        <div class="legend"><span><i class="line" style="border-color:var(--accent)"></i>Median days to done, by month</span><span><i class="ref"></i>6.8 days: resident satisfaction starts to drop</span></div></div>
      <div><p class="subhead">Open now, by age</p>${segbar(r.aging)}<div class="legend">${r.aging.map(([l], i) => `<span><i style="background:var(--seq-${i + 1})"></i>${l}</span>`).join('')}</div>
        <p class="subhead" style="margin-top:24px">Emergencies closed within 24 hours</p>
        <div style="display:flex;align-items:baseline;gap:8px"><span style="font-size:28px;font-weight:600">${s.in24} of ${s.emergencies}</span><span class="muted">${pct(s.in24 / s.emergencies)}</span></div>
        <div class="meter" style="margin-top:8px"><div class="fill" style="width:${s.in24 / s.emergencies * 100}%"></div></div><p class="foot-note" style="margin-top:8px">${s.miss}</p></div></div></section>

    <section class="card"><div class="card-head"><span class="rank">2</span><div><h2>Where the maintenance money went</h2><p class="sub">${money(r.total)} over 30 days, ${money(r.perUnit)} per unit. Every job carries its invoice. Ask about any line.</p></div></div>
      ${note('<b>Research (10/12):</b> maintenance is the largest controllable cost (18.5% of operating costs, up 6.0% last year). 34% of owners left a manager over lack of transparency.')}
      <div class="card-body split"><div><p class="subhead">By category</p><div data-chart="spendBars" data-b="${bsel}"></div>
          <div class="legend"><span><i style="background:var(--accent)"></i>Last 30 days</span><span><i class="tick"></i>12-month monthly average</span></div>
          <div class="ask-row">${r.cats.filter(c => c[1] > c[2] * 1.15).map(c => `<button class="btn btn-sm btn-ghost" data-ask="${attr(bsel + '|' + c[0] + ' spend · ' + money(c[1]) + ' vs ' + money(c[2]) + ' average')}">${icon('chat', 'i14')} Ask about ${c[0].toLowerCase()}</button>`).join('')}</div></div>
        <div><p class="subhead">Spend as a share of rent</p>
          <div style="display:flex;align-items:baseline;gap:8px"><span style="font-size:28px;font-weight:600">${pct(r.total / r.rentRoll, 1)}</span><span class="muted">of ${money(r.rentRoll)} monthly rent roll</span></div>${rentMeter(r.total / r.rentRoll)}
          <p class="subhead" style="margin-top:22px">Biggest jobs</p>
          <ul class="rows" style="border:1px solid var(--divider);border-radius:10px">${sp.topJobs.map(j => `<li class="row" style="padding:10px 12px"><div class="row-main"><div class="row-title" style="font-size:14px">${j.title}</div>
            <div class="row-meta"><span class="chip">${j.where}</span><span>${person(j.who).name}</span><a class="attach" href="#" onclick="return false">${icon('file')}${j.file}</a></div></div>
            <div class="row-end" style="flex-direction:column;align-items:flex-end;gap:2px"><b class="num">${money(j.amt)}</b>${askBtn(bsel, `${j.wo} · ${j.title} · ${money(j.amt)}`)}</div></li>`).join('')}</ul></div></div></section>

    <section class="card"><div class="card-head"><span class="rank">3</span><div><h2>Violations</h2><p class="sub">Open HPD and DOB violations and the work orders fixing them.</p></div><div class="card-head-right"><span class="tag-v">V1.5</span><span class="chip round">NYC Open Data · Nov 15</span></div></div>
      ${note('<b>Research (10/12):</b> HPD issued 288,075 Class C violations in FY2025. Penalties accrue daily; unpaid emergency repair charges become tax liens. Buyers and lenders can see these records.')}
      <div class="card-body"><div class="grid-3"><div class="counter C"><span class="n">${r.counts.C}</span><span class="l">Class C · immediately hazardous</span></div><div class="counter B"><span class="n">${r.counts.B}</span><span class="l">Class B · hazardous</span></div><div class="counter"><span class="n">${r.counts.A}</span><span class="l">Class A · non-hazardous</span></div></div></div>
      <div class="card-body flush"><ul class="rows" style="border-top:1px solid var(--divider)">${r.vs.slice().sort((x, y) => x.dueH - y.dueH).map(v => vRow(v, false)).join('')}</ul></div></section>

    <div class="grid-2">
      <section class="card"><div class="card-head"><span class="rank">4</span><div><h2>Repeat-repair hot spots</h2><p class="sub">3+ requests of one kind in 90 days. Decide whether to replace instead of patching again.</p></div></div>
        ${note('<b>Research (10/12):</b> repeated patching of the same system is the clearest capital signal, and capital decisions are the owner’s.')}
        <div class="card-body flush"><ul class="rows">${r.R.repeats.map(capitalRow).join('')}</ul></div></section>
      <section class="card"><div class="card-head"><span class="rank">5</span><div><h2>311 complaints vs. Lucas requests</h2><p class="sub">Complaints filed with the city, and whether the tenant also used the lobby QR code.</p></div><div class="card-head-right"><span class="tag-v">V1.5</span></div></div>
        ${note('<b>Research (9/12):</b> a 311 complaint can lead to an inspection, and an inspection to a violation. An unmatched complaint means the tenant went around the building.')}
        <div class="card-body"><div class="ratio"><span class="big">${r.R.c311.matched} of ${r.R.c311.total}</span><span class="muted">matched a Lucas request</span></div>
          <div class="dotrow">${'<i class="m"></i>'.repeat(r.R.c311.matched)}${'<i class="u"></i>'.repeat(r.R.c311.total - r.R.c311.matched)}</div>
          <ul class="rows" style="margin-top:12px">${r.R.c311.unmatched.map(u => `<li class="row" style="padding:10px 0"><div class="row-main"><div class="row-title mono" style="font-size:13px;font-weight:600">${u.type}</div><div class="row-meta"><span class="chip">${u.where}</span><span>${u.when}</span></div><div class="muted" style="font-size:13px">${u.note}</div></div>${askBtn(bsel, `311 complaint: ${u.type}, ${u.where}, ${u.when}`)}</li>`).join('') || '<div class="empty" style="padding:12px 0">Every complaint matched a request.</div>'}</ul></div></section>
    </div>
  </div>`;
}
function ownerNeedsYou(ids) {
  const appr = state.approvals.filter(a => ids.includes(a.b) && a.status === 'pending' && approvalLevel(a) === 'owner');
  const caps = ids.flatMap(id => REPORT[id].repeats.filter(x => x.quote && !x.approval && !state.decisions[x.id]).map(x => ({ ...x, b: id })));
  const replies = state.threads.filter(t => ids.includes(t.b) && t.msgs.length > t.seenByOwner);
  if (!appr.length && !caps.length && !replies.length) return '';
  return `<section class="card"><div class="card-head"><div><h2>Needs you</h2><p class="sub">Decisions that are yours to make.</p></div></div><div class="card-body flush">
    ${appr.length ? `<div class="band warn">Approvals <span class="mono">${appr.length}</span></div><ul class="rows">${appr.map(a => `<li class="row"><span class="pdot p-urgent"></span><div class="row-main"><div class="row-title">${a.title}</div><div class="row-meta">${bchip(a.b)}<span class="chip">${money(a.amount)}</span><span>${person(a.vendor)?.name ?? ''}</span></div></div><div class="row-end"><button class="btn btn-sm" data-view="approvals">Review</button></div></li>`).join('')}</ul>` : ''}
    ${caps.length ? `<div class="band neutral">Capital decisions <span class="mono">${caps.length}</span></div><ul class="rows">${caps.map(c => `<li class="row"><span class="ico brand">${icon('building')}</span><div class="row-main"><div class="row-title">${c.fix}: ${money(c.quote)} quote</div><div class="row-meta">${bchip(c.b)}<span>${c.what} · ${c.count} repairs, ${money(c.cost)} in 90 days</span></div></div><div class="row-end"><button class="btn btn-sm" data-ownerb="${c.b}" data-scrollto="hot">Decide</button></div></li>`).join('')}</ul>` : ''}
    ${replies.length ? `<div class="band ok">New replies <span class="mono">${replies.length}</span></div><ul class="rows">${replies.map(t => `<li class="row"><span class="ico ok">${icon('chat')}</span><div class="row-main"><div class="row-title">${esc(t.ref)}</div><div class="row-meta">${bchip(t.b)}<span>${MANAGER.name} replied</span></div></div><div class="row-end"><button class="btn btn-sm" data-view="questions">Read</button></div></li>`).join('')}</ul>` : ''}
  </div></section>`;
}
function capitalRow(x) {
  const d = state.decisions[x.id];
  const bid = BUILDINGS.find(b => REPORT[b.id].repeats.includes(x)).id;
  let act;
  const ap = x.approval && state.approvals.find(a => a.id === x.approval);
  if (ap) act = ap.status === 'pending' ? (state.portal === 'owner' ? `<button class="btn btn-sm btn-accent" data-view="approvals">Review in Approvals</button>` : `<span class="chip warn">Waiting on ${approvalLevel(ap) === 'owner' ? owner(bid).name : MANAGER.name}</span>`)
    : `<span class="chip ${ap.status === 'approved' ? 'ok' : ''}">${ap.status === 'approved' ? 'Approved' : 'Declined'}: ${money(ap.amount)}</span>`;
  else if (d) act = `<span class="chip ${d.choice === 'approve' ? 'ok' : 'info'}">${d.short}</span>`;
  else if (state.portal !== 'owner') act = '';
  else if (x.quote) act = `<button class="btn btn-sm btn-accent" data-capital="${x.id}" data-choice="approve">Approve ${money(x.quote)}</button><button class="btn btn-sm" data-capital="${x.id}" data-choice="quotes">Get more quotes</button><button class="btn btn-sm btn-ghost" data-capital="${x.id}" data-choice="patch">Keep patching</button>`;
  else act = `<button class="btn btn-sm" data-capital="${x.id}" data-choice="quotes">Ask for a quote</button>`;
  return `<li class="row" id="${x.id === (REPORT[bid].repeats.find(y => y.quote && !y.approval && !state.decisions[y.id]) || {}).id ? 'hot' : ''}" style="flex-wrap:wrap"><div class="row-main" style="min-width:200px"><div class="row-title">${x.what}</div><div class="row-meta"><span>${x.detail}</span><span class="chip">${money(x.cost)} spent</span>${x.quote ? `<span class="chip brand">${x.fix}: ${money(x.quote)} · ${x.quoteFrom}</span>` : `<span>${x.fix}</span>`}</div></div>
    <div class="row-end" style="flex-wrap:wrap;justify-content:flex-end">${act}${askBtn(bid, `${x.what}: ${x.detail}`)}</div></li>`;
}
function ownerActivity() {
  const ids = ownerBuildings(), bsel = state.ownerBuilding;
  const items = state.activity.filter(i => (bsel === 'all' ? ids : [bsel]).includes(i.b));
  const days = [...new Set(items.map(i => i.day))];
  return `<div class="view-head"><div><h1>Activity</h1><p>What happened in your buildings, as it happened. Nobody writes it up later.</p></div><div class="head-right">${buildingSelect('owner', bsel, true, ids, 'All my buildings')}</div></div>
  <div class="view-body">${note('<b>Research:</b> 57% of owners have switched managers over poor communication; 55% don’t live near their buildings. The feed shows the work before anyone asks.')}
    <section class="card"><div class="card-body" style="padding-top:4px"><ul class="timeline">${days.map(d => `<li><div class="tl-day">${d}</div><ul class="timeline">${items.filter(i => i.day === d).map(it => `
      <li class="tl-item"><span class="ico ${it.tone}">${icon(it.ico)}</span><div><div class="who-line"><b>${it.who}</b> <span class="chip brand" style="margin-left:4px">${B(it.b).name}</span></div><div class="what">${it.what}</div></div><span class="when">${it.when}</span></li>`).join('')}</ul></li>`).join('')}</ul></div></section></div>`;
}
function ownerReports() {
  const o = state.owners[OWNER_SEAT];
  return `<div class="view-head"><div><h1>Reports</h1><p>The overview as a monthly PDF, for your records, lenders or partners.</p></div></div>
  <div class="view-body">
    <section class="card"><div class="card-head"><div><h2>Email me the report</h2><p class="sub">Sent to ${o.contact}. ${MANAGER.name} sees the same setting.</p></div></div>
      <div class="card-body"><select class="select" data-report="${OWNER_SEAT}" aria-label="Report schedule">${[['off', 'Off'], ['monthly', 'Monthly, on the 1st'], ['weekly', 'Weekly, on Mondays']].map(([v, l]) => `<option value="${v}" ${o.report === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></section>
    <section class="card"><div class="card-head"><div><h2>Past reports</h2></div></div><div class="card-body flush"><ul class="rows">
      ${[['November 2026 (to date)', 'Nov 16'], ['October 2026', 'Nov 1'], ['September 2026', 'Oct 1'], ['August 2026', 'Sep 1']].map(([m, d], i) => `<li class="row"><span class="ico">${icon('report')}</span><div class="row-main"><div class="row-title">${m}</div><div class="row-meta"><span>${ownerBuildings().map(id => B(id).name).join(' + ')}</span><span>${i ? 'Sent ' + d : 'Live'}</span></div></div><div class="row-end"><button class="btn btn-sm" data-print>${icon('down', 'i14')} PDF</button></div></li>`).join('')}
    </ul></div></section></div>`;
}

/* ================= Charts ================= */
function speedLine(el) {
  const bid = el.dataset.b, W = el.clientWidth, H = el.clientHeight || 190, m = { t: 12, r: 46, b: 24, l: 30 };
  const vals = REPORT[bid].speed.months, yMax = 8, iw = W - m.l - m.r, ih = H - m.t - m.b;
  const x = i => m.l + (i / (vals.length - 1)) * iw, y = v => m.t + ih - (v / yMax) * ih;
  const line = vals.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
  let s = `<svg class="chart" width="${W}" height="${H}" role="img" aria-label="Median repair days by month">`;
  [0, 2, 4, 6, 8].forEach(t => { s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/><text x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`; });
  s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(6.8)}" y2="${y(6.8)}" stroke="var(--fg-2)"/><text x="${W - m.r + 4}" y="${y(6.8) + 4}" style="fill:var(--fg-2)">6.8 d</text>`;
  s += `<path d="${line}L${x(vals.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z" fill="var(--accent)" fill-opacity=".1"/><path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  MONTHS.forEach((mo, i) => { s += `<text x="${x(i)}" y="${H - 4}" text-anchor="middle">${mo}</text>`; });
  const lx = x(vals.length - 1), ly = y(vals[vals.length - 1]);
  s += `<circle cx="${lx}" cy="${ly}" r="5" fill="var(--accent)" stroke="var(--card)" stroke-width="2"/><text class="val" x="${lx + 9}" y="${ly + 4}">${vals[vals.length - 1]} d</text>`;
  const w = iw / (vals.length - 1);
  vals.forEach((v, i) => { s += `<g class="mark"><rect class="hl" x="${x(i) - w / 2}" y="${m.t}" width="${w}" height="${ih}"/><rect class="hit" x="${x(i) - w / 2}" y="${m.t}" width="${w}" height="${ih}" data-tip="${attr(`<b>${MONTHS[i]}</b><br>Median ${v} days to done`)}"/></g>`; });
  el.innerHTML = s + '</svg>';
}
function hBars(el, rows, { labelW = 130, valFmt, tipFmt, tick, band, xMax, stacked, ticks: tickList }) {
  const W = el.clientWidth, rowH = 34, barH = 14, m = { t: 6, r: 64, b: 22 };
  const lw = Math.min(labelW, W * .38), iw = W - lw - m.r, H = m.t + rows.length * rowH + m.b;
  const x = v => lw + (v / xMax) * iw;
  let s = `<svg class="chart" width="${W}" height="${H}">`;
  (tickList || niceTicks(xMax)).forEach(t => { s += `<line class="grid" x1="${x(t)}" x2="${x(t)}" y1="${m.t}" y2="${H - m.b}"/><text x="${x(t)}" y="${H - 6}" text-anchor="middle">${valFmt(t, true)}</text>`; });
  if (band) s += `<rect x="${x(band[0])}" y="${m.t}" width="${x(band[1]) - x(band[0])}" height="${H - m.b - m.t}" fill="var(--info-bg)" stroke="var(--info-line)"/>`;
  rows.forEach((r, i) => {
    const cy = m.t + i * rowH + rowH / 2, y0 = cy - barH / 2;
    s += `<g class="mark"><rect class="hl" x="0" y="${m.t + i * rowH}" width="${W}" height="${rowH}"/><text x="0" y="${cy + 4}" style="fill:var(--fg-2)">${r.label}</text>`;
    if (stacked) {
      let acc = 0;
      r.parts.forEach((p, k) => { const x0 = x(acc) + (k ? 1 : 0), x1 = x(acc + p) - (k < r.parts.length - 1 ? 1 : 0); acc += p; if (x1 - x0 > .5) s += barPath(x0, y0, x1 - x0, barH, k === r.parts.length - 1, `var(--seq-${k + 1})`); });
      s += `<text class="val" x="${x(r.total) + 6}" y="${cy + 4}">${valFmt(r.total)}</text>`;
    } else {
      s += barPath(x(0), y0, Math.max(0, x(r.value) - x(0)), barH, true, 'var(--accent)');
      if (tick) s += `<rect x="${x(r.tick) - 1}" y="${y0 - 4}" width="2" height="${barH + 8}" rx="1" fill="var(--fg)"/>`;
      s += `<text class="val" x="${Math.max(x(r.value), tick ? x(r.tick) : 0) + 7}" y="${cy + 4}">${valFmt(r.value)}</text>`;
    }
    s += `<rect class="hit" x="0" y="${m.t + i * rowH}" width="${W}" height="${rowH}" data-tip="${attr(tipFmt(r))}"/></g>`;
  });
  el.innerHTML = s + '</svg>';
}
function barPath(x, y, w, h, roundEnd, fill) {
  const r = Math.min(4, w / 2, h / 2);
  if (!roundEnd) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  return `<path d="M${x} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x}Z" fill="${fill}"/>`;
}
function niceTicks(max) {
  const step = [1, 2, 2.5, 5, 10].map(s => s * Math.pow(10, Math.floor(Math.log10(max / 4)))).find(s => max / s <= 5);
  const out = []; for (let v = 0; v <= max + 1e-9; v += step) out.push(+v.toFixed(6)); return out;
}
const niceMax = v => { const t = niceTicks(v * 1.08); return t[t.length - 1] >= v * 1.08 ? t[t.length - 1] : t[t.length - 1] + (t[1] - t[0]); };

function drawCharts() {
  $$('[data-chart]').forEach(el => {
    if (!el.offsetParent) return;
    const k = el.dataset.chart, bid = el.dataset.b;
    if (k === 'speedLine') speedLine(el);
    if (k === 'spendBars') {
      const rows = rep(bid).cats.map(([label, value, tick]) => ({ label, value, tick }));
      hBars(el, rows, { xMax: niceMax(Math.max(...rows.map(r => Math.max(r.value, r.tick)))), tick: true,
        valFmt: (v, axis) => axis ? (v >= 1000 ? '$' + +(v / 1000).toFixed(1) + 'K' : '$' + v) : money(v),
        tipFmt: r => `<b>${r.label}</b><br>Last 30 days: ${money(r.value)}<br>12-month avg: ${money(r.tick)}<br>${r.value > r.tick ? '+' : ''}${pct((r.value - r.tick) / r.tick)} vs. average` });
    }
    if (k === 'stageBars') {
      const rows = stageRows(bid), days = Math.ceil(Math.max(...rows.map(r => r.total)) / 24);
      hBars(el, rows, { stacked: true, labelW: 160, xMax: days * 24, ticks: Array.from({ length: days + 1 }, (_, i) => i * 24), valFmt: (v, axis) => axis ? (v / 24) + 'd' : fmtDur(v),
        tipFmt: r => `<b>${r.label}</b><br>${['Reported → assigned', 'Assigned → started', 'Started → done'].map((s, i) => `${s}: ${fmtDur(r.parts[i])}`).join('<br>')}<br>Total: ${fmtDur(r.total)}` });
    }
    if (k === 'costBars') {
      hBars(el, rep(bid).costs.map(([label, value, tick]) => ({ label, value, tick })), { xMax: 350, tick: true, band: [235, 250], valFmt: v => '$' + v,
        tipFmt: r => `<b>${r.label}</b><br>Avg. ${money(r.value)} per job · budget ${money(r.tick)}` });
    }
  });
}

/* ================= Ask dialog ================= */
function openAsk(bid, ref) {
  const d = $('#askDialog');
  d.dataset.b = bid; d.dataset.ref = ref;
  $('#askRef').textContent = ref;
  $('#askB').textContent = `${B(bid).name} · ${B(bid).address}`;
  $('#askText').value = '';
  d.showModal(); $('#askText').focus();
}

/* ================= Render & events ================= */
const VIEWS = {
  owner: { overview: ownerOverview, approvals: approvalsView, questions: questionsView, activity: ownerActivity, reports: ownerReports },
  pm: { portfolio: pmPortfolio, escalations: pmEscalations, approvals: approvalsView, questions: questionsView, compliance: complianceView, performance: performanceView, settings: pmSettings },
};
function render() {
  if (LOCK) { state.portal = LOCK; $('.role-switch').hidden = true; }
  $$('.role-switch button').forEach(b => b.setAttribute('aria-pressed', b.dataset.role === state.portal));
  document.body.classList.toggle('show-notes', state.notes);
  $('#toggleNotes').setAttribute('aria-pressed', state.notes);
  const vk = viewKey();
  if (!VIEWS[vk][state.view[vk]]) state.view[vk] = Object.keys(VIEWS[vk])[0];
  const html = VIEWS[vk][state.view[vk]]();
  renderSidebar();
  $('#views').innerHTML = `<div class="view active">${html}</div>`;
  drawCharts();
  state.flash = null;
  const t = $('#toast');
  if (state.toast) { t.textContent = state.toast; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3200); state.toast = null; }
}
function applyTheme() {
  const dark = state.theme ? state.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
function go(view) { state.view[viewKey()] = view; render(); $('.window').scrollIntoView({ block: 'start' }); }

function decide(id, decision) {
  const a = state.approvals.find(x => x.id === id), who = actor();
  const by = who === 'owner' ? owner(a.b).name : MANAGER.name;
  const noteText = $(`[data-note-for="${id}"]`)?.value?.trim();
  a.status = decision;
  state.history.unshift({ b: a.b, title: a.title, amount: a.amount, decision, by, when: 'Today', note: noteText });
  addActivity(a.b, decision === 'approved' ? 'ok' : 'x', decision === 'approved' ? 'ok' : '', by, `${decision === 'approved' ? 'Approved' : 'Declined'} ${a.title.charAt(0).toLowerCase() + a.title.slice(1)}, ${money(a.amount)}.${noteText ? ` “${esc(noteText)}”` : ''}`);
  toast(`${decision === 'approved' ? 'Approved' : 'Declined'}. ${who === 'owner' ? MANAGER.name : B(a.b).rm} will see it right away.`);
}

document.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  if (d.role) { state.portal = d.role; store.set('portal', d.role); render(); window.scrollTo({ top: 0 }); return; }
  if (t.id === 'toggleNotes') { state.notes = !state.notes; store.set('notes', state.notes); render(); return; }
  if (t.id === 'toggleTheme') { state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', state.theme); applyTheme(); drawCharts(); return; }
  if (d.view) { go(d.view); return; }
  if (d.speedby) { state.speedBy = d.speedby; render(); return; }
  if (d.escb) { state.pmBuilding = d.escb; go('escalations'); return; }
  if (d.openb) { state.perfBuilding = d.openb; state.pmBuilding = d.openb; go('performance'); return; }
  if (d.ownerb) { state.ownerBuilding = d.ownerb; state.view.owner = 'overview'; render(); if (d.scrollto) $('#' + d.scrollto)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if ('print' in d) { window.print(); return; }
  if (d.ask) { const [bid, ...ref] = d.ask.split('|'); openAsk(bid, ref.join('|')); return; }
  if (d.decide) { decide(d.decide, d.decision); render(); return; }
  if (d.toowner) { const a = state.approvals.find(x => x.id === d.toowner); a.toOwner = true; toast(`Sent to ${owner(a.b).name}.`); addActivity(a.b, 'ask', 'warn', MANAGER.name, `Asked ${owner(a.b).name} to approve ${a.title.toLowerCase()}, ${money(a.amount)}.`); render(); return; }
  if (d.reply) {
    const th = state.threads.find(x => x.id === d.reply), text = $(`[data-reply-text="${d.reply}"]`).value.trim();
    if (!text) return;
    const from = state.portal === 'owner' ? 'owner' : 'pm';
    th.msgs.push({ from, text, when: 'Today, just now' });
    if (from === 'owner') th.seenByOwner = th.msgs.length;
    toast(from === 'pm' ? `Reply sent to ${owner(th.b).contact}.` : `Sent to ${MANAGER.name}.`); render(); return;
  }
  if (d.capital) {
    const x = Object.values(REPORT).flatMap(R => R.repeats).find(y => y.id === d.capital);
    const bid = BUILDINGS.find(b => REPORT[b.id].repeats.includes(x)).id;
    const map = { approve: [`Approved: ${x.fix}, ${money(x.quote)}`, `Owner approved ${x.fix.toLowerCase()} (${money(x.quote)}). Schedule it.`],
      quotes: [x.quote ? 'More quotes requested' : 'Quote requested', `Owner asked for ${x.quote ? 'more quotes' : 'a quote'}: ${x.what}.`],
      patch: ['Keep patching for now', `Owner chose to keep patching ${x.what} for now.`] }[d.choice];
    state.decisions[x.id] = { b: bid, choice: d.choice, short: map[0], label: map[1], when: 'Today' };
    if (d.choice === 'approve') state.history.unshift({ b: bid, title: x.fix, amount: x.quote, decision: 'approved', by: owner(bid).name, when: 'Today' });
    addActivity(bid, 'building', 'brand', owner(bid).name, map[1]);
    toast(`${map[0]}. ${MANAGER.name} has it in their escalations.`); render(); return;
  }
  if (d.decisionDone) { state.decisions[d.decisionDone].done = true; render(); return; }
  if (d.fileCert) { const c = state.certs.find(x => x.id === d.fileCert); c.filed = true; addActivity(c.b, 'file', 'ok', MANAGER.name, `Filed with HPD: ${c.title.replace('Certify correction: ', 'certification of correction, ')}.`); render(); return; }
  if (d.unflag) { const w = state.wos.find(x => x.id === d.unflag); w.flagged = false; addActivity(w.b, 'ok', 'ok', MANAGER.name, `Resolved the flag on <span class="mono">${w.id}</span> with ${B(w.b).rm}.`); toast(`Resolved. ${B(w.b).rm} sees it in the day-to-day portal.`); render(); return; }
  if (d.createwo) {
    const [bid, title] = d.createwo.split('|'); const v = state.violations.find(x => x.b === bid && x.title === title);
    const id = 'WO-' + state.nextWo++; v.wo = id; v.woStatus = 'Unassigned';
    state.wos.unshift({ id, b: bid, unit: v.where.replace(/^Apt /, ''), title: v.title, category: 'doors', priority: { C: 'emergency', B: 'urgent', A: 'routine' }[v.cls], assignee: null, ageH: 0.01, scheduled: false, flagged: false });
    toast(`${id} created. It’s in ${B(bid).rm}’s queue in the day-to-day portal.`); render(); return;
  }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.bsel) { if (d.bsel === 'owner') state.ownerBuilding = t.value; if (d.bsel === 'pm') state.pmBuilding = t.value; if (d.bsel === 'perf') state.perfBuilding = t.value; render(); return; }
  if (d.reassign && t.value) { const w = state.wos.find(x => x.id === d.reassign); w.assignee = t.value; w.flagged = false; w.scheduled = false; addActivity(w.b, 'people', 'info', MANAGER.name, `Reassigned <span class="mono">${w.id}</span> (${w.title.toLowerCase()}) to ${person(t.value).name}.`); toast(`Reassigned to ${person(t.value).name}. ${B(w.b).rm} sees it in the day-to-day portal.`); render(); return; }
  if (d.budget) { state.budgets[d.budget] = Math.max(100, +t.value || 0); render(); return; }
  if ('rmlimit' in d) { state.rmLimit = +t.value; render(); return; }
  if (d.gate) { state.owners[d.gate].gate = t.checked; render(); return; }
  if (d.threshold) { state.owners[d.threshold].threshold = +t.value; render(); return; }
  if (d.report) { state.owners[d.report].report = t.value; toast(t.value === 'off' ? 'Report emails off.' : 'Report schedule saved.'); render(); return; }
});

$('#askForm').addEventListener('submit', e => {
  const dlg = $('#askDialog');
  if (e.submitter?.value !== 'send') return;
  const text = $('#askText').value.trim();
  if (!text) { e.preventDefault(); $('#askText').focus(); return; }
  const id = 't' + (state.threads.length + 1);
  state.threads.unshift({ id, b: dlg.dataset.b, ref: dlg.dataset.ref, when: 'Today', msgs: [{ from: 'owner', text, when: 'Today, just now' }], seenByOwner: 1 });
  addActivity(dlg.dataset.b, 'chat', 'info', owner(dlg.dataset.b).name, `Asked about ${esc(dlg.dataset.ref)}.`);
  toast(`Sent to ${MANAGER.name}. The reply will show under Questions.`);
  setTimeout(render, 0);
});

/* Tooltip */
const tip = $('#tip');
document.addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]'); if (!t) return; tip.innerHTML = t.dataset.tip; tip.classList.add('on'); });
document.addEventListener('mouseout', e => { if (e.target.closest('[data-tip]') && !e.relatedTarget?.closest?.('[data-tip]')) tip.classList.remove('on'); });
document.addEventListener('mousemove', e => {
  if (!tip.classList.contains('on')) return;
  const r = tip.getBoundingClientRect();
  let x = e.clientX + 14, y = e.clientY + 14;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
  if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
});
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawCharts, 120); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!state.theme) applyTheme(); });

applyTheme();
render();
