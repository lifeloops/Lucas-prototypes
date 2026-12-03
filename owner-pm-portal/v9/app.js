/* Lucas portal v9: v8 with what it had dropped from "Owner Portal, Updated" restored (rentals.js),
   and the resident manager app's look laid over it (theme.css).
   Built on v8: v7 plus a Rentals section (Returns, Plan, Renting; the code is in rentals.js),
   adapted from the "Owner Portal, Updated" prototype for owners of whole buildings.
   Built on v7: v6 with the Spending lab built into Spending. The PM's Spending section adds
   Budget (a ledger per building), Forecast (where November is heading) and Cost review (work orders
   to check before payment); the code for those three tabs is in spending.js.
   Units: the unit dropdown is now a full unit list with a preview of each unit, its tenant and its work orders (units.js).
   Built on v6 (v5 plus a calmer Home): a short sidebar (Home, Inbox, Buildings, Maintenance, Spending,
   Compliance, Settings) with tabs inside each section, and a calm Home page.
   Built on v4: building-first navigation on top of v3.
   Buildings open their own record (overview, spending ledger, units, compliance);
   portfolio views aggregate across buildings.
   Built on v3:
   Keeps v2's structure (a tab per feature, one shared job record, unit search,
   vendors, the 311/HPD queue, the approval tiers, building scope) and applies
   the v2 research feedback: real HPD deadlines and certification, honest copy,
   separate owner and PM views, repair speed and backlog restored, approvals as
   a workflow, activity and questions, category hot spots with systems, 311
   matched by timing, vendor reopen rate, cost per job vs. budget, accessibility. */

/* ================= persistence ================= */
const KEY = 'lucas-v9:';
const store = {
  get(k, d) { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};
const saved = store.get('data', {});
const BUDGET0 = Object.fromEntries(BUILDINGS.map(b => [b.id, Math.round(b.perUnit * b.units * b.budgetMult / 100) * 100]));
const state = {
  portal: window.LUCAS_PORTAL || store.get('portal', 'pm'),
  tab: null, scope: 'all',
  notes: store.get('notes', true), theme: store.get('theme', null),
  vendors: saved.vendors ?? VENDORS_SEED.map(v => ({ ...v })),
  approvals: saved.approvals ?? APPROVALS.map(a => ({ ...a, options: a.options.map(o => ({ ...o })) })),
  emergencies: saved.emergencies ?? EMERGENCIES.map(e => ({ ...e })),
  history: saved.history ?? HISTORY_SEED.slice(),
  violations: saved.violations ? [...saved.violations, ...VIOLATIONS.filter(v => !saved.violations.some(s => s.id === v.id)).map(v => ({ ...v }))] : VIOLATIONS.map(v => ({ ...v })),
  threads: saved.threads ?? THREADS_SEED.map(t => ({ ...t, msgs: t.msgs.slice(), seenByOwner: t.msgs.length })),
  activity: saved.activity ?? ACTIVITY_SEED.slice(),
  createdJobs: saved.createdJobs ?? [],
  budgets: saved.budgets ?? { ...BUDGET0 },
  owners: saved.owners ?? JSON.parse(JSON.stringify(OWNERS_SEED)),
  rentRolls: saved.rentRolls ?? Object.fromEntries(BUILDINGS.map(b => [b.id, b.rentRoll])),
  rmLimit: saved.rmLimit ?? RM_LIMIT_DEFAULT,
  pmLanding: saved.pmLanding ?? 'home',
  decisions: saved.decisions ?? {},
  lastSync: saved.lastSync ?? 'Nov 16, 6:00 am', synced: saved.synced ?? false,
  extraComplaints: saved.extraComplaints ?? [],
  q: '', unit: null, vendor: null, addVendor: false, editBudget: null, timeBy: 'category',
  backlog: { prio: null, age: null, late: false, who: 'all' }, toast: null,
  bOpen: true, building: null, btab: 'overview', period: 30, ledgerCat: 'all', ledgerAll: false,
};
state.jobs = [...state.createdJobs, ...JOBS];
function persist() {
  store.set('data', { vendors: state.vendors, approvals: state.approvals, emergencies: state.emergencies, history: state.history, violations: state.violations,
    threads: state.threads, activity: state.activity, createdJobs: state.createdJobs, budgets: state.budgets, owners: state.owners, rentRolls: state.rentRolls,
    rmLimit: state.rmLimit, pmLanding: state.pmLanding, decisions: state.decisions, lastSync: state.lastSync, synced: state.synced, extraComplaints: state.extraComplaints });
}
// Another tab (owner.html / pm.html) changed the shared demo data: reload it.
addEventListener('storage', e => { if (e.key === KEY + 'data') location.reload(); });

/* ================= helpers ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const moneyK = n => n >= 10000 ? '$' + (Math.round(n / 100) / 10).toLocaleString('en-US') + 'K' : money(n);
const pct = (n, d = 0) => (n * 100).toFixed(d) + '%';
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const B = id => BUILDINGS.find(b => b.id === id);
const V = id => state.vendors.find(v => v.id === id);
const isOwner = () => state.portal === 'owner';
const whoName = id => PEOPLE[id] ? (isOwner() ? 'In-house crew' : PEOPLE[id].name) : V(id)?.name ?? id;
const catName = id => CATS.find(c => c.id === id)?.name ?? id;
const fmtDate = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const fmtDT = t => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const daysAgo = t => (TODAY - t) / DAY;
const fmtDur = h => h < 24 ? (h < 10 ? +h.toFixed(1) : Math.round(h)) + 'h' : (h / 24).toFixed(1) + 'd';
const fmtAge = d => d < 1 ? Math.max(1, Math.round(d * 24)) + 'h' : Math.round(d) + 'd';
const place = u => /^\d/.test(u) ? 'Apt ' + u : u;
function median(a) { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
const allowed = () => isOwner() ? BUILDINGS.filter(b => b.owner === OWNER_SEAT).map(b => b.id) : BUILDINGS.map(b => b.id);
const scopeIds = () => state.scope === 'all' ? allowed() : [state.scope];
const inScope = x => scopeIds().includes(x.b);
const scopeLabel = () => state.scope === 'all' ? (isOwner() ? 'your buildings' : 'all buildings') : B(state.scope).short;
const note = html => isOwner() ? '' : `<div class="note">${html}</div>`;
const bchip = id => `<span class="chip brand">${B(id).short}</span>`;
const avatar = id => { const p = PEOPLE[id], v = V(id); const ini = p ? (isOwner() ? 'IH' : p.initials) : v ? v.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('') : '?'; return `<span class="avatar ${p ? '' : 'vendor'}" title="${attr(whoName(id))}">${ini}</span>`; };
const isLate = j => !j.closed && (TODAY - j.created) / HOUR > PRIORITIES.find(p => p.id === j.prio).targetH;
const jobStatus = j => j.closed ? `closed ${fmtDate(j.closed)}` : `${whoName(j.who)} · open ${fmtAge(daysAgo(j.created))}`;
const askBtn = (b, ref) => isOwner() ? `<button class="btn btn-sm btn-ghost ask" data-ask="${attr(b + '|' + ref)}" title="Ask your property manager about this">${icon('chat', 'i14')} Ask</button>` : '';
let actSeq = 0;
function addActivity(b, ico, tone, who, what) { state.activity.unshift({ b, t: TODAY + (++actSeq) * 1000 + state.activity.length, ico, tone, who, what, fresh: true }); }

const I = {
  home: '<path d="M3 11 12 3l9 8M5 9.5V21h14V9.5"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L2 10l8-8 2.3 2.3a4 4 0 0 0 2.4 2z" transform="scale(.9) translate(1 1)"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  gauge: '<path d="M12 14l4-4M3.5 17a9 9 0 1 1 17 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 6h1M14 6h1M9 10h1M14 10h1M9 14h1M14 14h1M10 22v-4h4v4"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 9M22 21a7 7 0 0 0-5-6.7"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  stopwatch: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 20 3M17 6l3 3M15 8l2 2"/>',
  dollar: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  flag: '<path d="M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v11s-1 1-4 1-5-2-8-2-4 1-4 1"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>',
  feed: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 18l-6-6 6-6"/>', pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
  sync: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5"/>',
  in: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>', ok: '<path d="m5 12 5 5 9-10"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  ask: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>', cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
};
const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k] || I.feed}</svg>`;

/* ================= core models ================= */
function approvalAmount(a) { return a.options[a.chosen ?? a.recommend ?? 0].amount; }
function approvalLevel(a) {
  const o = state.owners[B(a.b).owner], amt = approvalAmount(a);
  if (a.toOwner || (o.gate && amt >= o.threshold)) return 'owner';
  return amt <= state.rmLimit ? 'rm' : 'pm';
}
const canSign = a => (state.portal === 'pm' && approvalLevel(a) === 'pm') || (isOwner() && approvalLevel(a) === 'owner' && B(a.b).owner === OWNER_SEAT);
const coiExpired = v => v && v.coi && new Date(v.coi).getTime() < TODAY;

function vClock(v) {
  if (v.status === 'certified') return { text: 'Certified', tone: 'ok' };
  if (v.status === 'corrected' && isOwner()) { const h = (v.certifyBy - TODAY) / HOUR; return h < 0 ? { text: 'Filing overdue', tone: 'warn' } : { text: `Your PM files by ${fmtDate(v.certifyBy)}`, tone: h <= 48 ? 'warn' : 'ok' }; }
  if (v.status === 'corrected') { const h = (v.certifyBy - TODAY) / HOUR; return { text: h < 0 ? 'Certify overdue' : `Certify in ${h < 48 ? Math.round(h) + 'h' : Math.round(h / 24) + 'd'}`, tone: h <= 72 ? 'danger' : h <= 7 * 24 ? 'warn' : 'ok' }; }
  if (v.heat) return { text: 'Now', tone: 'danger' };
  if (TODAY < v.served) return { text: `Clock starts ${fmtDate(v.served)}`, tone: 'warn' };
  const h = (v.correctBy - TODAY) / HOUR;
  if (h < 0) return { text: 'Past due', tone: 'danger' };
  return { text: h < 48 ? Math.round(h) + 'h left' : Math.round(h / 24) + 'd left', tone: h <= 24 ? 'danger' : h <= 7 * 24 ? 'warn' : 'ok' };
}
function complaints() { return [...state.extraComplaints, ...C311]; }
/* Timing decides what a 311 complaint means. */
function complaintTiming(c) {
  const rel = state.jobs.filter(j => j.b === c.b && j.cat === c.cat && (j.unit === c.where || c.where === 'Entire building' || j.unit === 'Entire building'));
  const before = rel.filter(j => j.created < c.filed && j.created > c.filed - 30 * DAY && (!j.closed || j.closed > c.filed - 2 * DAY)).sort((a, b) => b.created - a.created)[0];
  const after = rel.filter(j => j.created >= c.filed).sort((a, b) => a.created - b.created)[0];
  if (before) return { kind: 'escalated', job: before, label: 'Lucas request came first', why: `Tenant had already reported it (${before.id}, ${fmtDate(before.created)}) and went to 311 while it was open.` };
  if (after) return { kind: 'around', job: after, label: 'Went to the city first', why: `No Lucas request before the complaint. ${after.id} was opened ${fmtDate(after.created)}.` };
  return { kind: 'none', job: null, label: 'No Lucas request at all', why: c.note || 'Nobody is working on this yet.' };
}
function priorityItems() {
  const items = [];
  state.violations.filter(v => inScope(v) && v.status !== 'certified').forEach(v => {
    const job = v.wo && state.jobs.find(j => j.id === v.wo), due = v.status === 'corrected' ? v.certifyBy : v.correctBy, h = (due - TODAY) / HOUR;
    let tier;
    if (v.status === 'corrected') tier = h <= 7 * 24 ? 2 : 3;
    else if (v.heat) tier = 1;
    else if (v.cure === 'c24') tier = h <= 24 || !v.wo ? 1 : 2;
    else if (v.cure === 'c21' || v.cure === 'c14') tier = !v.wo || h <= 7 * 24 ? 2 : 3;
    else if (v.cure === 'b30') tier = !v.wo ? 2 : 3;
    else tier = 4;
    items.push({ kind: 'hpd', tier, v, job, b: v.b, due });
  });
  complaints().filter(c => inScope(c) && !c.dupOf).forEach(c => {
    const t = complaintTiming(c), open = t.job && !t.job.closed;
    const tier = c.cat === 'heat' && (!t.job || open) ? 1 : !t.job ? 2 : open ? 3 : 4;
    items.push({ kind: '311', tier, c, t, job: t.job, b: c.b, due: c.filed + (c.cat === 'heat' ? 24 : 7 * 24) * HOUR });
  });
  return items.sort((a, b) => a.tier - b.tier || a.due - b.due);
}
function mtd(bid) { return state.jobs.filter(j => j.b === bid && j.closed && j.closed >= MONTH_START).reduce((s, j) => s + j.cost, 0); }
function reopenRate(id) {
  const js = state.jobs.filter(j => j.who === id && j.closed && daysAgo(j.closed) <= 365 && inScope(j));
  const re = js.filter(j => state.jobs.some(k => k !== j && k.b === j.b && k.unit === j.unit && k.cat === j.cat && k.created > j.closed && k.created - j.closed <= 30 * DAY));
  return js.length ? re.length / js.length : 0;
}
function systemStats(s) {
  const js = state.jobs.filter(j => j.b === s.b && s.units.includes(j.unit) && (j.cat === s.cat || j.cat === 'mold') && s.match.test(j.title) && daysAgo(j.created) <= 90);
  return { n: js.length, spent: js.reduce((t, j) => t + (j.closed ? j.cost : 0), 0), units: new Set(js.map(j => j.unit)).size, open: js.filter(j => !j.closed).length };
}
function approvalWhy(a) {
  const s = SYSTEMS.find(x => x.id === a.system); if (!s) return '';
  const st = systemStats(s);
  return `${st.n} repairs on ${s.label} in 90 days${st.units > 1 ? ` across ${st.units} units` : ''}, ${money(st.spent)} spent so far.`;
}
function splitFlags() {
  const ids = scopeIds(), out = [];
  ids.forEach(b => {
    const rows = RM_APPROVED.filter(r => r.b === b);
    const byV = {}; rows.forEach(r => (byV[r.vendor] = byV[r.vendor] || []).push(r));
    Object.entries(byV).forEach(([v, rs]) => { if (rs.length > 1 && Math.max(...rs.map(r => r.when)) - Math.min(...rs.map(r => r.when)) <= 14 * DAY && rs.reduce((s, r) => s + r.amount, 0) > state.rmLimit) out.push({ b, vendor: v, rows: rs, total: rs.reduce((s, r) => s + r.amount, 0) }); });
  });
  return out;
}
function filings(bid) {
  const b = B(bid), out = [];
  out.push(['Annual bedbug infestation report', 'Dec 1–31', D('2026-12-31'), 'HPD, every residential building']);
  out.push(['Window guard notice to tenants', 'Deliver Jan 1–16 · returns Feb 15 · inspect non-responders by Mar 1', D('2027-01-16'), 'HPD and Health Dept.']);
  if (b.built < 1960) out.push(['Lead paint annual notice', 'With the window guard notice (building built before 1960)', D('2027-01-16'), 'HPD']);
  if (b.boilerInspected) { const due = D(b.boilerInspected) + 14 * DAY; out.push(['Boiler inspection report (DOB)', due < TODAY ? `Inspected ${fmtDate(D(b.boilerInspected))} · report filed` : `Inspected ${fmtDate(D(b.boilerInspected))} · report due ${fmtDate(due)}`, due < TODAY ? null : due, `${b.boilers} boiler${b.boilers > 1 ? 's' : ''}`]); }
  else out.push(['Boiler inspection (DOB)', 'Not yet inspected this cycle · cycle ends Dec 31 · report due 14 days after', D('2026-12-31'), `${b.boilers} boiler`]);
  out.push(['Natural gas detectors installed', 'By Jan 1, 2027 · verify the local law with counsel', D('2027-01-01'), 'New requirement']);
  if (b.sqft > 25000) out.push(['Local Law 97 emissions report', 'May 1, 2027', D('2027-05-01'), `${(b.sqft / 1000).toFixed(0)}K sq ft · covered over 25,000`]);
  out.push(['Local Law 55 allergen inspection', 'Annual, keep records (no filing)', null, 'Record-keeping']);
  return out;
}

/* ================= building metrics ================= */
const PERIODS = [[30, 'Past month'], [90, 'Past 3 months'], [180, 'Past 6 months']];
const periodName = () => PERIODS.find(p => p[0] === state.period)[1].toLowerCase();
const targetH = j => PRIORITIES.find(p => p.id === j.prio).targetH;
const onTime = j => j.closed && (j.closed - j.created) / HOUR <= targetH(j);
function hashOf(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
/* Tenant rating after a job (sample): about 60% of tenants rate; slow jobs rate lower. */
function ratingOf(j) {
  if (!j.closed) return null; const h = hashOf(j.id); if (h % 10 < 4) return null;
  const slow = (j.closed - j.created) / HOUR > targetH(j) * 1.5;
  return Math.max(1, Math.min(5, Math.round((slow ? 3.8 : 4.75) + ((h >> 4) % 7 - 3) * 0.22)));
}
function bStats(bid, days = state.period) {
  const js = state.jobs.filter(j => j.b === bid), open = js.filter(j => !j.closed), closed = js.filter(j => j.closed && daysAgo(j.closed) <= days);
  const rated = closed.map(ratingOf).filter(r => r);
  return { open: open.length, overdue: open.filter(isLate).length, onTime: closed.length ? closed.filter(onTime).length / closed.length : 0, rating: rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 0,
    spent: closed.reduce((t, j) => t + j.cost, 0), closed: closed.length, mtd: mtd(bid) };
}
const describe = b => `${b.units} apartments · ${b.elevator ? 'Elevator building' : 'Walk-up'}, ${b.floors} floors, built ${b.built}. ${b.stabilized === 'mixed' ? 'Rent-stabilized and market-rate.' : b.stabilized ? 'Rent-stabilized.' : ''}${b.frontDesk ? '' : ' No front desk.'}`;
const periodSeg = () => `<div class="seg" role="group" aria-label="Time period">${PERIODS.map(([d, l]) => `<button data-period="${d}" aria-pressed="${state.period === d}">${l}</button>`).join('')}</div>`;

/* ================= navigation ================= */
/* Sections hold tabs. state.tab is always a tab id; sections group them. */
const SECTIONS_PM = [
  { id: 'inbox', label: 'Inbox', icon: 'inbox', tabs: [['approvals', 'Approvals'], ['questions', 'Questions'], ['certs', 'Certifications']] },
  { id: 'maintenance', label: 'Maintenance', icon: 'wrench', tabs: [['speed', 'Speed & backlog'], ['time', 'Stages'], ['hotspots', 'Repeat repairs']] },
  { id: 'spending', label: 'Spending', icon: 'dollar', tabs: [['money', 'Overview'], ['budget', 'Budget'], ['forecast', 'Forecast'], ['review', 'Cost review'], ['vendors', 'Vendors']] },
  /* Rentals: what the buildings return, getting empty apartments ready, and renting them (rentals.js). */
  { id: 'rentals', label: 'Rentals', icon: 'key', tabs: [['returns', 'Returns'], ['plan', 'Plan'], ['renting', 'Renting'], ['repairs', 'Repairs']] },
  { id: 'compliance', label: 'Compliance', icon: 'shield', tabs: [['priority', 'Priority queue'], ['violations', 'Violations'], ['c311', '311 matching']] },
  /* Activity is a read-only record of what happened, so it sits on its own, outside Inbox (Inbox is only things to act on). */
  { id: 'activity', label: 'Activity', icon: 'feed', tabs: [['activity', 'Activity']] },
];
/* Owners don't file certifications, so for them it is a view-only tab under Compliance, not an Inbox item.
   Budget, Forecast and Cost review are the PM's working tools, so owners keep Spending as Overview and Vendors. */
const PM_ONLY_SPEND = ['budget', 'forecast', 'review'];
const SECTIONS_OWNER = SECTIONS_PM.map(s => s.id === 'inbox' ? { ...s, tabs: s.tabs.filter(t => t[0] !== 'certs') }
  : s.id === 'spending' ? { ...s, tabs: s.tabs.filter(t => !PM_ONLY_SPEND.includes(t[0])) }
  : s.id === 'compliance' ? { ...s, tabs: [['priority', 'Priority queue'], ['violations', 'Violations'], ['certs', 'Certifications'], ['c311', '311 matching']] } : s);
const sections = () => isOwner() ? SECTIONS_OWNER : SECTIONS_PM;
const OWNER_DEFAULT_TABS = ['buildings', 'approvals', 'questions', 'certs', 'activity', 'speed', 'hotspots', 'money', 'vendors', 'returns', 'plan', 'renting', 'repairs', 'priority', 'violations', 'c311'];
const sectionOf = tab => sections().find(s => s.tabs.some(t => t[0] === tab));
const tabLabel = tab => sectionOf(tab)?.tabs.find(t => t[0] === tab)[1];
function canSee(tab) {
  if (tab === 'settings') return !isOwner();
  if (!isOwner()) return true;
  return (state.owners[OWNER_SEAT].tabs || OWNER_DEFAULT_TABS).includes(tab);
}
/* Inbox count: things that need this person, nothing else gets a badge. */
function inboxItems() {
  const appr = state.approvals.filter(a => inScope(a) && a.status === 'pending' && canSign(a));
  const em = isOwner() ? state.emergencies.filter(e => inScope(e) && !e.ack && B(e.b).owner === OWNER_SEAT) : [];
  const qs = isOwner() ? state.threads.filter(t => inScope(t) && t.msgs.length > t.seenByOwner) : state.threads.filter(t => inScope(t) && t.msgs[t.msgs.length - 1].from === 'owner');
  const certs = isOwner() ? [] : state.violations.filter(v => inScope(v) && v.status === 'corrected' && v.certifyBy - TODAY <= 7 * DAY);
  return { appr, em, qs, certs, n: appr.length + em.length + qs.length + certs.length };
}
function renderNav() {
  const keep = state.scope; state.scope = 'all'; const inbox = inboxItems(); state.scope = keep;
  const navBtn = (attrs, ic, label, cur, extra = '') => `<button class="nav-item" ${attrs} ${cur ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span>${extra}</button>`;
  const sec = sections().filter(x => x.tabs.some(t => canSee(t[0])));
  const first = x => x.tabs.find(t => canSee(t[0]))[0];
  const showScope = !['building', 'buildings'].includes(state.tab) && allowed().length > 1;
  $('#sidebar').innerHTML = (showScope ? `<label class="side-scope"><span>Showing</span><select class="select select-sm" id="scope" aria-label="Buildings shown">${`<option value="all">${isOwner() ? 'All my buildings' : 'All buildings'}</option>` + allowed().map(id => `<option value="${id}" ${state.scope === id ? 'selected' : ''}>${B(id).title}</option>`).join('')}</select></label>` : '')
    + navBtn('data-home', 'home', 'Home', !state.tab)
    + (sec.find(x => x.id === 'inbox') ? navBtn(`data-tab="${first(sec.find(x => x.id === 'inbox'))}"`, 'inbox', 'Inbox', sectionOf(state.tab)?.id === 'inbox', inbox.n ? `<span class="count badge">${inbox.n}</span>` : '') : '')
    + (canSee('buildings') ? navBtn('data-tab="buildings"', 'building', 'Buildings', state.tab === 'buildings' || state.tab === 'building', `<span class="chev" data-btoggle aria-label="${state.bOpen ? 'Collapse' : 'Expand'} building list">${state.bOpen ? '▾' : '▸'}</span>`)
      + (state.bOpen ? `<div class="nav-group">${allowed().map(id => { const o = needsLook(id); return `<button class="nav-item nav-sub" data-building="${id}" ${state.tab === 'building' && state.building === id ? 'aria-current="page"' : ''}><span>${B(id).title}</span>${o ? '<i class="dot-warn" title="Could use a look"></i>' : ''}</button>`; }).join('')}</div>` : '') : '')
    + sec.filter(x => x.id !== 'inbox').map(x => navBtn(`data-tab="${first(x)}"`, x.icon, x.label, sectionOf(state.tab)?.id === x.id)).join('')
    + `<div class="side-bottom">${canSee('settings') ? navBtn('data-tab="settings"', 'sliders', 'Settings', state.tab === 'settings') : ''}
      <div class="side-foot"><b>${isOwner() ? OWNERS_SEED[OWNER_SEAT].contact : MANAGER.name}</b>${isOwner() ? state.owners[OWNER_SEAT].name + ' · owner' : MANAGER.org + ' · property manager'}<button class="linkish small" data-reset style="display:block;margin-top:8px">Reset demo data</button></div></div>`;
  /* On phones the sidebar is one scrolling row: keep the current page's pill in view. */
  const side = $('#sidebar'), cur = side.querySelector('.nav-item[aria-current="page"]');
  if (side.scrollWidth > side.clientWidth) side.scrollLeft = cur ? Math.max(0, cur.getBoundingClientRect().left - side.getBoundingClientRect().left + side.scrollLeft - 12) : 0;
  const s0 = sectionOf(state.tab);
  $('#crumb').innerHTML = `<b>${isOwner() ? 'Owner portal' : 'PM portal'}</b> · ${state.tab === 'building' ? 'Buildings · ' + B(state.building).title : state.tab === 'buildings' ? 'Buildings' : state.tab === 'settings' ? 'Settings' : s0 ? (s0.tabs.length === 1 ? s0.label : `${s0.label} · ${tabLabel(state.tab)}`) : 'Home'}`;
}
function sectionTabs(tab) {
  const s0 = sectionOf(tab); if (!s0) return '';
  const vis = s0.tabs.filter(t => canSee(t[0]));
  if (s0.tabs.length === 1) return '';
  return `<div class="section-head"><span class="section-name">${icon(s0.icon, 'i14')} ${s0.label}${state.scope !== 'all' ? ` · ${B(state.scope).title}` : ''}</span><nav class="btabs" aria-label="${s0.label}">${vis.map(([k, l]) => {
    const c = s0.id === 'inbox' ? ({ approvals: inboxItems().appr.length + inboxItems().em.length, questions: inboxItems().qs.length, certs: inboxItems().certs.length }[k] || 0)
      : k === 'review' ? reviewOpen().length : 0;
    return `<button data-tab="${k}" aria-current="${tab === k ? 'page' : 'false'}">${l}${c ? ` <span class="count">${c}</span>` : ''}</button>`; }).join('')}</nav></div>`;
}
const head = (title, sub, right = '') => `<div class="view-head"><div><h1>${title}</h1><p>${sub}</p></div>${right ? `<div class="head-right">${right}</div>` : ''}</div>`;

/* ================= Home: a calm welcome ================= */
/* One rule for "could use a look", used by Home, the sidebar dots and the building cards.
   A building is flagged when urgent work is late, when a lot is late for its size, or when it is over its monthly budget. */
function lookReasons(id) {
  const late = state.jobs.filter(j => j.b === id && isLate(j)), r = [];
  if (late.some(j => ['heat', 'emergency'].includes(j.prio))) r.push('urgent repair late');
  else if (late.length >= Math.max(4, B(id).units * .04)) r.push(`${late.length} repairs late`);
  if (mtd(id) > state.budgets[id]) r.push('over budget');
  return r;
}
const needsLook = id => lookReasons(id).length > 0;
/* Building cards, both portals: who owns it and who manages it, always on the card. */
function peopleRow(id) {
  const oid = B(id).owner, o = state.owners[oid], c = OWNERS_SEED[oid].contact, mine = isOwner() && oid === OWNER_SEAT;
  return `<span class="bcard-people"><span><small>Owner${mine ? ' · you' : ''}</small><b>${o.name}</b>${o.name !== c ? `<span>${c}</span>` : ''}</span>
    <span><small>Property manager</small><b>${MANAGER.name}</b><span>${MANAGER.org}</span></span></span>`;
}
/* PM portal: who owns this building and what they sign off on. Owner portal: who manages it. */
function ownerLine(id, short = false) {
  if (isOwner()) return short ? '' : `<p class="owner-line">${icon('people', 'i14')}<span>Managed by <b>${MANAGER.name}</b> · ${MANAGER.org}</span></p>`;
  const oid = B(id).owner, o = state.owners[oid], c = OWNERS_SEED[oid].contact;
  const who = o.name === c ? o.name : `${o.name} · ${c}`;
  const signs = o.gate ? `approves repairs of ${money(o.threshold)} or more` : 'you approve every repair';
  return short ? `<span class="owner-line">${icon('people', 'i12')}<span>${who}</span></span>` : `<p class="owner-line">${icon('people', 'i14')}<span>Owned by <b>${who}</b> · ${signs}</span></p>`;
}
/* Same rule on the Buildings cards and building pages: amber when it could use a look, plain text otherwise. */
const lookChip = (id, x) => { const w = lookReasons(id); return w.length ? `<span class="chip warn">Could use a look · ${[x.overdue ? `${x.overdue} late` : '', w.includes('over budget') ? 'over budget' : ''].filter(Boolean).join(', ')}</span>` : x.overdue ? `<span class="muted small-note">${x.overdue} late</span>` : ''; };
const HOME_LAYOUTS = [['6', 'Today first'], ['1', 'Quiet list'], ['2', 'Small tiles'], ['3', 'Look first'], ['4', 'Letter'], ['5', 'Small table']];
const landingOptions = cur => HOME_LAYOUTS.map(([v, l]) => `<option value="home${v}" ${(cur === 'home' ? 'home6' : cur) === 'home' + v ? 'selected' : ''}>Home · ${l}</option>`).join('') + `<option value="blank" ${cur === 'blank' ? 'selected' : ''}>Blank</option>`;
const QS = new URLSearchParams(location.search);
const joinNames = n => n.length <= 1 ? n.join('') : n.length === 2 ? n.join(' and ') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;

function homeData() {
  const name = isOwner() ? OWNERS_SEED[OWNER_SEAT].contact.split(' ')[0] : MANAGER.name.split(' ')[0];
  /* Greeting follows the viewer's clock. ?hour=15 fakes it for screenshots. */
  const hour = QS.has('hour') ? +QS.get('hour') : new Date().getHours();
  const greet = hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening';
  const part = hour >= 5 && hour < 12 ? 'this morning' : hour >= 12 && hour < 17 ? 'this afternoon' : 'tonight';
  const ids = scopeIds();
  const bs = ids.map(id => { const x = bStats(id, 30), b = B(id), why = lookReasons(id); return { id, b, x, used: x.mtd / state.budgets[id], why, look: why.length > 0 }; })
    .sort((a, c) => (c.look - a.look) || (c.x.overdue - a.x.overdue) || c.b.units - a.b.units);
  const look = bs.filter(r => r.look), names = look.map(r => r.b.title);
  const status = ids.length === 1 ? (look.length ? `${names[0]} could use a look ${part}: ${look[0].why.join(', ')}.` : `${B(ids[0]).title} is on track ${part}.`)
    : !look.length ? `All ${ids.length} of your buildings are on track ${part}.`
    : look.length === ids.length ? `${joinNames(names)} could each use a look ${part}.`
    : `${ids.length - look.length} of your ${ids.length} buildings are on track ${part}. ${names.length <= 4 ? joinNames(names) : names.length + ' buildings'} could use a look.`;
  const urgentLate = state.jobs.filter(j => ids.includes(j.b) && isLate(j) && ['heat', 'emergency'].includes(j.prio));
  const calm = urgentLate.length && urgentLate.every(j => j.who) ? ` ${urgentLate.length > 1 ? 'The late urgent repairs are' : 'The late urgent repair is'} assigned and being handled.` : '';
  const sd = speedData(), inbox = inboxItems(), crit = priorityItems().filter(x => x.tier === 1);
  /* Class C violations with no work order yet: the PM is the one who opens it. */
  const noWO = isOwner() ? [] : state.violations.filter(v => inScope(v) && v.status === 'open' && v.cls === 'C' && !v.wo).sort((a, c) => a.correctBy - c.correctBy);
  const closed24 = state.jobs.filter(j => inScope(j) && j.closed && daysAgo(j.closed) <= 1).length;
  const late = bs.reduce((a, r) => a + r.x.overdue, 0);
  /* Context for the three numbers: a usual day, what is late, and how the fix time compares. */
  const usual = Math.round(state.jobs.filter(j => inScope(j) && j.closed && daysAgo(j.closed) <= 30).length / 30);
  const closedCtx = !usual ? '' : d => d > usual * 1.2 ? `More than usual · about ${usual} a day` : d < usual * .8 ? `Fewer than usual · about ${usual} a day` : `About usual · ${usual} a day`;
  const ctx = {
    closed: closedCtx ? closedCtx(closed24) : '',
    open: late ? `${late} past target · ${sd.open.length - late} on schedule` : 'All on schedule',
    fix: `${sd.prior && Math.abs(sd.med - sd.prior) >= .1 ? `${sd.med < sd.prior ? 'Faster' : 'Slower'} than last 3 months (${sd.prior.toFixed(1)}) · ` : ''}tenants get less happy past 6.8 days`,
  };
  const items = [];
  if (noWO.length) items.push(['flag', `${noWO.length} Class C violation${noWO.length > 1 ? 's need' : ' needs'} a work order`, noWO.map(v => `<div class="ft-row"><span>${v.title}, ${v.where} · ${B(v.b).title}<small class="muted"> · correct by ${fmtD(v.correctBy)}</small></span><button class="linkish small ft-cta" data-createwo="hpd|${v.id}">Create</button></div>`).join(''), 'violations', 'See violations']);
  if (inbox.appr.length) items.push(['check', `${inbox.appr.length} approval${inbox.appr.length > 1 ? 's are' : ' is'} ready for you`, inbox.appr.slice(0, 3).map(a => `<div class="ft-row"><span>${a.title}</span><b>${money(approvalAmount(a))}</b></div>`).join(''), 'approvals', 'Review']);
  if (inbox.em.length) items.push(['alert', `${inbox.em.length} emergency repair to acknowledge`, inbox.em.map(e => `<div class="ft-row"><span>${e.title}</span><b>${money(e.amount)}</b></div>`).join(''), 'approvals', 'Acknowledge']);
  if (inbox.certs.length) items.push(['file', `${inbox.certs.length} certification${inbox.certs.length > 1 ? 's' : ''} due this week`, '<div class="ft-row"><span>The repairs are done. Only the filing is left.</span></div>', 'certs', 'Open filings']);
  if (inbox.qs.length) items.push(['chat', isOwner() ? `${inbox.qs.length} new repl${inbox.qs.length > 1 ? 'ies' : 'y'} from ${MANAGER.name}` : `${inbox.qs.length} question${inbox.qs.length > 1 ? 's' : ''} from owners`, inbox.qs.slice(0, 2).map(t => `<div class="ft-row"><span>${esc(t.ref)}</span></div>`).join(''), 'questions', isOwner() ? 'Read' : 'Reply']);
  /* Costs flagged in Spending · Cost review: the PM checks them before the invoices are paid. */
  const toReview = isOwner() ? [] : reviewOpen();
  if (toReview.length) items.push(['dollar', `${toReview.length} cost${toReview.length > 1 ? 's' : ''} to check before payment`, toReview.slice(0, 2).map(x => `<div class="ft-row"><span>${x.kind} · ${B(x.b).title}</span><b>${money(x.amount)}</b></div>`).join(''), 'review', 'Review costs']);
  if (crit.length) items.push(['shield', `${crit.length} urgent item${crit.length > 1 ? 's' : ''} in hand`, crit.slice(0, 3).map(x => `<div class="ft-row"><span>${x.kind === 'hpd' ? x.v.title : 'Heat complaint (311)'}, ${B(x.b).title}${x.job ? ' · being handled' : ''}</span></div>`).join(''), 'priority', 'Follow along']);
  const mins = noWO.length * 2 + inbox.appr.length * 3 + inbox.em.length * 1 + inbox.certs.length * 2 + inbox.qs.length * 2 + toReview.length * 2;
  return { name, greet, ids, bs, look, status: status + calm, sd, ctx, usual, items, mins, closed24, late, units: ids.reduce((a, id) => a + B(id).units, 0) };
}
const fmtD = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const dateLine = () => `<span class="home-date">${icon('sun', 'i14')} ${new Date(TODAY).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>`;
const greetBlock = d => `<div class="home-greet">${dateLine()}<h1>${d.greet}, ${d.name}.</h1><p>${d.status}</p></div>`;
const quietStats = d => `<p class="h3-stats"><span><b>${d.closed24}</b> repairs closed since yesterday${d.usual ? ` <small>(about ${d.usual} on a usual day)</small>` : ''}</span><span><b>${d.sd.open.length}</b> open, ${d.late} past target</span><span>Typical fix <b>${d.sd.med.toFixed(1)} days</b> <small>(tenants get less happy past 6.8)</small></span></p>`;
const statRows = d => `<div class="h3-rstats">${[[d.closed24, 'Closed since yesterday', d.ctx.closed], [d.sd.open.length, 'Open repairs', d.ctx.open], [`${d.sd.med.toFixed(1)}<small> days</small>`, 'Typical fix', d.ctx.fix]]
  .map(([v, l, c]) => `<div class="h3-stat"><b>${v}</b><div><span>${l}</span>${c ? `<small>${c}</small>` : ''}</div></div>`).join('')}</div>`;
function forYou(d, bare = false) {
  const { items, mins } = d;
  const inner = `<h2>For you today</h2><p class="muted">${items.length ? `${items.length} thing${items.length > 1 ? 's' : ''}${mins ? `, about ${Math.max(5, Math.round(mins / 5) * 5)} minutes` : ''}` : 'You’re all caught up.'}</p>
    ${items.map(([ic, t, det, tab, cta]) => `<div class="ft-item"><span class="ico brand">${icon(ic)}</span><div><b>${t}</b><div class="ft-detail">${det}</div><button class="linkish small ft-cta" data-tab="${tab}">${cta} →</button></div></div>`).join('')}
    <p class="okline" style="margin-top:12px">${icon('ok', 'i12')} ${items.length ? 'Everything else is running normally.' : 'We’ll let you know when something comes in.'}</p>`;
  return bare ? `<section class="fortoday h3-bare">${inner}</section>` : `<aside class="card fortoday"><div class="card-body">${inner}</div></aside>`;
}
/* PM: the whole portfolio. Owner: their own buildings. */
const yourLabel = () => isOwner() ? 'Your buildings' : 'Your portfolio';
const subHead = (d, label = yourLabel()) => `<div class="home-sub"><h2>${label}</h2><span class="muted">${d.ids.length} · ${d.units} apartments</span><button class="linkish small" data-tab="buildings" style="margin-left:auto">All buildings →</button></div>`;
const hdot = r => `<i class="h3-dot ${r.look ? 'look' : ''}" aria-hidden="true"></i>`;
const lateTxt = r => r.x.overdue ? `${r.x.overdue} late` : 'On track';
const whyTxt = r => { const p = []; if (r.x.overdue) p.push(`${r.x.overdue} late${r.why.includes('urgent repair late') ? ', urgent' : ''}`); if (r.why.includes('over budget')) p.push('over budget');
  const s = p.join(' · ') || 'On track'; return s.charAt(0).toUpperCase() + s.slice(1); };
const hbar = r => `<span class="h3-bar ${r.used > 1 ? 'over' : ''}" aria-hidden="true"><span style="width:${Math.min(r.used, 1) * 100}%"></span><i style="left:${PACE * 100}%"></i></span>`;
const budgetTxt = r => `<span class="${r.used > 1 ? 'h3-over' : 'muted'}">${pct(r.used)} of budget</span>`;

const LAYOUTS = {
  /* 1 · Quiet list: one card, one row per building */
  1: d => `<div class="home h3">${greetBlock(d)}${quietStats(d)}
    <div class="home-split"><section>${subHead(d)}
      <div class="card h3-list">${d.bs.map(r => `<button class="h3-row" data-building="${r.id}">${hdot(r)}<span class="h3-name">${r.b.title}<small>${r.b.units} apts</small></span>
        <span class="h3-num"><b>${r.x.open}</b> open</span><span class="h3-num ${r.x.overdue ? '' : 'muted'}">${lateTxt(r)}</span><span class="h3-budget">${hbar(r)}${budgetTxt(r)}</span></button>`).join('')}</div>
    </section>${forYou(d)}</div></div>`,
  /* 2 · Small tiles: four across, one headline each */
  2: d => `<div class="home h3">${greetBlock(d)}${quietStats(d)}
    <div class="home-split"><section>${subHead(d)}
      <div class="h3-tiles">${d.bs.map(r => `<button class="h3-tile ${r.look ? 'look' : ''}" data-building="${r.id}"><span class="h3-tname">${r.b.title}</span>
        <span class="h3-thead">${r.x.overdue ? `<b>${r.x.overdue}</b> late` : r.look ? 'Over budget' : `${icon('ok', 'i12')} On track`}</span>
        <span class="h3-tfoot">${r.x.open} open · ${pct(r.used)} budget</span></button>`).join('')}</div>
    </section>${forYou(d)}</div></div>`,
  /* 3 · Look first: only flagged buildings get a card, the rest fold into one line */
  3: d => { const ok = d.bs.filter(r => !r.look);
    return `<div class="home h3">${greetBlock(d)}${quietStats(d)}
    <div class="home-split"><section>
      ${d.look.length ? `<div class="home-sub"><h2>Could use a look</h2><button class="linkish small" data-tab="buildings" style="margin-left:auto">All buildings →</button></div>
      <div class="h3-look">${d.look.map(r => `<button class="h3-lcard" data-building="${r.id}"><span class="h3-name">${r.b.title}<small>${r.b.units} apts</small></span>
        <span class="h3-why">${whyTxt(r)} · ${r.x.open} open</span>${hbar(r)}<span class="h3-lfoot">${budgetTxt(r)}<span class="muted">${r.x.closed ? pct(r.x.onTime) : '—'} on time</span></span></button>`).join('')}</div>` : ''}
      ${ok.length ? `<div class="h3-okrow">${icon('ok', 'i14')}<div><b>${ok.length} on track</b><span>${ok.map(r => `<button class="linkish" data-building="${r.id}">${r.b.title}</button>`).join('<span class="sep">·</span>')}</span></div></div>` : ''}
    </section>${forYou(d)}</div></div>`; },
  /* 4 · Letter: one column, today's list is the page, buildings are a strip at the end */
  4: d => `<div class="home h3 h3-letter">${greetBlock(d)}${quietStats(d)}
    ${forYou(d, true)}
    <section><div class="home-sub"><h2>${yourLabel()}</h2><button class="linkish small" data-tab="buildings" style="margin-left:auto">All buildings →</button></div>
      <div class="h3-pills">${d.bs.map(r => `<button class="h3-pill" data-building="${r.id}">${hdot(r)}${r.b.title}<span class="muted">${whyTxt(r)}</span></button>`).join('')}</div></section></div>`,
  /* 5 · Small table: same columns for every building, no boxes */
  5: d => `<div class="home h3">${greetBlock(d)}
    <div class="home-split"><section>${subHead(d)}
      <table class="h3-table"><thead><tr><th>Building</th><th>Open</th><th>Late</th><th>On time</th><th>November budget</th></tr></thead><tbody>
      ${d.bs.map(r => `<tr><td><button class="h3-tlink" data-building="${r.id}">${hdot(r)}<b>${r.b.title}</b></button></td><td>${r.x.open}</td><td class="${r.x.overdue ? '' : 'muted'}">${r.x.overdue || '—'}</td><td>${r.x.closed ? pct(r.x.onTime) : '—'}</td><td><span class="h3-budget">${hbar(r)}${budgetTxt(r)}</span></td></tr>`).join('')}
      </tbody></table>
      <p class="h3-foot muted">${d.closed24} repairs closed since yesterday${d.usual ? ` (about ${d.usual} on a usual day)` : ''} · typical fix ${d.sd.med.toFixed(1)} days (tenants get less happy past 6.8) · late means past the priority's target.</p>
    </section>${forYou(d)}</div></div>`,
  /* 6 · Today first: the list leads on the left, a slim building rail on the right */
  6: d => `<div class="home h3">${greetBlock(d)}
    <div class="h3-six">${forYou(d, true)}
      <aside class="h3-rail"><div class="home-sub"><h2>Buildings</h2><button class="linkish small" data-tab="buildings" style="margin-left:auto">All →</button></div>
        ${d.bs.map(r => `<button class="h3-rrow" data-building="${r.id}">${hdot(r)}<span>${r.b.title}</span><span class="${r.look ? 'h3-why' : 'muted'}">${whyTxt(r)}</span></button>`).join('')}
        ${statRows(d)}
      </aside></div></div>`,
};

function home() {
  const pref = isOwner() ? state.owners[OWNER_SEAT].landing : state.pmLanding;
  if (pref === 'blank') return `<div class="blank" role="region" aria-label="Start page. Choose a section from the menu."></div>`;
  const v = QS.get('home') || (pref || 'home6').replace('home', '') || '6';
  return (LAYOUTS[v] || LAYOUTS[6])(homeData());
}

/* ================= Repair speed & backlog (restored) ================= */
const AGE = [['Under 3 days', 0, 3], ['3–7 days', 3, 8], ['8–30 days', 8, 31], ['Over 30 days', 31, 9999]];
const AGE_M = [['Under 1d', 0, 1], ['1–3d', 1, 3], ['4–7d', 3, 7], ['8–30d', 7, 30], ['Over 30d', 30, 9999]];
function speedData() {
  const js = state.jobs.filter(inScope), closed30 = js.filter(j => j.closed && daysAgo(j.closed) <= 30);
  const med = median(closed30.map(j => (j.closed - j.created) / DAY));
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(TODAY); d.setDate(1); d.setMonth(d.getMonth() - 5 + i); return d; });
  const monthly = months.map(m => median(js.filter(j => j.closed && new Date(j.closed).getMonth() === m.getMonth() && new Date(j.closed).getFullYear() === m.getFullYear()).map(j => (j.closed - j.created) / DAY)));
  const prior = median(js.filter(j => j.closed && daysAgo(j.closed) > 30 && daysAgo(j.closed) <= 120).map(j => (j.closed - j.created) / DAY));
  const open = js.filter(j => !j.closed);
  const em = js.filter(j => ['heat', 'emergency'].includes(j.prio) && daysAgo(j.created) <= 90 && daysAgo(j.created) >= 1);
  return { med, prior, months, monthly, open, aging: AGE.map(([l, lo, hi]) => [l, open.filter(j => daysAgo(j.created) >= lo && daysAgo(j.created) < hi).length]),
    emN: em.length, em24: em.filter(j => j.closed && j.closed - j.created <= DAY).length, received: js.filter(j => daysAgo(j.created) <= 30).length, completed: closed30.length };
}
/* Each number gets a plain verdict: good, worth watching, or needs attention, and why. */
function speedVerdicts(s) {
  const perDay = s.completed / 30, late = s.open.filter(isLate), oldest = s.open.slice().sort((a, b) => a.created - b.created)[0];
  const trend = s.prior && Math.abs(s.med - s.prior) >= .1 ? `${s.med < s.prior ? 'Faster' : 'Slower'} than the 3 months before (${s.prior.toFixed(1)} days).` : 'About the same as the 3 months before.';
  const med = s.med <= 3 ? ['good', 'Fast.', `Well under 6.8 days, where tenant satisfaction starts to drop. ${trend}`]
    : s.med <= 6.8 ? ['watch', 'Fine, with little room.', `Under 6.8 days, where tenant satisfaction starts to drop. ${trend}`]
    : ['bad', 'Slow.', `Over 6.8 days, where tenant satisfaction starts to drop. ${trend}`];
  const days = perDay ? s.open.length / perDay : 0, share = s.open.length ? late.length / s.open.length : 0;
  const open = [share > .25 ? 'bad' : share > .1 ? 'watch' : 'good', share > .1 ? `${late.length} past target.` : 'Under control.',
    `About ${days < 1 ? 'a day' : Math.round(days) + ' days'} of work at the current pace${oldest ? `. Oldest: ${oldest.title.toLowerCase()}, ${place(oldest.unit)}${state.scope === 'all' && scopeIds().length > 1 ? ` at ${B(oldest.b).title}` : ''}, ${Math.round(daysAgo(oldest.created))} days.` : '.'}`];
  const miss = s.emN - s.em24, rate = s.emN ? s.em24 / s.emN : 1;
  const em = [rate >= .95 ? 'good' : rate >= .85 ? 'watch' : 'bad', rate >= .95 ? 'Almost always within a day.' : rate >= .85 ? 'Usually within a day.' : 'Too many take longer than a day.',
    `${s.em24} of ${s.emN} in the last 90 days. ${miss ? `${miss} took longer than the 24-hour target.` : 'None missed the 24-hour target.'}`];
  const gap = s.received - s.completed;
  const flow = [gap <= s.received * .05 ? 'good' : gap <= s.received * .12 ? 'watch' : 'bad', gap <= 0 ? 'Keeping up.' : gap <= s.received * .05 ? 'Keeping up.' : 'Falling behind.',
    gap > 0 ? `${gap} more came in than were finished, so the open list grew by ${gap}.` : gap < 0 ? `${-gap} more were finished than came in, so the open list shrank.` : 'As many finished as came in.'];
  return { med, open, em, flow, late };
}
const VERDICT_ICON = { good: 'ok', watch: 'alert', bad: 'alert', info: 'gauge' };
const readLine = (lead, watch) => `<div class="read-line">${icon('gauge', 'i14')}<p><b>In short:</b> ${lead}${watch ? ` ${watch}` : ''}</p></div>`;
const listNames = n => n.length <= 2 ? n.join(' and ') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
/* Spending · Overview: is the month on budget, is it a usual month, are jobs priced normally, and where did the money go. */
function spendVerdicts(d) {
  const ids = scopeIds(), m = ids.reduce((s, id) => s + mtd(id), 0), bud = ids.reduce((s, id) => s + state.budgets[id], 0), pace = bud ? m / bud / PACE : 0;
  const over = ids.filter(id => mtd(id) > state.budgets[id]).map(id => B(id).title), ahead = ids.filter(id => !over.includes(B(id).title) && mtd(id) / state.budgets[id] > PACE + .15).map(id => B(id).title);
  const month = [pace <= 1.05 ? 'good' : pace <= 1.25 ? 'watch' : 'bad', pace <= .9 ? 'Under pace.' : pace <= 1.05 ? 'On pace.' : pace <= 1.25 ? 'Running ahead.' : 'Well ahead of budget.',
    `About ${pct(PACE)} of the month has passed and ${pct(bud ? m / bud : 0)} of the budget is spent.${over.length ? ` ${listNames(over)} ${over.length > 1 ? 'are' : 'is'} already over ${over.length > 1 ? 'their budgets' : 'its budget'}.` : ''}${ahead.length ? ` ${listNames(ahead)} ${ahead.length > 1 ? 'are' : 'is'} ahead of pace.` : ''}`];
  const usualT = d.cats.reduce((s, c) => s + c.tick, 0), r = usualT ? d.total / usualT : 1, gaps = d.cats.map(c => [c, c.value - c.tick]).sort((x, y) => y[1] - x[1]);
  const usual = [r <= 1.1 ? 'good' : r <= 1.3 ? 'watch' : 'bad', r < .9 ? 'Lower than usual.' : r <= 1.1 ? 'About a usual month.' : 'Higher than usual.',
    `The usual month is ${moneyK(usualT)} (12-month average).${r > 1.1 && gaps[0][1] > 0 ? ` Most of the difference is ${gaps[0][0].label.toLowerCase()}, ${moneyK(gaps[0][1])} above its usual month.` : r < .9 ? ' Spending is down in most categories.' : ''}`];
  const js = state.jobs.filter(j => inScope(j) && j.closed && daysAgo(j.closed) <= 90), avg = js.length ? js.reduce((s, j) => s + j.cost, 0) / js.length : 0;
  const hi = d.perJob.filter(x => x.value > x.tick * 1.15).sort((x, y) => y.value / y.tick - x.value / x.tick)[0];
  const perJob = [avg <= 250 ? 'good' : avg <= 300 ? 'watch' : 'bad', avg < 235 ? 'Below typical.' : avg <= 250 ? 'Typical.' : 'Above typical.',
    `Across Property Meld’s client buildings a job typically costs $235–$250.${hi ? ` Furthest over its own budget: ${hi.label.toLowerCase()}, ${money(hi.value)} a job against ${money(hi.tick)}.` : ' Every category is within its budget per job.'}`];
  const top = d.top.reduce((s, j) => s + j.cost, 0), share = d.total ? top / d.total : 0, big = d.top[0];
  const spread = [share > .5 ? 'watch' : 'info', share > .5 ? 'A few big jobs.' : 'Spread across many jobs.',
    `The 5 biggest jobs were ${pct(share)} of the 30 days.${big ? ` Largest: “${big.title}”, ${place(big.unit)}${ids.length > 1 ? ` at ${B(big.b).title}` : ''}, ${money(big.cost)}.` : ''}`];
  return { month, usual, perJob, spread, m, bud, avg, top, over };
}
function spendRead(v) {
  const lead = `${v.month[1] === 'On pace.' || v.month[1] === 'Under pace.' ? 'Spending is on pace for November' : 'November is running ahead of budget'}${v.usual[1] === 'About a usual month.' ? ' and about usual for this time of year.' : v.usual[1] === 'Higher than usual.' ? ', and higher than a usual month.' : ', and lower than a usual month.'}`;
  return readLine(lead, v.over.length ? `The thing to watch: ${listNames(v.over)} ${v.over.length > 1 ? 'are' : 'is'} over budget with two weeks to go.` : 'Nothing is over budget.');
}
/* Spending · Vendors. */
function vendorVerdicts(rows) {
  const all = state.jobs.filter(j => inScope(j) && j.closed && daysAgo(j.closed) <= 365).reduce((s, j) => s + j.cost, 0);
  const vTot = rows.reduce((s, r) => s + r.s.total, 0), v30 = rows.reduce((s, r) => s + r.s.last30, 0), vAvg = vTot / 12, sh = all ? vTot / all : 0;
  const committed = rows.reduce((s, r) => s + r.s.committed, 0), nCommitted = state.approvals.filter(a => a.status === 'approved' && inScope(a) && a.options[a.chosen ?? 0].vendor).length;
  const coi = state.vendors.map(v => [v, (new Date(v.coi) - TODAY) / DAY]).filter(([, d]) => d <= 30), expired = coi.filter(([, d]) => d < 0);
  const reo = rows.filter(r => r.s.js.length >= 5 && r.s.reopen > .1).sort((x, y) => y.s.reopen - x.s.reopen);
  return {
    year: ['info', sh < .4 ? 'Mostly in-house.' : sh <= .6 ? 'Split between vendors and in-house.' : 'Mostly vendors.', `Vendors were ${pct(sh)} of all repair spending over 12 months; the rest was the in-house crew.`],
    month: [v30 <= vAvg * 1.15 ? 'good' : 'watch', v30 < vAvg * .85 ? 'Lower than usual.' : v30 <= vAvg * 1.15 ? 'About usual.' : 'Higher than usual.', `A usual month of vendor invoices is ${moneyK(vAvg)}.`],
    committed: ['info', committed ? 'Still to be invoiced.' : 'Nothing waiting.', committed ? `${nCommitted} approved job${nCommitted === 1 ? '' : 's'} not yet billed. Expect ${moneyK(committed)} on coming invoices.` : 'Every approved job has been invoiced.'],
    coi: [expired.length ? 'bad' : coi.length ? 'watch' : 'good', expired.length ? (isOwner() ? 'On hold until renewed.' : 'Don’t assign until renewed.') : coi.length ? 'Renew soon.' : 'All current.', coi.length ? `${listNames(coi.map(([v, d]) => `${v.name} (${d < 0 ? 'expired' : `${Math.round(d)} days left`})`))}.` : 'Every vendor’s insurance runs past the next 30 days.'],
    reo, vTot, v30, committedT: committed, coiN: coi.length, expired };
}
const verdictStat = (label, value, [tone, head, why]) => `<div class="stat verdict-stat"><div class="label">${label}</div><div class="value">${value}</div>
  <div class="verdict ${tone}">${icon(VERDICT_ICON[tone], 'i14')}<div><b>${head}</b> ${why}</div></div></div>`;
/* One sentence at the top: what to think, and the one thing to watch. */
function speedRead(s) {
  const v = speedVerdicts(s), byB = scopeIds().map(id => [id, v.late.filter(j => j.b === id).length]).sort((a, b) => b[1] - a[1]);
  const good = [v.med, v.em, v.flow].filter(x => x[0] === 'good').length;
  const lead = good === 3 ? 'Repairs are fast and the team is keeping up.' : v.flow[0] !== 'good' ? 'Repairs are getting done, but more are coming in than going out.' : v.med[0] !== 'good' ? 'The team is keeping up, but repairs are taking longer than they should.' : 'Most repairs are on track.';
  const watch = v.late.length ? ` The thing to watch: ${v.late.length} repair${v.late.length > 1 ? 's are' : ' is'} past target${byB[0][1] > 1 && scopeIds().length > 1 ? `, ${byB[0][1]} of them at ${B(byB[0][0]).title}` : ''}. ${isOwner() ? `${MANAGER.name} is following up on them.` : 'They’re listed first in the backlog below.'}` : ' Nothing is past target.';
  return `<div class="read-line">${icon('gauge', 'i14')}<p><b>In short:</b> ${lead}${watch}</p></div>`;
}
function tabSpeed() {
  const s = speedData(), up = s.med > s.prior;
  const bl = state.backlog, whoOpts = [...new Set(s.open.map(j => j.who))];
  let list = s.open.filter(j => (bl.who === 'all' || j.who === bl.who) && (!bl.prio || j.prio === bl.prio) && (!bl.late || isLate(j)));
  list = list.sort((a, b) => (isLate(b) - isLate(a)) || a.created - b.created);
  const v = speedVerdicts(s);
  return head('Repair speed & backlog', `How fast requests in ${scopeLabel()} go from reported to done, and what is still open.`) + `<div class="view-body">
    ${note('<b>Restored from the brief (owner 12/12, PM 11/12):</b> owners judge managers on response time (43%) and turnaround (31%). The PM view adds backlog by priority and age. Dispatch still happens in the day-to-day portal.')}
    ${speedRead(s)}
    <div class="grid-4">
      ${verdictStat('Typical repair, request to done', `${s.med.toFixed(1)} <small>days</small>`, v.med)}
      ${verdictStat('Open requests', s.open.length, v.open)}
      ${verdictStat('Emergencies fixed within 24 hours', s.emN ? pct(s.em24 / s.emN) : '—', v.em)}
      ${verdictStat('Last 30 days', `${s.received} <small>in</small> · ${s.completed} <small>done</small>`, v.flow)}
    </div>
    <section class="card"><div class="card-head"><div><h2>Repair speed by month</h2><p class="sub">Typical days from request to done, by month. The dark line is 6.8 days: across Property Meld’s client buildings, tenant satisfaction starts to drop once repairs take longer than that.</p></div></div>
      <div class="card-body split"><div><div data-chart="speedLine" style="height:200px"></div><div class="legend"><span><i class="line" style="border-color:var(--accent)"></i>Median days</span><span><i class="ref"></i>6.8 days: satisfaction starts to drop</span></div></div>
        <div><p class="subhead">Open now, by age</p>${segbar(s.aging)}<div class="legend">${s.aging.map(([l, n], i) => `<span><i style="background:var(--seq-${i + 1})"></i>${l} · ${n}</span>`).join('')}</div></div></div></section>
    ${isOwner() ? '' : `<section class="card"><div class="card-head"><div><h2>Open repairs by priority</h2><p class="sub">One bar per priority. Amber is work past its target. Click a bar to list just those. Read-only here; the resident manager dispatches.</p></div>
        <div class="card-head-right"><select class="select select-sm" data-blwho aria-label="Assigned to"><option value="all">Anyone</option>${whoOpts.map(w => `<option value="${w}" ${bl.who === w ? 'selected' : ''}>${whoName(w)}</option>`).join('')}</select></div></div>
      <div class="card-body">${backlogBars(s.open.filter(j => bl.who === 'all' || j.who === bl.who))}</div>
      <div class="bl-filter"><div class="seg" role="group" aria-label="Which repairs"><button data-bllate="0" aria-pressed="${!bl.late}">All open</button><button data-bllate="1" aria-pressed="${!!bl.late}">Past target only</button></div>
        ${bl.prio ? `<button class="chip-btn" data-blclear>${PRIORITIES.find(p => p.id === bl.prio).name} only <span aria-hidden="true">×</span><span class="sr-only">, clear</span></button>` : ''}
        <span class="muted">${list.length} repair${list.length === 1 ? '' : 's'}${list.length ? ', past target first, then oldest' : ''}</span></div>
      <div class="card-body flush"><ul class="rows">${list.slice(0, 25).map(j => `<li class="row"><span class="pdot p-${j.prio}"></span><div class="row-main"><div class="row-title">${esc(j.title)}</div>
        <div class="row-meta">${state.scope === 'all' ? bchip(j.b) : ''}<span class="chip">${place(j.unit)}</span><span class="chip round">${PRIORITIES.find(p => p.id === j.prio).name}</span><span class="late ${isLate(j) ? '' : 'ok'}">${fmtAge(daysAgo(j.created))} open</span><span class="mono" style="font-size:12px">${j.id}</span></div></div>
        <div class="row-end">${avatar(j.who)}<span class="muted" style="font-size:13px">${whoName(j.who)}</span></div></li>`).join('') || '<div class="empty">Nothing matches.</div>'}</ul>
        ${list.length > 25 ? `<p class="foot-note" style="padding:8px 16px">Showing 25 of ${list.length}, oldest past-target first.</p>` : ''}</div></section>`}
  </div>`;
}
/* Open work by priority: one bar each. Length = how many are open; amber = past target. Replaces the priority × age grid. */
function backlogBars(open) {
  const bl = state.backlog, max = Math.max(1, ...PRIORITIES.map(p => open.filter(j => j.prio === p.id).length));
  return `<div class="blbars">${PRIORITIES.map(p => {
    const ws = open.filter(j => j.prio === p.id), late = ws.filter(isLate), oldest = ws.length ? Math.max(...ws.map(j => daysAgo(j.created))) : 0, sel = bl.prio === p.id;
    const say = !ws.length ? 'None open' : late.length ? `<b>${late.length} of ${ws.length}</b> past target` : `<b>${ws.length}</b> open, all on track`;
    return `<button class="blbar ${sel ? 'sel' : ''} ${ws.length ? '' : 'empty'}" data-blprio="${p.id}" aria-pressed="${sel}" ${ws.length ? '' : 'disabled'}>
      <span class="blbar-name"><span class="pdot p-${p.id}"></span><b>${p.name}</b><small>Fix within ${p.targetH < 24 ? `${p.targetH} hours` : `${p.targetH / 24} day${p.targetH === 24 ? '' : 's'}`}</small></span>
      <span class="blbar-track" aria-hidden="true"><span class="ok" style="width:${(ws.length - late.length) / max * 100}%"></span><span class="lt" style="width:${late.length / max * 100}%"></span></span>
      <span class="blbar-say"><span>${say}</span>${ws.length ? `<small>Oldest open ${fmtAge(oldest)}</small>` : ''}</span></button>`; }).join('')}</div>
    <div class="legend"><span><i style="background:var(--brand-200)"></i>On track</span><span><i style="background:var(--warning)"></i>Past target</span></div>`;
}

/* ================= Buildings (v4) ================= */
function tabBuildings() {
  const ids = allowed(), st = ids.map(id => [id, bStats(id)]);
  const tot = st.reduce((a, [, x]) => ({ open: a.open + x.open, overdue: a.overdue + x.overdue, closed: a.closed + x.closed, onTimeN: a.onTimeN + x.onTime * x.closed, mtd: a.mtd + x.mtd }), { open: 0, overdue: 0, closed: 0, onTimeN: 0, mtd: 0 });
  const bud = ids.reduce((a, id) => a + state.budgets[id], 0);
  return head('Buildings', 'Each building’s own record. Open one for its spending, its crew and what keeps coming back.', periodSeg()) + `<div class="view-body">
    <div class="agg-row" aria-label="${yourLabel()}, all together">
      <div><span>${yourLabel()}</span><b>${ids.length}</b><small>${ids.reduce((a, id) => a + B(id).units, 0)} apartments</small></div>
      <div><span>Open</span><b>${tot.open}</b><small>${tot.overdue} past target</small></div>
      <div><span>On time</span><b>${tot.closed ? pct(tot.onTimeN / tot.closed) : '—'}</b><small>${tot.closed} jobs, ${periodName()}</small></div>
      <div><span>November spend</span><b>${moneyK(tot.mtd)}</b><small>of ${moneyK(bud)} budgeted</small></div>
    </div>
    <div class="bgrid">${st.map(([id, x]) => { const b = B(id), used = x.mtd / state.budgets[id], tone = used > PACE + .25 ? 'danger' : used > PACE + .1 ? 'warn' : '';
      return `<button class="bcard" data-building="${id}" aria-label="Open ${attr(b.title)}">
        <span class="bcard-top"><b>${b.title}</b>${lookChip(id, x)}</span>
        <span class="bcard-addr">${b.address}</span><span class="bcard-desc">${describe(b)}</span>${peopleRow(id)}
        <span class="bcard-stats"><span><small>Open</small><b>${x.open}</b></span><span><small>On time</small><b>${x.closed ? pct(x.onTime) : '—'}</b></span><span><small>Rating</small><b>${x.rating ? x.rating.toFixed(1) : '—'}</b></span></span>
        <span class="bcard-spend"><span class="muted">Nov 1–16 spend${tone ? ` · <span class="${tone === 'danger' ? 'flag' : 'warn-ink'}">${tone === 'danger' ? 'well ahead of pace' : 'ahead of pace'}</span>` : ''}</span><span>${money(x.mtd)} of ${money(state.budgets[id])}</span></span>
        <span class="meter ${tone}" aria-hidden="true"><span class="fill" style="width:${Math.min(used, 1) * 100}%"></span><span class="mark pace" style="left:${PACE * 100}%"></span></span>
      </button>`; }).join('')}</div>
    <p class="foot-note">On time: jobs closed within their priority target. Rating: tenants’ 1–5 rating after a job (about 6 in 10 tenants rate). Spend is computed from closed work orders.</p></div>`;
}
const BTABS = [['overview', 'Overview'], ['ledger', 'Spending ledger'], ['units', 'Units'], ['compliance', 'Compliance']];
function buildingPage() {
  const b = B(state.building), x = bStats(b.id);
  const body = { overview: bOverview, ledger: bLedger, units: () => tabUnits(true), compliance: bCompliance }[state.btab]();
  return `<div class="view-head bhead"><div><button class="linkish small" data-tab="buildings">${icon('back', 'i12')} All buildings</button>
      <h1>${b.title} <span style="vertical-align:middle;font-size:14px">${lookChip(b.id, x)}</span></h1><p>${b.address}</p><p class="muted" style="margin-top:2px">${describe(b)}</p>${ownerLine(b.id)}</div>
    <div class="head-right">${state.btab === 'units' || state.btab === 'compliance' ? '' : periodSeg()}</div></div>
    <nav class="btabs" aria-label="${attr(b.title)} sections">${BTABS.map(([k, l]) => `<button data-btab="${k}" aria-current="${state.btab === k ? 'page' : 'false'}">${l}</button>`).join('')}</nav>
    <div class="view-body">${body}</div>`;
}
function bOverview() {
  const b = B(state.building), x = bStats(b.id), s = speedData(), hs = hotspots();
  const crew = b.crew.map(id => { const js = state.jobs.filter(j => j.b === b.id && j.who === id); return { id, done: js.filter(j => j.closed && daysAgo(j.closed) <= state.period).length, open: js.filter(j => !j.closed).length }; });
  const vendors = state.vendors.map(v => { const js = state.jobs.filter(j => j.b === b.id && j.who === v.id && j.closed && daysAgo(j.closed) <= state.period); return { v, n: js.length, spent: js.reduce((t, j) => t + j.cost, 0) }; }).filter(r => r.n).sort((a, c) => c.spent - a.spent);
  const staffRow = (name, role, extra = '') => `<li class="row"><span class="avatar">${isOwner() ? '·' : name.split(' ').map(w => w[0]).join('').slice(0, 2)}</span><div class="row-main"><div class="row-title">${isOwner() ? role : name}</div><div class="row-meta"><span>${isOwner() ? 'On-site staff' : role}</span></div></div>${extra}</li>`;
  return `<div class="grid-4">
      <div class="stat ${x.overdue ? 'alert' : ''}"><div class="label">Open now</div><div class="value">${x.open}</div><div class="delta">${x.overdue} past target</div></div>
      <div class="stat"><div class="label">On time</div><div class="value">${x.closed ? pct(x.onTime) : '—'}</div><div class="delta">${x.closed} jobs closed, ${periodName()}</div></div>
      <div class="stat"><div class="label">Tenant rating</div><div class="value">${x.rating ? x.rating.toFixed(1) : '—'} <small>/ 5</small></div><div class="delta">after each repair</div></div>
      <div class="stat"><div class="label">Spent</div><div class="value">${moneyK(x.spent)}</div><div class="delta">${periodName()} · <button class="linkish" data-btab="ledger">open the ledger</button></div></div>
    </div>
    <section class="card"><div class="card-head"><div><h2>Repair speed</h2><p class="sub">Median days from request to done, by month. The dark line is 6.8 days, where tenant satisfaction starts to drop.</p></div></div>
      <div class="card-body split"><div><div data-chart="speedLine" style="height:190px"></div></div><div><p class="subhead">Open now, by age</p>${segbar(s.aging)}<div class="legend">${s.aging.map(([l, n], i) => `<span><i style="background:var(--seq-${i + 1})"></i>${l} · ${n}</span>`).join('')}</div>
        <p class="subhead" style="margin-top:18px">Emergencies fixed within 24 hours</p><div style="font-size:24px;font-weight:600">${s.emN ? pct(s.em24 / s.emN) : '—'} <span class="muted" style="font-size:14px;font-weight:400">${s.em24} of ${s.emN}, last 90 days</span></div></div></div></section>
    <div class="split">
      <section class="card"><div class="card-head"><div><h2>People in the building</h2><p class="sub">${isOwner() ? 'On-site roles. Names stay with your property manager.' : 'Workload, so it can be balanced. Not a scoreboard.'}</p></div></div>
        <div class="card-body flush"><ul class="rows">${(b.staff || []).map(sx => sx.length === 2 ? staffRow(sx[0], sx[1]) : staffRow(PEOPLE[sx[0]].name, PEOPLE[sx[0]].role)).join('')}
          ${crew.map(c => staffRow(PEOPLE[c.id].name, PEOPLE[c.id].role, `<div class="row-end" style="gap:14px;font-size:13.5px"><span><b class="num">${c.done}</b> <span class="muted">done</span></span><span><b class="num">${c.open}</b> <span class="muted">open</span></span></div>`)).join('')}</ul>
          <p class="subhead" style="margin:14px 16px 6px">Vendors working here, ${periodName()}</p>
          <ul class="rows">${vendors.map(r => `<li class="row clickable" data-vendor="${r.v.id}" tabindex="0" role="link">${avatar(r.v.id)}<div class="row-main"><div class="row-title">${r.v.name}</div><div class="row-meta"><span>${r.v.trade}</span>${coiChip(r.v)}</div></div><div class="row-end" style="gap:14px;font-size:13.5px"><span><b class="num">${r.n}</b> <span class="muted">jobs</span></span><b class="num">${money(r.spent)}</b></div></li>`).join('') || '<div class="empty">No vendor jobs in this period.</div>'}</ul></div></section>
      <section class="card"><div class="card-head"><div><h2>What keeps coming back</h2><p class="sub">Same kind of repair 3+ times in 90 days.</p></div></div>
        <div class="card-body flush"><ul class="rows">${hs.sys.map(y => { const a = state.approvals.find(q => q.id === y.s.approval); return `<li class="row"><span class="ico brand">${icon('building')}</span><div class="row-main"><div class="row-title">${y.s.name}</div><div class="row-meta"><span>${y.n} repairs · ${money(y.spent)}</span>${a ? `<span class="chip ${a.status === 'pending' ? 'warn' : a.status === 'approved' ? 'ok' : ''}">${a.status === 'pending' ? `${money(approvalAmount(a))} quote waiting` : a.status === 'approved' ? 'Replacement approved' : 'Declined'}</span>` : ''}</div></div></li>`; }).join('')}
          ${hs.units.slice(0, 8).map(h => `<li class="row clickable" data-unit="${h.b}|${attr(h.unit)}" tabindex="0" role="link"><span class="ico">${icon('flag')}</span><div class="row-main"><div class="row-title">${place(h.unit)}</div><div class="row-meta"><span>${catName(h.cat)} · ${h.n} repairs · ${money(h.spent)}</span>${h.viol ? `<span class="chip danger">HPD Class ${h.viol.cls}</span>` : ''}</div></div><span class="muted">Open →</span></li>`).join('') || (hs.sys.length ? '' : '<div class="empty">Nothing repeating.</div>')}</ul></div></section>
    </div>`;
}
function bLedgerData() {
  const b = B(state.building), all = state.jobs.filter(j => j.b === b.id && j.closed), per = all.filter(j => daysAgo(j.closed) <= state.period), months = state.period / 30;
  const cats = CATS.map(c => ({ id: c.id, label: c.name, value: per.filter(j => j.cat === c.id).reduce((t, j) => t + j.cost, 0), tick: all.filter(j => j.cat === c.id && daysAgo(j.closed) <= 365).reduce((t, j) => t + j.cost, 0) / 12 * months,
    n: per.filter(j => j.cat === c.id).length, avgN: all.filter(j => j.cat === c.id && daysAgo(j.closed) <= 365).length / 12 * months })).filter(c => c.value || c.n || c.tick);
  return { b, per, cats };
}
function bLedger() {
  const { b, per, cats } = bLedgerData(), budget = state.budgets[b.id], m = mtd(b.id), used = m / budget, tone = used > PACE + .25 ? 'danger' : used > PACE + .1 ? 'warn' : '';
  const rows = per.filter(j => state.ledgerCat === 'all' || j.cat === state.ledgerCat).sort((a, c) => c.closed - a.closed), shown = state.ledgerAll ? rows : rows.slice(0, 30);
  const editing = state.editBudget === b.id, total = rows.reduce((t, j) => t + j.cost, 0);
  return `<section class="card"><div class="card-body">
      <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><span class="subhead" style="margin:0">November so far</span><b style="font-size:24px">${money(m)}</b><span class="muted">of ${editing ? `<input class="input input-num" type="number" step="100" min="100" value="${budget}" data-budget="${b.id}" aria-label="Monthly budget">` : money(budget)} budget</span>
        ${!isOwner() && !editing ? `<button class="btn btn-sm btn-ghost icon-only" data-editbudget="${b.id}" aria-label="Edit budget">${icon('pencil', 'i14')}</button>` : ''}
        <span style="margin-left:auto">${tone === 'danger' ? '<span class="chip danger">Well ahead of pace</span>' : tone === 'warn' ? '<span class="chip warn">Ahead of pace</span>' : '<span class="chip ok">On pace</span>'}</span></div>
      <div class="meter ${tone}" style="margin-top:10px" role="img" aria-label="${money(m)} of ${money(budget)}"><div class="fill" style="width:${Math.min(used, 1) * 100}%"></div><div class="mark pace" style="left:${PACE * 100}%"></div></div>
      <p class="foot-note" style="margin-top:6px">The marker is even pace for Nov 1–16.</p></div></section>
    <div class="split">
      <section class="card"><div class="card-head"><div><h2>Spending by category, ${periodName()}</h2><p class="sub">Against each category’s 12-month average for the same length of time.</p></div></div>
        <div class="card-body"><div data-chart="bcats" role="img" aria-label="${attr(cats.map(c => `${c.label} ${money(c.value)}`).join('; '))}"></div><div class="legend"><span><i style="background:var(--accent)"></i>Spent</span><span><i class="tick"></i>12-month average</span></div></div></section>
      <section class="card"><div class="card-head"><div><h2>Job frequency by category</h2><p class="sub">Jobs closed, ${periodName()}, against the 12-month average.</p></div></div>
        <div class="card-body"><div data-chart="bfreq" role="img" aria-label="${attr(cats.map(c => `${c.label} ${c.n} jobs`).join('; '))}"></div><div class="legend"><span><i style="background:var(--seq-2)"></i>Jobs</span><span><i class="tick"></i>12-month average</span></div></div></section>
    </div>
    <section class="card"><div class="card-head"><div><h2>Ledger</h2><p class="sub">Every closed job, ${periodName()}. Vendor jobs carry their invoice; in-house jobs are parts and labor.</p></div>
        <div class="card-head-right"><select class="select select-sm" data-ledgercat aria-label="Category"><option value="all">All categories</option>${CATS.map(c => `<option value="${c.id}" ${state.ledgerCat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div></div>
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Closed</th><th>Unit</th><th>Job</th><th>Category</th><th>Who</th><th class="r">Cost</th><th>Invoice</th></tr></thead><tbody>
        ${shown.map(j => `<tr><td class="mono">${fmtDate(j.closed)}</td><td><button class="linkish" data-unit-open="${j.b}|${attr(j.unit)}">${place(j.unit)}</button></td><td>${esc(j.title)} <span class="mono muted" style="font-size:12px">${j.id}</span></td><td>${catName(j.cat)}</td><td>${whoName(j.who)}</td><td class="r">${money(j.cost)}</td>
          <td>${j.invoice ? `<a class="attach" href="#" onclick="return false">${icon('file')}${j.invoice}</a>` : '<span class="muted" style="font-size:12.5px">In-house</span>'}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">No closed jobs in this period.</td></tr>'}
        <tr class="total"><td colspan="5"><b>${rows.length} jobs</b></td><td class="r"><b>${money(total)}</b></td><td></td></tr></tbody></table>
        ${rows.length > 30 ? `<button class="btn btn-sm btn-ghost" data-ledgerall style="margin-top:10px">${state.ledgerAll ? 'Show fewer' : `Show all ${rows.length}`}</button>` : ''}</div></section>`;
}
function bCompliance() {
  const items = priorityItems(), b = B(state.building);
  return `${note('Same queue as Portfolio · 311 / HPD priority, for this building only.')}
    <section class="card"><div class="card-head"><div><h2>Open violations and 311 complaints</h2><p class="sub">Ranked by risk, each matched to the work order fixing it.</p></div></div>
      ${[1, 2, 3, 4].map(t => { const g = items.filter(x => x.tier === t); return g.length ? `<div class="band ${TIERS[t][1]}">${TIERS[t][0]} <span class="mono">${g.length}</span></div><ul class="rows">${g.map(itemRow).join('')}</ul>` : ''; }).join('') || '<div class="empty">Nothing open.</div>'}</section>
    <section class="card"><div class="card-head"><div><h2>Filings and notices</h2></div></div><div class="card-body flush"><ul class="rows">${filings(b.id).sort((a, c) => (a[2] ?? 9e15) - (c[2] ?? 9e15)).map(([t, w, due, why]) => `<li class="row"><span class="ico">${icon('cal')}</span><div class="row-main"><div class="row-title">${t}</div><div class="row-meta"><span>${w}</span><span class="muted">${why}</span></div></div>${due ? `<span class="mono" style="font-size:12.5px">${fmtDate(due)}</span>` : ''}</li>`).join('')}</ul></div></section>`;
}

/* ================= Unit search ================= */
function unitIndex() {
  const out = [];
  scopeIds().forEach(bid => { const spots = [...new Set(state.jobs.filter(j => j.b === bid && !/^\d/.test(j.unit)).map(j => j.unit))]; [...unitsOf(B(bid)), ...spots].forEach(u => out.push({ b: bid, unit: u })); });
  return out;
}
function unitStats(bid, unit) {
  const js = state.jobs.filter(j => j.b === bid && j.unit === unit).sort((a, b) => b.created - a.created);
  const open = js.filter(j => !j.closed), closed = js.filter(j => j.closed), recent = js.filter(j => daysAgo(j.created) <= 90);
  return { js, open, closed, spend: closed.reduce((s, j) => s + j.cost, 0), med: median(closed.map(j => (j.closed - j.created) / DAY)),
    repeats: CATS.map(c => [c, recent.filter(j => j.cat === c.id && !OPS_ONLY.test(j.title)).length]).filter(([, n]) => n >= 3),
    viol: state.violations.filter(v => v.b === bid && v.where === unit && v.status !== 'certified'), c311: complaints().filter(c => c.b === bid && c.where === unit && !c.dupOf) };
}
/* The unit picker (unitPicker) is in units.js: a browsable list with a preview of each unit and its tenant. */
function tabUnits(embedded) {
  if (state.unit) return unitDetail(...state.unit, embedded);
  const q = '';
  let rows = unitIndex();
  rows = rows.map(r => ({ ...r, s: unitStats(r.b, r.unit) }));
  const score = r => r.s.open.length + r.s.repeats.length * 2 + r.s.viol.length * 2;
  rows = rows.filter(r => score(r)).sort((a, b) => score(b) - score(a));
  const shown = rows.slice(0, 12);
  return (embedded ? '' : head('Unit search', `Every unit in ${scopeLabel()}: work orders, spend, repeat issues, violations and 311 complaints.`)) + `<div class="${embedded ? 'embed' : 'view-body'}">
    ${unitPicker(null)}
    <p class="subhead" style="margin:0">Or start with the units that need attention (${rows.length})</p>
    <section class="card"><div class="card-body flush"><ul class="rows">${shown.map(r => `
      <li class="row clickable" data-unit="${r.b}|${attr(r.unit)}" tabindex="0" role="link" aria-label="${attr(place(r.unit) + ', ' + B(r.b).short)}">
        <div class="unit-badge"><b>${r.unit}</b><span>${B(r.b).short}</span></div>
        <div class="row-main"><div class="row-meta">${r.s.open.length ? `<span class="chip warn">${r.s.open.length} open</span>` : '<span class="chip ok">Nothing open</span>'}
          ${r.s.repeats.map(([c, n]) => `<span class="chip danger">${c.name} ×${n} in 90 days</span>`).join('')}${r.s.viol.map(v => `<span class="chip danger">HPD Class ${v.cls}</span>`).join('')}${r.s.c311.length ? `<span class="chip info">311 ×${r.s.c311.length}</span>` : ''}</div>
          <div class="row-meta" style="margin-top:4px"><span>${r.s.js.length} work orders in 12 months</span><span>${money(r.s.spend)} spent</span></div></div>
        <span class="muted">Open →</span></li>`).join('') || '<div class="empty">No units match.</div>'}</ul>
      ${rows.length > shown.length ? `<p class="foot-note" style="padding:10px 16px">Showing 12 of ${rows.length}. The rest are under “Needs attention” in the unit list.</p>` : ''}</div></section></div>`;
}
function unitDetail(bid, unit, embedded) {
  const s = unitStats(bid, unit);
  const top = `<div class="subhead-row">${unitPicker(unit)}<button class="btn btn-sm" data-unitback>${icon('back', 'i14')} All units in ${B(bid).title}</button></div><div class="subhead-row"><h2>${place(unit)}</h2><span class="muted">${s.js.length} work orders in the last 12 months</span></div>`;
  return (embedded ? top : head(`${place(unit)} · ${B(bid).short}`, `${s.js.length} work orders in the last 12 months.`, `<button class="btn btn-sm" data-unitback>${icon('back', 'i14')} All units</button>`)) + `<div class="${embedded ? 'embed' : 'view-body'}">
    ${unitCard(bid, unit)}
    <div class="grid-4">
      <div class="stat ${s.open.length ? 'alert' : ''}"><div class="label">Open now</div><div class="value">${s.open.length}</div><div class="delta">${s.open[0] ? esc(s.open[0].title) : 'Nothing open'}</div></div>
      <div class="stat"><div class="label">Spent, 12 months</div><div class="value">${money(s.spend)}</div><div class="delta">${s.closed.length} closed jobs</div></div>
      <div class="stat"><div class="label">Median days to fix</div><div class="value">${s.med ? s.med.toFixed(1) : '—'}</div><div class="delta">tenants get less happy past 6.8</div></div>
      <div class="stat ${s.repeats.length || s.viol.length ? 'alert' : ''}"><div class="label">Flags</div><div class="value">${s.repeats.length + s.viol.length + s.c311.length}</div><div class="delta">${[...s.repeats.map(([c, n]) => `${c.name} ×${n}`), ...s.viol.map(v => `HPD ${v.cls}`), ...s.c311.map(() => '311')].join(' · ') || 'None'}</div></div>
    </div>
    <section class="card"><div class="card-head"><div><h2>Work order history</h2><p class="sub">Open jobs first. Vendor jobs carry their invoice; in-house jobs are parts and labor with no invoice.</p></div></div>
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Request</th><th>Who</th><th class="r">Days to fix</th><th class="r">Cost</th><th>Invoice</th>${isOwner() ? '<th></th>' : ''}</tr></thead><tbody>
      ${[...s.open, ...s.closed].map(j => `<tr><td class="mono">${fmtDate(j.created)}</td><td>${esc(j.title)}<div class="muted" style="font-size:12.5px">${catName(j.cat)} · <span class="mono">${j.id}</span></div></td>
        <td><div class="who">${avatar(j.who)}<span>${whoName(j.who)}</span></div></td>
        <td class="r">${j.closed ? ((j.closed - j.created) / DAY).toFixed(1) : `<span class="flag">open ${fmtAge(daysAgo(j.created))}</span>`}</td><td class="r">${j.closed ? money(j.cost) : '—'}</td>
        <td>${j.invoice && j.closed ? `<a class="attach" href="#" onclick="return false">${icon('file')}${j.invoice}</a>` : j.closed ? '<span class="muted" style="font-size:12.5px">In-house</span>' : ''}</td>${isOwner() ? `<td>${askBtn(bid, `${j.id} · ${j.title} · ${place(unit)}`)}</td>` : ''}</tr>`).join('') || '<tr><td colspan="6" class="empty">No work orders.</td></tr>'}
      </tbody></table></div></section></div>`;
}

/* ================= Where the time goes ================= */
const STAGES = ['Created → assigned', 'Assigned → started', 'Started → completed'];
function stageRows() {
  const js = state.jobs.filter(j => inScope(j) && j.closed && daysAgo(j.closed) <= 90);
  const groups = state.timeBy === 'category' ? CATS.map(c => [c.name, js.filter(j => j.cat === c.id)]) : [['In-house crew', js.filter(j => PEOPLE[j.who])], ...state.vendors.map(v => [v.name, js.filter(j => j.who === v.id)])];
  return groups.filter(([, g]) => g.length >= 3).map(([label, g]) => { const parts = [0, 1, 2].map(i => median(g.map(j => j.stages[i]))); return { label, parts, total: parts[0] + parts[1] + parts[2], n: g.length }; }).sort((a, b) => b.total - a.total);
}
function tabTime() {
  const rows = stageRows(), share = rows.reduce((s, r) => s + r.parts[1], 0) / Math.max(1, rows.reduce((s, r) => s + r.total, 0));
  return head('Where the time goes', `Created → assigned → started → completed, median hours. Last 90 days in ${scopeLabel()}.`,
    `<div class="seg" role="group" aria-label="Split by"><button data-timeby="category" aria-pressed="${state.timeBy === 'category'}">By category</button><button data-timeby="who" aria-pressed="${state.timeBy === 'who'}">Crew and vendors</button></div>`) + `<div class="view-body">
    ${note('<b>Research:</b> delays tend to come after assignment, not before (Property Meld). Splitting by stage says whether to fix intake, scheduling or the work. The in-house crew is one row, so this shows where time goes, not who to blame.')}
    <section class="card"><div class="card-head"><div><h2>Median hours per stage, slowest first</h2><p class="sub">${pct(share)} of the time sits between assigned and started.${rows[0] ? ` ${rows[0].label} is slowest at ${fmtDur(rows[0].total)}.` : ''}</p></div></div>
      <div class="card-body"><div data-chart="stages" role="img" aria-label="${attr(rows.map(r => `${r.label}: ${fmtDur(r.total)}`).join('; '))}"></div><div class="legend">${STAGES.map((s, i) => `<span><i style="background:var(--seq-${i + 1})"></i>${s}</span>`).join('')}</div></div></section></div>`;
}

/* ================= Repeat-repair hot spots (brief definition + systems) ================= */
function hotspots() {
  const js = state.jobs.filter(j => inScope(j) && daysAgo(j.created) <= 90 && !OPS_ONLY.test(j.title));
  const sys = SYSTEMS.filter(s => inScope(s)).map(s => ({ s, ...systemStats(s) })).filter(x => x.n >= 3);
  const covered = (j) => sys.some(x => x.s.b === j.b && x.s.units.includes(j.unit) && x.s.match.test(j.title));
  const m = {}; js.filter(j => !covered(j)).forEach(j => { const k = j.b + '|' + j.unit + '|' + j.cat; (m[k] = m[k] || []).push(j); });
  const units = Object.entries(m).filter(([, g]) => g.length >= 3).map(([k, g]) => {
    const [b, unit, cat] = k.split('|'), viol = state.violations.find(v => v.b === b && v.where === unit && v.cat === cat && v.status !== 'certified');
    return { b, unit, cat, n: g.length, spent: g.reduce((s, j) => s + (j.closed ? j.cost : 0), 0), open: g.filter(j => !j.closed).length, viol };
  }).sort((a, b) => b.spent - a.spent);
  return { sys, units };
}
function tabHotspots() {
  const { sys, units } = hotspots();
  const sysRow = x => {
    const a = state.approvals.find(y => y.id === x.s.approval), d = state.decisions[x.s.id];
    let act = '';
    if (a && a.status === 'pending') act = canSign(a) ? `<button class="btn btn-sm btn-accent" data-tab="approvals">Review ${money(approvalAmount(a))} quote</button>` : `<span class="chip warn">${money(approvalAmount(a))} quote waiting on ${approvalLevel(a) === 'owner' ? state.owners[B(a.b).owner].name : MANAGER.name}</span>`;
    else if (a) act = `<span class="chip ${a.status === 'approved' ? 'ok' : ''}">${a.status === 'approved' ? 'Replacement approved' : 'Replacement declined'}</span>`;
    if (isOwner() && !d && a && a.status === 'pending') act += `<button class="btn btn-sm" data-capital="${x.s.id}" data-choice="quotes">Ask for another quote</button>`;
    if (d) act += `<span class="chip info">${d.short}</span>`;
    return `<li class="row" style="flex-wrap:wrap"><span class="ico brand">${icon('building')}</span><div class="row-main" style="min-width:220px"><div class="row-title">${x.s.name} <span class="muted">· ${B(x.s.b).short}</span></div>
      <div class="row-meta"><span>${catName(x.s.cat)} · ${x.n} repairs in 90 days${x.units > 1 ? ` across ${x.units} units` : ''}</span><span class="chip">${money(x.spent)} spent</span>${x.open ? `<span class="chip warn">${x.open} open</span>` : ''}</div></div>
      <div class="row-end" style="flex-wrap:wrap;justify-content:flex-end">${act}${askBtn(x.s.b, `${x.s.name} · ${x.n} repairs in 90 days`)}</div></li>`;
  };
  return head('Repeat-repair hot spots', `The same kind of repair at the same place 3+ times in 90 days, in ${scopeLabel()}. Where replacing beats patching.`) + `<div class="view-body">
    ${note('<b>Brief definition:</b> 3+ requests of the same category in 90 days. Systems (risers, boilers, elevators) are grouped across units so the capital decision shows up as one row. Routine operations (parcels, propped doors, bulbs) are left out.')}
    <section class="card"><div class="card-head"><div><h2>Systems</h2><p class="sub">Capital items that span units. ${isOwner() ? 'These are your decisions.' : 'The owner decides above their threshold.'}</p></div></div>
      <div class="card-body flush"><ul class="rows">${sys.map(sysRow).join('') || '<div class="empty">No system has repeated in 90 days.</div>'}</ul></div></section>
    <section class="card"><div class="card-head"><div><h2>Units</h2><p class="sub">Click a row for the unit’s full history.</p></div></div>
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Where</th><th class="r">Repairs</th><th class="r">Spent</th></tr></thead><tbody>
      ${units.map(h => `<tr class="clickable" data-unit="${h.b}|${attr(h.unit)}" tabindex="0" role="link"><td><div style="font-weight:500">${place(h.unit)}${state.scope === 'all' ? ` <span class="muted">· ${B(h.b).short}</span>` : ''}</div><div class="muted" style="font-size:13px">${catName(h.cat)}${h.viol ? ` · <span class="flag">now an HPD Class ${h.viol.cls} violation</span>` : ''}${h.open ? ` · ${h.open} still open` : ''}</div></td><td class="r mono">${h.n}</td><td class="r">${money(h.spent)}</td></tr>`).join('') || '<tr><td colspan="3" class="empty">No unit has repeated in 90 days.</td></tr>'}
      </tbody></table></div></section></div>`;
}

/* ================= Spend by building (computed from jobs) ================= */
const PACE = 16 / 30;
function tabSpend() {
  const ids = scopeIds(), spent = ids.reduce((s, id) => s + mtd(id), 0), bud = ids.reduce((s, id) => s + state.budgets[id], 0);
  return head('Spend by building', 'November maintenance spend, computed from closed work orders, against each building’s monthly budget.') + `<div class="view-body">
    <div class="grid-3">
      <div class="stat"><div class="label">Spent, Nov 1–16</div><div class="value">${money(spent)}</div><div class="delta">of ${money(bud)} budgeted</div></div>
      <div class="stat"><div class="label">Even pace by today</div><div class="value">${money(bud * PACE)}</div><div class="delta">${pct(PACE)} of the month</div></div>
      <div class="stat"><div class="label">Ahead of pace</div><div class="value">${ids.filter(id => mtd(id) / state.budgets[id] > PACE + .1).length}</div><div class="delta">of ${ids.length} buildings</div></div>
    </div>
    <section class="card"><div class="card-head"><div><h2>November spend by building</h2><p class="sub">The marker shows even pace. ${isOwner() ? '' : 'Click the pencil to change a budget. '}Click a building for its category breakdown.</p></div></div>
      <div class="card-body" style="display:flex;flex-direction:column;gap:18px">${ids.map(id => {
        const b = B(id), budget = state.budgets[id], m = mtd(id), used = m / budget, tone = used > PACE + .25 ? 'danger' : used > PACE + .1 ? 'warn' : '';
        const chip = tone === 'danger' ? '<span class="chip danger">Well ahead of pace</span>' : tone === 'warn' ? '<span class="chip warn">Ahead of pace</span>' : '<span class="chip ok">On pace</span>';
        const editing = state.editBudget === id;
        return `<div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><button class="linkish" data-gomoney="${id}"><b>${b.short}</b></button>${chip}
          <span class="muted num" style="margin-left:auto;font-size:14px;display:flex;gap:6px;align-items:center">${money(m)} of ${editing ? `<input class="input input-num" type="number" step="100" min="100" value="${budget}" data-budget="${id}" aria-label="Budget for ${b.short}">` : money(budget)}
          ${!isOwner() && !editing ? `<button class="btn btn-sm btn-ghost icon-only" data-editbudget="${id}" aria-label="Edit budget for ${b.short}">${icon('pencil', 'i14')}</button>` : ''}</span></div>
          <div class="meter ${tone}" role="img" aria-label="${b.short}: ${money(m)} of ${money(budget)}, ${pct(used)}"><div class="fill" style="width:${Math.min(used, 1) * 100}%"></div><div class="mark pace" style="left:${PACE * 100}%"></div></div></div>`;
      }).join('')}</div></section></div>`;
}

/* ================= Where the money went ================= */
function moneyData() {
  const js = state.jobs.filter(j => inScope(j) && j.closed), last = js.filter(j => daysAgo(j.closed) <= 30), last90 = js.filter(j => daysAgo(j.closed) <= 90);
  const cats = CATS.map(c => ({ id: c.id, label: c.name, value: last.filter(j => j.cat === c.id).reduce((s, j) => s + j.cost, 0), tick: js.filter(j => j.cat === c.id).reduce((s, j) => s + j.cost, 0) / 12 })).sort((a, b) => b.value - a.value);
  const perJob = CATS.map(c => { const g = last90.filter(j => j.cat === c.id); return { label: c.name, value: g.length ? g.reduce((s, j) => s + j.cost, 0) / g.length : 0, tick: c.budget, n: g.length }; }).filter(r => r.n);
  const units = scopeIds().reduce((s, id) => s + B(id).units, 0);
  const rolls = scopeIds().map(id => [id, state.rentRolls[id]]), withRoll = rolls.filter(([, r]) => r);
  const rollSpend = last.filter(j => withRoll.some(([id]) => id === j.b)).reduce((s, j) => s + j.cost, 0);
  return { cats, perJob, total: cats.reduce((s, c) => s + c.value, 0), units, rolls, withRoll, rent: withRoll.reduce((s, [, r]) => s + r.amount, 0), rollSpend,
    top: last.slice().sort((a, b) => b.cost - a.cost).slice(0, 5), invoiced: last.filter(j => j.invoice).length, n: last.length };
}
function tabMoney() {
  const d = moneyData(), single = state.scope !== 'all' ? state.rentRolls[state.scope] : null, sv = spendVerdicts(d);
  return head('Where the maintenance money went', `${money(d.total)} over 30 days in ${scopeLabel()}, ${money(d.total / d.units)} per unit. ${d.invoiced} of ${d.n} jobs were vendor jobs with an invoice; the rest were in-house.`) + `<div class="view-body">
    ${note('<b>Research (10/12):</b> rents on stabilized units are frozen through Sep 2027, so cost is the lever left; maintenance is the largest controllable cost. The 12% line is a reference only, never an alert.')}
    ${spendRead(sv)}
    ${isOwner() ? '' : spendLinks()}
    <div class="grid-4">
      ${verdictStat('November so far', `${moneyK(sv.m)} <small>of ${moneyK(sv.bud)}</small>`, sv.month)}
      ${verdictStat('Last 30 days', moneyK(d.total), sv.usual)}
      ${verdictStat('Average cost per job, 90 days', money(sv.avg), sv.perJob)}
      ${verdictStat('Five biggest jobs', moneyK(sv.top), sv.spread)}
    </div>
    <section class="card"><div class="card-head"><div><h2>By category, last 30 days</h2><p class="sub">Against each category’s 12-month monthly average.</p></div></div>
      <div class="card-body split"><div><div data-chart="money" role="img" aria-label="${attr(d.cats.map(c => `${c.label} ${money(c.value)}`).join('; '))}"></div><div class="legend"><span><i style="background:var(--accent)"></i>Last 30 days</span><span><i class="tick"></i>12-month monthly average</span></div></div>
        <div><p class="subhead">Spend as a share of rent</p>
          ${d.withRoll.length ? `<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><span style="font-size:28px;font-weight:600;letter-spacing:-.02em">${pct(d.rollSpend / d.rent, 1)}</span><span class="muted">of ${money(d.rent)} monthly rent roll</span></div>${rentMeter(d.rollSpend / d.rent)}
            <p class="foot-note" style="margin-top:6px">${d.withRoll.map(([id, r]) => `${B(id).short}: entered ${r.entered} by ${r.by}`).join(' · ')}${d.withRoll.length < d.rolls.length ? ` · ${d.rolls.length - d.withRoll.length} building${d.rolls.length - d.withRoll.length > 1 ? 's have' : ' has'} no rent roll yet and ${d.rolls.length - d.withRoll.length > 1 ? 'are' : 'is'} left out.` : ''} The 12% line is an unverified rule of thumb.</p>` : '<p class="muted">No rent roll entered for these buildings yet.</p>'}
          ${state.scope !== 'all' ? `<form class="rentroll" id="rentForm"><label>Monthly rent roll for ${B(state.scope).short}<input class="input input-num" name="amount" type="number" min="0" step="any" value="${single ? single.amount : ''}" placeholder="e.g. 70000"></label><button class="btn btn-sm" type="submit">${single ? 'Update' : 'Save'}</button></form>` : ''}
          <p class="subhead" style="margin-top:22px">Five biggest jobs</p>
          <ul class="rows" style="border:1px solid var(--divider);border-radius:10px">${d.top.map(j => `<li class="row" style="padding:10px 12px"><div class="row-main"><div class="row-title" style="font-size:14px">${esc(j.title)}</div>
            <div class="row-meta"><span class="chip">${place(j.unit)}</span>${state.scope === 'all' ? `<span>${B(j.b).short}</span>` : ''}<span>${whoName(j.who)}</span></div></div>
            <div class="row-end" style="flex-direction:column;align-items:flex-end;gap:4px"><b class="num">${money(j.cost)}</b>${j.invoice ? `<a class="attach" href="#" onclick="return false">${icon('file')}${j.invoice}</a>` : '<span class="muted" style="font-size:12.5px">In-house, no invoice</span>'}${askBtn(j.b, `${j.id} · ${j.title} · ${money(j.cost)}`)}</div></li>`).join('')}</ul></div></div></section>
    <section class="card"><div class="card-head"><div><h2>Cost per job vs. budget</h2><p class="sub">Average cost per closed job by category, last 90 days. Shaded band: $235–$250, typical per job across Property Meld’s network.</p></div></div>
      <div class="card-body"><div data-chart="perjob" role="img" aria-label="${attr(d.perJob.map(r => `${r.label}: ${money(r.value)} vs budget ${money(r.tick)}`).join('; '))}"></div><div class="legend"><span><i style="background:var(--accent)"></i>Average cost per job</span><span><i class="tick"></i>Budget per job</span><span><i style="background:var(--info-bg);box-shadow:inset 0 0 0 1px var(--info-line)"></i>$235–$250 network typical</span></div></div></section></div>`;
}

/* ================= Vendors ================= */
function vendorStats(id) {
  const js = state.jobs.filter(j => j.who === id && j.closed && inScope(j));
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(TODAY); d.setDate(1); d.setMonth(d.getMonth() - 11 + i); return d; });
  const byMonth = months.map(m => js.filter(j => { const c = new Date(j.closed); return c.getFullYear() === m.getFullYear() && c.getMonth() === m.getMonth(); }).reduce((s, j) => s + j.cost, 0));
  const committed = state.approvals.filter(a => a.status === 'approved' && inScope(a) && a.options[a.chosen ?? 0].vendor === id).reduce((s, a) => s + approvalAmount(a), 0);
  return { js, total: js.reduce((s, j) => s + j.cost, 0), last30: js.filter(j => daysAgo(j.closed) <= 30).reduce((s, j) => s + j.cost, 0), months, byMonth, committed, reopen: reopenRate(id), blds: [...new Set(js.map(j => j.b))], avg: js.length ? js.reduce((s, j) => s + j.cost, 0) / js.length : 0 };
}
function coiChip(v) {
  const d = (new Date(v.coi).getTime() - TODAY) / DAY;
  return d < 0 ? '<span class="chip danger">COI expired · don’t assign</span>' : d <= 30 ? `<span class="chip warn">COI expires in ${Math.round(d)}d</span>` : `<span class="chip ok">COI to ${new Date(v.coi).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>`;
}
function tabVendors() {
  if (state.vendor) return vendorDetail(state.vendor);
  const rows = state.vendors.map(v => ({ v, s: vendorStats(v.id) })).sort((a, b) => b.s.total - a.s.total), max = Math.max(1, ...rows.map(r => r.s.total));
  const waiting = state.approvals.filter(a => inScope(a) && a.status === 'pending').length, vv = vendorVerdicts(rows);
  return head('Vendors', `Outside vendors working in ${scopeLabel()}: what each costs, how often their work comes back, and their insurance.`, isOwner() ? '' : `<button class="btn btn-accent" data-addvendor>${icon('plus', 'i14')} Add vendor</button>`) + `<div class="view-body">
    ${state.addVendor ? addVendorForm() : ''}
    ${waiting ? `<button class="callout info clickable" data-tab="approvals" style="text-align:left;cursor:pointer;border-width:1px">${icon('check')}<div><b>${waiting} vendor quote${waiting > 1 ? 's' : ''} waiting for sign-off.</b> Open Approvals →</div></button>` : ''}
    ${readLine(vv.expired.length ? `${listNames(vv.expired.map(([x]) => x.name))} ${vv.expired.length > 1 ? 'have' : 'has'} expired insurance, so ${isOwner() ? `${MANAGER.name} won’t assign ${vv.expired.length > 1 ? 'them' : 'it'}` : `don’t assign ${vv.expired.length > 1 ? 'them' : 'it'}`} new work until renewed.` : vv.coiN ? 'Vendors are working normally; one or two insurance certificates need renewing soon.' : 'Vendors are working normally and everyone’s insurance is current.',
      vv.reo.length ? `The thing to watch: ${vv.reo[0].v.name}’s work comes back ${pct(vv.reo[0].s.reopen)} of the time, against a 10% target.` : 'No vendor’s work comes back more than the 10% target.')}
    <div class="grid-4">
      ${verdictStat('Vendor spend, 12 months', moneyK(vv.vTot), vv.year)}
      ${verdictStat('Vendor invoices, last 30 days', moneyK(vv.v30), vv.month)}
      ${verdictStat('Approved, not yet invoiced', moneyK(vv.committedT), vv.committed)}
      ${verdictStat('Insurance to chase', vv.coiN, vv.coi)}
    </div>
    <section class="card"><div class="card-head"><div><h2>All vendors</h2><p class="sub">Reopen = another request for the same unit and category within 30 days of the vendor’s job. Property Meld’s network target is under 10%.</p></div></div>
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Vendor</th><th>Spend, 12 months</th><th class="r">Jobs</th><th class="r">Avg. per job</th><th class="r">Reopen rate</th><th class="r">Committed</th><th>Insurance</th></tr></thead><tbody>
      ${rows.map(({ v, s }) => `<tr class="clickable" data-vendor="${v.id}" tabindex="0" role="link"><td><div class="who">${avatar(v.id)}<div><div style="font-weight:500">${v.name}</div><div class="muted" style="font-size:12.5px">${v.trade}</div></div></div></td>
        <td><div class="inbar" style="justify-content:flex-start"><span class="track" style="width:110px"><i style="width:${s.total / max * 100}%"></i></span><span>${money(s.total)}</span></div></td>
        <td class="r">${s.js.length}</td><td class="r">${s.js.length ? money(s.avg) : '—'}</td><td class="r">${s.js.length ? (s.reopen > .1 ? `<span class="flag">${icon('flag', 'i12')} ${pct(s.reopen)}</span>` : pct(s.reopen)) : '—'}</td><td class="r">${s.committed ? money(s.committed) : '—'}</td><td>${coiChip(v)}</td></tr>`).join('')}
      </tbody></table></div></section></div>`;
}
function addVendorForm() {
  return `<section class="card add-vendor"><form id="vendorForm" class="card-body"><h2 style="margin:0 0 12px;font-family:var(--font-display);font-size:18px">Add a vendor</h2>
    <div class="form-grid">
      <label>Company name<input class="input" name="name" required placeholder="e.g. Hudson Valley Roofing"></label>
      <label>Trade<select class="select" name="trade">${[...new Set([...CATS.map(c => c.name), 'Elevators', 'Roofing', 'General contractor'])].map(t => `<option>${t}</option>`).join('')}</select></label>
      <label>Contact<input class="input" name="contact"></label><label>Phone<input class="input" name="phone"></label><label>Email<input class="input" name="email" type="email"></label>
      <label>Rate<input class="input" name="rate" placeholder="$125/hr"></label><label>Insurance (COI) expires<input class="input" name="coi" type="date" required></label>
    </div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button type="button" class="btn" data-addvendor>Cancel</button><button class="btn btn-accent" type="submit">Add vendor</button></div></form></section>`;
}
function vendorDetail(id) {
  const v = V(id), s = vendorStats(id);
  return head(v.name, `${v.trade} · ${v.contact} · ${v.phone} · ${v.email}`, `<button class="btn btn-sm" data-vendorback>${icon('back', 'i14')} All vendors</button>`) + `<div class="view-body">
    <div class="grid-4">
      <div class="stat"><div class="label">Spend, 12 months</div><div class="value">${money(s.total)}</div><div class="delta">${s.js.length} jobs</div></div>
      <div class="stat ${s.reopen > .1 ? 'alert' : ''}"><div class="label">Reopen rate</div><div class="value">${s.js.length ? pct(s.reopen) : '—'}</div><div class="delta">network target under 10%</div></div>
      <div class="stat"><div class="label">Committed</div><div class="value">${money(s.committed)}</div><div class="delta">${v.rate}</div></div>
      <div class="stat ${coiExpired(v) ? 'alert' : ''}"><div class="label">Insurance</div><div class="value" style="font-size:16px;margin-top:10px">${coiChip(v)}</div><div class="delta">${v.coi}</div></div>
    </div>
    <section class="card"><div class="card-head"><div><h2>Spend history</h2><p class="sub">Invoiced per month, last 12 months.</p></div></div><div class="card-body"><div data-chart="vendorMonths" data-v="${id}" style="height:200px" role="img" aria-label="${attr(s.months.map((m, i) => m.toLocaleDateString('en-US', { month: 'short' }) + ' ' + money(s.byMonth[i])).join('; '))}"></div></div></section>
    <section class="card"><div class="card-head"><div><h2>Invoices</h2></div></div><div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Closed</th><th>Job</th><th>Building</th><th class="r">Amount</th><th>Invoice</th></tr></thead><tbody>
      ${s.js.slice().sort((a, b) => b.closed - a.closed).slice(0, 25).map(j => `<tr><td class="mono">${fmtDate(j.closed)}</td><td>${esc(j.title)} <span class="muted">· ${place(j.unit)}</span></td><td>${B(j.b).short}</td><td class="r">${money(j.cost)}</td><td>${j.invoice ? `<a class="attach" href="#" onclick="return false">${icon('file')}${j.invoice}</a>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No invoices yet.</td></tr>'}
    </tbody></table></div></section></div>`;
}

/* ================= Approvals (workflow) ================= */
function reminderChip(a) { const h = daysAgo(a.requested) * 24; return h > 72 ? '<span class="chip warn">Second reminder sent at 72h</span>' : h > 24 ? '<span class="chip">Reminder sent at 24h</span>' : ''; }
function approvalCard(a) {
  const lvl = approvalLevel(a), o = state.owners[B(a.b).owner], sign = canSign(a), why = approvalWhy(a);
  const opt = (o2, i) => {
    const v = V(o2.vendor), name = v?.name ?? o2.vendorName, chosen = (a.chosen ?? a.recommend ?? 0) === i, expired = coiExpired(v);
    return `<label class="option ${chosen ? 'on' : ''}"><input type="radio" name="opt-${a.id}" value="${i}" data-option="${a.id}" ${chosen ? 'checked' : ''} ${sign ? '' : 'disabled'}>
      <span class="option-main"><b>${name}</b>${i === (a.recommend ?? 0) && a.options.length > 1 ? ' <span class="chip ok">Recommended</span>' : ''}<span class="muted">${o2.note || ''}</span>
      <a class="attach" href="#" onclick="return false">${icon('file')}${o2.file}</a>${expired ? '<span class="chip danger">Insurance expired · renew before work starts</span>' : ''}</span><b class="option-amt">${money(o2.amount)}</b></label>`;
  };
  const chosenV = V(a.options[a.chosen ?? a.recommend ?? 0].vendor);
  return `<article class="approval approval3">
    <div class="row-meta">${bchip(a.b)}<span class="chip ${lvl === 'owner' ? 'warn' : 'info'}">Signs: ${lvl === 'owner' ? `owner · ${o.name}` : `property manager · ${MANAGER.name}`}</span><span>Requested by ${a.by} · ${fmtDT(a.requested)}</span>${reminderChip(a)}</div>
    <h3>${a.title}</h3>${why ? `<p class="why">${why}</p>` : ''}
    ${a.pmNote ? `<p class="why pmnote"><b>${MANAGER.name}, ${MANAGER.org}:</b> ${a.pmNote}</p>` : ''}
    <div class="options">${a.options.map(opt).join('')}</div>
    ${sign ? `<textarea class="input" rows="2" data-note-for="${a.id}" placeholder="Note for ${isOwner() ? MANAGER.name : a.by} (required if you decline)"></textarea>
      <div class="acts"><button class="btn" data-decide="${a.id}" data-v="declined">Decline</button>${isOwner() ? `<button class="btn" data-decide="${a.id}" data-v="quotes">Ask for another quote</button>` : `${lvl === 'pm' ? `<button class="btn btn-ghost" data-toowner="${a.id}">Send to owner</button>` : ''}`}<button class="btn btn-accent" data-decide="${a.id}" data-v="approved" ${coiExpired(chosenV) ? 'disabled title="Chosen vendor’s insurance has expired"' : ''}>Approve ${money(approvalAmount(a))}</button></div>`
      : `<div class="acts"><span class="chip">Waiting on ${lvl === 'owner' ? o.name : MANAGER.name}</span></div>`}
  </article>`;
}
function tabApprovals() {
  const pend = state.approvals.filter(a => inScope(a) && a.status === 'pending');
  const mine = pend.filter(canSign), others = pend.filter(a => !canSign(a));
  const em = state.emergencies.filter(inScope), splits = splitFlags();
  const hist = state.history.filter(h => scopeIds().includes(h.b));
  return head('Approvals', isOwner() ? `Repairs at or above your ${money(state.owners[OWNER_SEAT].threshold)} threshold need your sign-off. Emergencies are fixed first and reported to you after.` : 'Quotes above the resident manager’s limit, emergency work done first, and what resident managers approved under their limit.') + `<div class="view-body">
    <div class="rule"><b>Who signs</b> · Up to ${money(state.rmLimit)}: the resident manager, in the day-to-day portal. Above that: the property manager. At or above an owner’s threshold, if the owner opted in: the owner. Emergencies (no heat, active leaks, safety) are done first and reported after, as the management agreement allows.</div>
    <section class="card"><div class="card-head"><div><h2>Waiting for you</h2><p class="sub">Compare the options, add a note, decide. Reminders go out at 24 and 72 hours.</p></div></div>
      <div class="card-body stack">${mine.map(approvalCard).join('') || '<div class="empty">Nothing waiting for you.</div>'}</div></section>
    ${em.length ? `<section class="card"><div class="card-head"><div><h2>Emergency work, reported after</h2><p class="sub">Done first under the emergency clause. ${isOwner() ? 'Acknowledge so your manager knows you’ve seen it.' : 'Owners acknowledge here.'}</p></div></div>
      <div class="card-body flush"><ul class="rows">${em.map(e => `<li class="row"><span class="ico warn">${icon('alert')}</span><div class="row-main"><div class="row-title">${e.title}</div><div class="row-meta">${bchip(e.b)}<span>${V(e.vendor)?.name}</span><span>${fmtDT(e.when)} · ${e.by}</span></div></div>
        <div class="row-end"><b>${money(e.amount)}</b>${e.ack ? '<span class="chip ok">Acknowledged</span>' : isOwner() && B(e.b).owner === OWNER_SEAT ? `<button class="btn btn-sm btn-accent" data-ack="${e.id}">Acknowledge</button>` : '<span class="chip warn">Owner hasn’t acknowledged</span>'}</div></li>`).join('')}</ul></div></section>` : ''}
    ${others.length ? `<section class="card"><div class="card-head"><div><h2>Waiting on someone else</h2></div></div><div class="card-body stack">${others.map(approvalCard).join('')}</div></section>` : ''}
    ${isOwner() ? '' : `<section class="card"><div class="card-head"><div><h2>Approved by resident managers</h2><p class="sub">Under the ${money(state.rmLimit)} limit, read-only. Several quotes for one job that add up past the limit are flagged.</p></div></div>
      <div class="card-body flush">${splits.map(s => `<div class="callout" style="margin:0 16px 10px">${icon('flag')}<div><b>Possible split quote: ${V(s.vendor).name}, ${money(s.total)} together.</b> ${s.rows.map(r => `${r.title} (${money(r.amount)}, ${fmtDate(r.when)})`).join(' + ')} at ${B(s.b).short}. Each was under the limit; together they weren’t.</div></div>`).join('')}
        <ul class="rows">${RM_APPROVED.filter(r => scopeIds().includes(r.b)).map(r => `<li class="row"><div class="row-main"><div class="row-title">${r.title}</div><div class="row-meta">${bchip(r.b)}<span>${V(r.vendor)?.name}</span><span>${r.by} · ${fmtDate(r.when)}</span></div></div><b>${money(r.amount)}</b></li>`).join('')}</ul></div></section>`}
    <section class="card"><div class="card-head"><div><h2>Decided</h2></div></div><div class="card-body flush"><ul class="rows">${hist.map(h => `<li class="row"><span class="ico ${h.decision === 'approved' ? 'ok' : ''}">${icon(h.decision === 'approved' ? 'ok' : h.decision === 'quotes' ? 'ask' : 'x')}</span>
      <div class="row-main"><div class="row-title">${h.title}</div><div class="row-meta">${bchip(h.b)}<span>${h.decision === 'approved' ? 'Approved' : h.decision === 'quotes' ? 'Another quote requested' : 'Declined'} by ${h.by} · ${h.when}</span>${h.note ? `<span>“${esc(h.note)}”</span>` : ''}</div></div><b>${money(h.amount)}</b></li>`).join('') || '<div class="empty">Nothing yet.</div>'}</ul></div></section>
  </div>`;
}

/* ================= 311 / HPD priority ================= */
const TIERS = { 1: ['Critical', 'danger', 'Heat (violation or 311), or a 24-hour Class C due within a day or with no work order'], 2: ['High', 'warn', 'Class C without a work order or due this week, Class B without one, 311 with no Lucas request, certifications due this week'], 3: ['Medium', 'neutral', 'Covered by an open work order, or certification due later'], 4: ['Low', 'neutral', 'Class A, and 311 complaints already fixed'] };
function itemRow(x) {
  const src = x.kind === 'hpd' ? x.v : x.c, job = x.job;
  let right, when;
  if (x.kind === 'hpd') {
    const c = vClock(x.v);
    when = `<span class="countdown ${c.tone}">${c.text}</span>`;
    right = x.v.status === 'corrected' ? (isOwner() ? '<span class="chip warn">Repair done · certification pending</span>' : `<button class="btn btn-sm btn-accent" data-certify="${x.v.id}">Mark certified</button>`)
      : x.v.wo ? `<span class="chip ok">${icon('sync', 'i12')} ${x.v.wo} · ${job ? jobStatus(job) : 'synced'}</span>`
      : isOwner() ? '<span class="chip danger">No work order yet</span>' : `<button class="btn btn-sm btn-accent" data-createwo="hpd|${x.v.id}">Create work order</button>`;
  } else {
    when = `<span class="countdown ${x.tier <= 2 ? 'warn' : 'ok'}">filed ${fmtAge(daysAgo(x.c.filed))} ago</span>`;
    right = job ? `<span class="chip ${job.closed ? 'ok' : 'warn'}">${icon('sync', 'i12')} ${job.id} · ${jobStatus(job)}</span>` : isOwner() ? '<span class="chip danger">No work order yet</span>' : `<button class="btn btn-sm btn-accent" data-createwo="311|${x.c.id}">Create work order</button>`;
  }
  const meta = x.kind === 'hpd'
    ? `<span>${CURE[x.v.cure].label}</span><span>Issued ${fmtDate(x.v.issued)} · served ${fmtDate(x.v.served)} · ${x.v.status === 'corrected' ? `${isOwner() ? 'your PM files by' : 'certify by'} ${fmtDate(x.v.certifyBy)}` : `correct by ${x.v.heat ? 'now' : fmtDate(x.v.correctBy)}`}</span>`
    : `<span class="chip ${x.t.kind === 'escalated' ? 'info' : 'danger'}">${x.t.label}</span><span>311 · ${fmtDT(x.c.filed)}</span>`;
  return `<li class="row" style="align-items:flex-start"><span class="vclass ${x.kind === 'hpd' ? x.v.cls : 'c311'}">${x.kind === 'hpd' ? x.v.cls : '311'}</span>
    <div class="row-main"><div class="row-title">${x.kind === 'hpd' ? x.v.title : x.c.type.charAt(0) + x.c.type.slice(1).toLowerCase()}</div>
      <div class="row-meta">${bchip(x.b)}<span class="chip">${place(src.where)}</span>${meta}</div>
      ${x.kind === '311' ? `<div class="muted" style="font-size:13px;margin-top:3px">${x.t.why}</div>` : ''}<div class="asof">As of ${x.kind === 'hpd' ? x.v.asOf : state.lastSync}</div></div>
    <div class="row-end" style="flex-wrap:wrap;justify-content:flex-end">${right}${when}${askBtn(x.b, x.kind === 'hpd' ? `HPD Class ${x.v.cls}: ${x.v.title}, ${place(x.v.where)}` : `311 ${x.c.type}, ${place(x.c.where)}`)}</div></li>`;
}
function tabPriority() {
  const items = priorityItems(), synced = items.filter(x => x.job || x.v?.status === 'corrected').length;
  return head('311 / HPD priority', `Open HPD violations and 311 complaints in ${scopeLabel()}, each matched to the work order fixing it and ranked by risk.`,
    `<span class="chip round">HPD Open Data · 311 last sync ${state.lastSync}</span>${isOwner() ? '' : `<button class="btn btn-sm" data-sync>${icon('sync', 'i14')} Sync now</button>`}`) + `<div class="view-body">
    ${note('<b>v3 fixes:</b> deadlines come from each record’s correct-by and certify-by dates (clocks start at service, not issue). Heat is Critical whether it arrives as a violation or a 311 complaint. Within a tier, items sort by their actual due time.')}
    <div class="grid-4">
      <div class="stat ${items.some(x => x.tier === 1) ? 'alert' : ''}"><div class="label">Critical</div><div class="value">${items.filter(x => x.tier === 1).length}</div><div class="delta">heat or a 24-hour clock</div></div>
      <div class="stat"><div class="label">High</div><div class="value">${items.filter(x => x.tier === 2).length}</div><div class="delta">this week</div></div>
      <div class="stat"><div class="label">Matched to a work order</div><div class="value">${synced} <small>of ${items.length}</small></div><div class="delta">${pct(synced / Math.max(1, items.length))} covered</div></div>
      <div class="stat ${items.length - synced ? 'alert' : ''}"><div class="label">No work order</div><div class="value">${items.length - synced}</div><div class="delta">${isOwner() ? 'your manager can open one' : 'create one from the row'}</div></div>
    </div>
    <section class="card">${[1, 2, 3, 4].map(t => { const g = items.filter(x => x.tier === t); return g.length ? `<div class="band ${TIERS[t][1]}" ${items.find(x => x.tier < t) ? '' : 'style="border-top:0"'}>${TIERS[t][0]} <span class="mono">${g.length}</span><span class="band-why">${TIERS[t][2]}</span></div><ul class="rows">${g.map(itemRow).join('')}</ul>` : ''; }).join('') || '<div class="empty">Nothing open.</div>'}</section>
  </div>`;
}

/* ================= Violations & certification ================= */
function tabViolations() {
  const vs = state.violations.filter(inScope), open = vs.filter(v => v.status === 'open').sort((a, b) => (a.heat ? -1 : a.correctBy) - (b.heat ? -1 : b.correctBy));
  const corr = vs.filter(v => v.status !== 'open');
  const c = { A: open.filter(v => v.cls === 'A').length, B: open.filter(v => v.cls === 'B').length, C: open.filter(v => v.cls === 'C').length };
  const hasHeat = open.some(v => v.heat), erp = scopeIds().reduce((s, id) => s + B(id).erp, 0);
  return head('Violations & certification', `Open HPD violations in ${scopeLabel()}, from correct-by to certified.`, '<span class="chip round">HPD Open Data · as of Nov 15, 2026</span>') + `<div class="view-body">
    ${note('<b>Why certification matters:</b> fixing the condition isn’t the finish line. The owner must certify the correction by the certify-by date on the notice, or the violation stays open and penalties and Emergency Repair Program charges can follow. Lead and mold always need an HPD reinspection to close. DOB/ECB violations are not connected yet; they need each building’s BIN.')}
    <div class="grid-3"><div class="counter C"><span class="n">${c.C}</span><span class="l">Class C · immediately hazardous</span></div><div class="counter B"><span class="n">${c.B}</span><span class="l">Class B · hazardous</span></div><div class="counter"><span class="n">${c.A}</span><span class="l">Class A · non-hazardous</span></div></div>
    <section class="card"><div class="card-head"><div><h2>Correct-by deadlines</h2><p class="sub">Clocks run from the date of service (usually 5 days after HPD mails the notice), not the issue date. Heat has no time to correct.</p></div></div>
      <div class="card-body flush"><ul class="rows">${open.map(v => { const cl = vClock(v), job = v.wo && state.jobs.find(j => j.id === v.wo);
        return `<li class="row"><span class="vclass ${v.cls}">${v.cls}</span><div class="row-main"><div class="row-title">${v.title}</div>
          <div class="row-meta">${state.scope === 'all' ? bchip(v.b) : ''}<span class="chip">${place(v.where)}</span><span>${CURE[v.cure].label}</span><span>Served ${fmtDate(v.served)} · correct by ${v.heat ? 'now' : fmtDate(v.correctBy)} · certify by ${fmtDate(v.certifyBy)}</span>
          ${v.wo ? `<span class="chip ok">${v.wo} · ${job ? jobStatus(job) : ''}</span>` : '<span class="chip danger">No work order yet</span>'}${v.reinspect ? '<span class="chip info">Needs HPD reinspection to close</span>' : ''}</div></div>
          <div class="row-end"><span class="countdown ${cl.tone}">${cl.text}</span>${askBtn(v.b, `HPD Class ${v.cls}: ${v.title}, ${place(v.where)}`)}</div></li>`; }).join('') || '<div class="empty">No open violations.</div>'}</ul></div></section>
    <section class="card"><div class="card-head"><div><h2>Certification of correction</h2><p class="sub">Repairs done, proof not yet filed, plus what’s been certified. Most certified violations close about 70 days after HPD receives the certification unless a reinspection finds the problem.</p></div></div>
      <div class="card-body flush"><ul class="rows">${corr.map(v => { const cl = vClock(v);
        return `<li class="row"><span class="vclass ${v.cls}">${v.cls}</span><div class="row-main"><div class="row-title">${v.title}</div>
          <div class="row-meta">${state.scope === 'all' ? bchip(v.b) : ''}<span class="chip">${place(v.where)}</span><span>Repaired on ${v.wo}</span>${isOwner() && v.status !== 'certified' ? '' : `<span>${isOwner() ? 'Due to HPD' : 'Certify by'} ${fmtDate(v.certifyBy)}</span>`}${v.reinspect ? '<span class="chip info">Lead or mold: HPD reinspects before it closes</span>' : ''}</div>
          ${v.status === 'certified' ? `<div class="asof">${isOwner() ? `Filed by ${MANAGER.org}` : 'Certified'} ${fmtDate(v.certifiedOn)}${v.reinspect ? ' · waiting for HPD reinspection' : ` · expected to close around ${fmtDate(v.certifiedOn + 70 * DAY)}`}</div>` : ''}</div>
          <div class="row-end">${v.status === 'certified' ? `<span class="chip ok">${isOwner() ? 'Filed' : 'Certified'}</span>` : isOwner() ? `<span class="countdown ${cl.tone}">${cl.text}</span>` : `<button class="btn btn-sm btn-accent" data-certify="${v.id}">Mark certified</button><span class="countdown ${cl.tone}">${cl.text}</span>`}</div></li>`; }).join('') || '<div class="empty">Nothing waiting for certification.</div>'}</ul></div></section>
    <div class="split">
      <section class="card"><div class="card-head"><div><h2>Exposure</h2><p class="sub">Ranges a court may impose if HPD takes the owner to Housing Court. They are not automatic fines.</p></div></div>
        <div class="card-body"><dl class="kv">
          <dt>Class C, building over 5 units</dt><dd>$150–$1,200<br><span class="muted" style="font-size:13px">plus $150–$1,200 a day</span></dd>
          ${hasHeat ? `<dt>Heat or hot water</dt><dd>$350–$1,250 a day (first)<br><span class="muted" style="font-size:13px">$500–$1,500 a day (repeat)</span></dd><dt>First heat violation, fixed in 24h with a Notice of Correction</dt><dd>can settle for $250</dd><dt>Extra heat inspections in a season</dt><dd>$200 each after the second</dd>` : ''}
          <dt>Emergency Repair Program charges</dt><dd>${money(erp)}<br><span class="muted" style="font-size:12.5px">DOF statement, Jun 6, 2026</span></dd>
          <dt>Open violations without a work order</dt><dd><span class="flag">${open.filter(v => !v.wo).length}</span></dd></dl>
          <p class="foot-note" style="margin-top:10px">Statute: Local Law 71 of 2023. Check figures against HPD’s current pages before quoting them to owners.</p></div></section>
      <section class="card"><div class="card-head"><div><h2>Filings and notices</h2><p class="sub">By building, based on its size, age and boilers.</p></div></div>
        <div class="card-body flush"><ul class="rows">${scopeIds().flatMap(id => filings(id).map(f => [id, ...f])).sort((a, b) => (a[3] ?? 9e15) - (b[3] ?? 9e15)).map(([id, t, w, due, why]) =>
          `<li class="row"><span class="ico">${icon('cal')}</span><div class="row-main"><div class="row-title">${t}</div><div class="row-meta">${state.scope === 'all' ? bchip(id) : ''}<span>${w}</span><span class="muted">${why}</span></div></div>${due ? `<span class="mono" style="font-size:12.5px;white-space:nowrap">${fmtDate(due)}</span>` : ''}</li>`).join('')}</ul></div></section>
    </div></div>`;
}

/* ================= Certifications (PM: Inbox, owner: Compliance, view only) ================= */
function tabCerts() {
  const vs = state.violations.filter(v => inScope(v) && v.status !== 'open').sort((a, b) => a.certifyBy - b.certifyBy);
  const own = isOwner();
  const sub = own ? `${MANAGER.org} files these with HPD on your behalf once the repair is done. You’ll see each one marked when it’s filed. Lead and mold close only after HPD reinspects.`
    : 'Repairs are done; the proof has to reach HPD by the certify-by date. Lead and mold close only after HPD reinspects.';
  /* Owner: view only. A gentle flag and an Ask button only when a filing is close to due and not done. */
  const ownerEnd = v => { const h = (v.certifyBy - TODAY) / HOUR;
    if (v.status === 'certified') return `${recordBtn(v, 'Download record')}<span class="chip ok">Filed</span>`;
    if (h <= 48) return `<span class="chip warn">${h < 0 ? `Not filed · was due ${fmtDate(v.certifyBy)}` : `Not filed yet · due ${fmtDate(v.certifyBy)}`}</span>${askBtn(v.b, `Certification: ${v.title}, ${place(v.where)}`).replace(' Ask<', ' Ask your PM<')}`;
    return `<span class="countdown ok">Your PM files by ${fmtDate(v.certifyBy)}</span>`; };
  return head(own ? 'Certifications' : 'Certifications of correction', sub) + `<div class="view-body">
    <section class="card"><div class="card-body flush"><ul class="rows">${vs.map(v => { const cl = vClock(v);
      return `<li class="row"><span class="vclass ${v.cls}">${v.cls}</span><div class="row-main"><div class="row-title">${v.title}</div>
        <div class="row-meta">${bchip(v.b)}<span class="chip">${place(v.where)}</span><span>Repaired on ${v.wo}</span>${own && v.status !== 'certified' ? '' : `<span>${own ? 'Due to HPD' : 'Certify by'} ${fmtDate(v.certifyBy)}</span>`}${v.reinspect ? '<span class="chip info">HPD reinspects</span>' : ''}</div>
        ${v.status === 'certified' ? `<div class="asof">${own ? `Filed by ${MANAGER.org}` : 'Certified'} ${fmtDate(v.certifiedOn)}${v.reinspect ? ' · waiting for HPD reinspection' : ` · expected to close around ${fmtDate(v.certifiedOn + 70 * DAY)}`}</div>` : ''}</div>
        <div class="row-end">${own ? ownerEnd(v) : v.status === 'certified' ? `${recordBtn(v)}<span class="chip ok">Certified</span>` : `${recordBtn(v, 'Draft record')}<button class="btn btn-sm btn-accent" data-certify="${v.id}">Mark certified</button><span class="countdown ${cl.tone}">${cl.text}</span>`}</div></li>`; }).join('') || `<div class="empty">${own ? 'Nothing waiting to be filed.' : 'Nothing to certify.'}</div>`}</ul></div></section>
  </div>`;
}

/* ================= 311 vs Lucas requests (by timing) ================= */
function tab311() {
  const cs = complaints().filter(c => inScope(c)), dups = cs.filter(c => c.dupOf).length, uniq = cs.filter(c => !c.dupOf).map(c => ({ c, t: complaintTiming(c) }));
  const g = k => uniq.filter(x => x.t.kind === k);
  return head('311 vs Lucas requests', `HPD complaints against ${scopeLabel()} in the last 30 days, and whether the tenant told Lucas first.`) + `<div class="view-body">
    ${note('<b>v3 fix:</b> “matched” now means the Lucas request came before the 311 complaint. A work order opened after the complaint doesn’t count as matched. Duplicate complaints about the same problem are counted once. Only about 3% of heat complaints lead to violations, so read this as a trend, not a ranking.')}
    <div class="grid-3">
      <div class="stat"><div class="label">Lucas request came first</div><div class="value">${g('escalated').length} <small>of ${uniq.length}</small></div><div class="delta">tenant escalated an open request: a speed signal</div></div>
      <div class="stat ${g('around').length ? 'alert' : ''}"><div class="label">Went to the city first</div><div class="value">${g('around').length}</div><div class="delta">work order opened after the complaint</div></div>
      <div class="stat ${g('none').length ? 'alert' : ''}"><div class="label">No Lucas request at all</div><div class="value">${g('none').length}</div><div class="delta">${dups} duplicate${dups === 1 ? '' : 's'} not counted</div></div>
    </div>
    <section class="card"><div class="card-head"><div><h2>Every complaint, by what happened</h2><p class="sub">Unit matches use the apartment on HPD’s complaint record.</p></div></div>
      <div class="card-body flush">${[['none', 'danger', 'No Lucas request at all'], ['around', 'warn', 'Went to the city first'], ['escalated', 'neutral', 'Lucas request came first']].map(([k, tone, label]) => g(k).length ? `<div class="band ${tone}">${label} <span class="mono">${g(k).length}</span></div><ul class="rows">${g(k).map(({ c, t }) => `<li class="row"><div class="row-main"><div class="row-title mono" style="font-size:13px;font-weight:600">${c.type}</div>
        <div class="row-meta">${state.scope === 'all' ? bchip(c.b) : ''}<span class="chip">${place(c.where)}</span><span>${fmtDT(c.filed)}</span></div><div class="muted" style="font-size:13px;margin-top:2px">${t.why}</div></div>${askBtn(c.b, `311 ${c.type}, ${place(c.where)}`)}</li>`).join('')}</ul>` : '').join('') || '<div class="empty">No complaints in 30 days.</div>'}</div></section></div>`;
}

/* ================= Activity & Questions ================= */
function tabActivity() {
  const items = state.activity.filter(inScope).sort((a, b) => b.t - a.t);
  const dayOf = t => { const d = Math.floor((TODAY - t) / DAY); return t >= new Date(TODAY).setHours(0, 0, 0, 0) ? 'Today' : d < 1 ? 'Yesterday' : new Date(t).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
  const days = [...new Set(items.map(i => dayOf(i.t)))];
  return head('Activity', `What happened in ${scopeLabel()}, as it happened. Nobody writes it up later.`) + `<div class="view-body">
    ${note('<b>Research:</b> 57% of owners have switched managers over poor communication. The feed shows work before anyone has to ask for it.')}
    <section class="card"><div class="card-body" style="padding-top:4px"><ul class="timeline">${days.map(d => `<li><div class="tl-day">${d}</div><ul class="timeline">${items.filter(i => dayOf(i.t) === d).map(it => `
      <li class="tl-item"><span class="ico ${it.tone}">${icon(it.ico)}</span><div><div class="who-line"><b>${PEOPLE[it.who] || V(it.who) ? whoName(it.who) : isOwner() && Object.values(RMS).includes(it.who) ? 'Resident manager' : it.who}</b> <span class="chip brand" style="margin-left:4px">${B(it.b).short}</span></div><div class="what">${it.what}</div></div><span class="when">${it.fresh ? 'just now' : new Date(it.t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span></li>`).join('')}</ul></li>`).join('') || '<div class="empty">No activity yet.</div>'}</ul></div></section></div>`;
}
function tabQuestions() {
  const ts = state.threads.filter(inScope);
  if (isOwner()) ts.forEach(t => { t._unread = t.msgs.length > t.seenByOwner; t.seenByOwner = t.msgs.length; });
  if (isOwner()) persist();
  const open = ts.filter(t => t.msgs[t.msgs.length - 1].from === 'owner'), done = ts.filter(t => t.msgs[t.msgs.length - 1].from === 'pm');
  const thread = t => `<article class="thread card"><div class="card-head"><div><div class="row-meta" style="margin-bottom:4px">${bchip(t.b)}${!isOwner() ? `<span>${state.owners[B(t.b).owner].name}</span>` : ''}${isOwner() && t._unread ? '<span class="chip ok">New reply</span>' : ''}</div><h2 style="font-size:16px">${esc(t.ref)}</h2></div></div>
    <div class="card-body">${t.msgs.map(m => `<div class="msg ${m.from}"><div class="msg-who">${m.from === 'owner' ? state.owners[B(t.b).owner].name : MANAGER.name + ' · ' + MANAGER.org}<span>${m.when}</span></div><div>${esc(m.text)}</div></div>`).join('')}
      <div class="composer"><textarea class="input" rows="2" data-reply-text="${t.id}" aria-label="Reply" placeholder="${isOwner() ? 'Follow up…' : 'Reply to ' + state.owners[B(t.b).owner].contact + '…'}"></textarea><button class="btn btn-accent btn-sm" data-reply="${t.id}">Send</button></div></div></article>`;
  return head('Questions', isOwner() ? `Ask about any job, line item or violation. ${MANAGER.name} answers here.` : 'Questions owners asked about a specific job, line item or violation.',
    isOwner() ? `<button class="btn btn-accent" data-ask="${attr((state.scope === 'all' ? allowed()[0] : state.scope) + '|General question')}">${icon('chat', 'i14')} Ask a question</button>` : '') + `<div class="view-body">
    ${open.length ? `<p class="subhead" style="margin:0">${isOwner() ? 'Waiting on your property manager' : 'Needs a reply'}</p>${open.map(thread).join('')}` : ''}
    ${done.length ? `<p class="subhead" style="margin:0">Answered</p>${done.map(thread).join('')}` : ''}${!ts.length ? '<div class="card"><div class="empty">No questions yet.</div></div>' : ''}</div>`;
}

/* ================= Owners & limits (PM only) ================= */
function tabSettings() {
  const tabs = [['buildings', 'Buildings'], ...SECTIONS_OWNER.flatMap(x => x.tabs.map(([k, l]) => [k, `${x.label} · ${l}`]))];
  return head('Settings', 'Who signs what, and what each owner sees. Every gate is opt-in and starts light.') + `<div class="view-body">
    <section class="card"><div class="card-head"><div><h2>Your portal</h2></div></div><div class="card-body flush"><ul class="rows">
      <li class="row"><div class="row-main"><div class="row-title">Resident manager approval limit</div><div class="row-meta">Above this, quotes come to you.</div></div><select class="select" data-rmlimit aria-label="Resident manager approval limit">${[500, 1000, 2500].map(v => `<option value="${v}" ${state.rmLimit === v ? 'selected' : ''}>${money(v)}</option>`).join('')}</select></li>
      <li class="row"><div class="row-main"><div class="row-title">Start page</div><div class="row-meta">What you see when you open the portal, and how Home is laid out.</div></div><select class="select" data-pmlanding aria-label="Start page">${landingOptions(state.pmLanding)}</select></li>
    </ul></div></section>
    ${Object.entries(state.owners).map(([oid, o]) => { const vis = o.tabs || OWNER_DEFAULT_TABS; return `<section class="card"><div class="card-head"><span class="avatar" style="width:40px;height:40px">${o.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span><div><h2>${o.name}</h2><p class="sub">${BUILDINGS.filter(b => b.owner === oid).map(b => b.short).join(', ')}</p></div></div>
      <div class="card-body flush"><ul class="rows">
        <li class="row"><div class="row-main"><div class="row-title">Owner approves large repairs</div><div class="row-meta">Opt-in. When off, you approve everything above the resident manager’s limit.</div></div><label class="switch"><input type="checkbox" data-gate="${oid}" ${o.gate ? 'checked' : ''} aria-label="Owner approval for ${o.name}"><span></span></label></li>
        <li class="row"><div class="row-main"><div class="row-title">At or above</div></div><select class="select" data-threshold="${oid}" ${o.gate ? '' : 'disabled'} aria-label="Threshold for ${o.name}">${[1000, 2500, 5000, 10000, 25000].map(v => `<option value="${v}" ${o.threshold === v ? 'selected' : ''}>${money(v)}</option>`).join('')}</select></li>
        <li class="row"><div class="row-main"><div class="row-title">Start page</div></div><select class="select" data-olanding="${oid}" aria-label="Start page for ${o.name}">${landingOptions(o.landing)}</select></li>
        <li class="row" style="align-items:flex-start"><div class="row-main"><div class="row-title">Sections this owner sees</div><div class="row-meta">Staff names and the dispatch backlog are never shown to owners.</div>
          <div class="tabpicks">${tabs.map(t => `<label class="check"><input type="checkbox" data-otab="${oid}|${t[0]}" ${vis.includes(t[0]) ? 'checked' : ''}> ${t[1]}</label>`).join('')}</div></div></li>
      </ul></div></section>`; }).join('')}
  </div>`;
}

/* ================= figures & charts ================= */
function segbar(parts) {
  const total = parts.reduce((a, [, n]) => a + n, 0) || 1;
  return `<div class="segbar" role="img" aria-label="${attr(parts.map(([l, n]) => `${l}: ${n}`).join(', '))}">${parts.map(([l, n], i) => n ? `<div style="flex:${n};background:var(--seq-${i + 1});color:var(--seq-ink-${i + 1})">${n / total > .08 ? n : ''}</div>` : '').join('')}</div>`;
}
function rentMeter(share) {
  const max = 0.15;
  return `<div style="margin-top:10px"><div class="meter" role="img" aria-label="${pct(share, 1)} of rent; reference line at 12%"><div class="fill" style="width:${Math.min(share / max, 1) * 100}%"></div><div class="mark" style="left:80%"></div></div>
    <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-top:6px"><span>0%</span><span style="margin-left:auto;margin-right:calc(20% - 14px)">12% reference</span><span>15%</span></div></div>`;
}
function hBars(el, rows, { labelW = 140, valFmt, tipFmt, tick, band, xMax, stacked, ticks: tickList }) {
  const W = el.clientWidth, rowH = 34, barH = 14, m = { t: 6, r: 64, b: 22 };
  const lw = Math.min(labelW, W * .38), iw = W - lw - m.r, H = m.t + rows.length * rowH + m.b, x = v => lw + (v / xMax) * iw;
  let s = `<svg class="chart" width="${W}" height="${H}" aria-hidden="true">`;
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
      s += barPath(x(0), y0, Math.max(0, x(Math.min(r.value, xMax)) - x(0)), barH, true, 'var(--accent)');
      if (tick) s += `<rect x="${x(r.tick) - 1}" y="${y0 - 4}" width="2" height="${barH + 8}" rx="1" fill="var(--fg)"/>`;
      s += `<text class="val" x="${Math.max(x(Math.min(r.value, xMax)), tick ? x(r.tick) : 0) + 7}" y="${cy + 4}">${valFmt(r.value)}</text>`;
    }
    s += `<rect class="hit" tabindex="0" x="0" y="${m.t + i * rowH}" width="${W}" height="${rowH}" data-tip="${attr(tipFmt(r))}"/></g>`;
  });
  el.innerHTML = s + '</svg>';
}
function barPath(x, y, w, h, roundEnd, fill) {
  const r = Math.min(4, w / 2, h / 2);
  if (!roundEnd) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  return `<path d="M${x} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x}Z" fill="${fill}"/>`;
}
function niceTicks(max) { const step = [1, 2, 2.5, 5, 10].map(s => s * Math.pow(10, Math.floor(Math.log10(max / 4)))).find(s => max / s <= 5); const out = []; for (let v = 0; v <= max + 1e-9; v += step) out.push(+v.toFixed(6)); return out; }
const niceMax = v => { const t = niceTicks(Math.max(1, v) * 1.08); return t[t.length - 1] >= v * 1.08 ? t[t.length - 1] : t[t.length - 1] + (t[1] - t[0]); };
function columns(el, labels, values) {
  const W = el.clientWidth, H = el.clientHeight || 200, m = { l: 44, r: 8, t: 14, b: 22 }, max = niceMax(Math.max(...values, 1)), iw = W - m.l - m.r, ih = H - m.t - m.b;
  const bw = Math.min(24, iw / labels.length - 6), x = i => m.l + (i + .5) * iw / labels.length, y = v => m.t + ih - v / max * ih;
  let s = `<svg class="chart" width="${W}" height="${H}" aria-hidden="true">`;
  niceTicks(max).forEach(t => { s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/><text x="${m.l - 6}" y="${y(t) + 4}" text-anchor="end">${t >= 1000 ? '$' + t / 1000 + 'K' : '$' + t}</text>`; });
  values.forEach((v, i) => { const h = Math.max(0, y(0) - y(v)), r = Math.min(4, bw / 2, h);
    s += `<g class="mark">${h ? `<path d="M${x(i) - bw / 2} ${y(0)}V${y(v) + r}Q${x(i) - bw / 2} ${y(v)} ${x(i) - bw / 2 + r} ${y(v)}H${x(i) + bw / 2 - r}Q${x(i) + bw / 2} ${y(v)} ${x(i) + bw / 2} ${y(v) + r}V${y(0)}Z" fill="var(--accent)"/>` : ''}<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${labels[i]}</text><rect class="hit" tabindex="0" x="${x(i) - iw / labels.length / 2}" y="${m.t}" width="${iw / labels.length}" height="${ih}" data-tip="${attr(`<b>${labels[i]}</b><br>${money(v)} invoiced`)}"/></g>`; });
  el.innerHTML = s + '</svg>';
}
function speedLine(el) {
  const sd = speedData(), vals = sd.monthly.map(v => +v.toFixed(1)), labels = sd.months.map(m => m.toLocaleDateString('en-US', { month: 'short' }));
  const W = el.clientWidth, H = el.clientHeight || 200, m = { t: 12, r: 46, b: 24, l: 30 }, yMax = Math.max(8, Math.ceil(Math.max(...vals) + 1)), iw = W - m.l - m.r, ih = H - m.t - m.b;
  const x = i => m.l + (i / (vals.length - 1)) * iw, y = v => m.t + ih - (v / yMax) * ih, line = vals.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
  let s = `<svg class="chart" width="${W}" height="${H}" aria-hidden="true">`;
  niceTicks(yMax).forEach(t => { s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/><text x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`; });
  s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(6.8)}" y2="${y(6.8)}" stroke="var(--fg-2)"/><text x="${W - m.r + 4}" y="${y(6.8) + 4}" style="fill:var(--fg-2)">6.8 d</text>`;
  s += `<path d="${line}L${x(vals.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z" fill="var(--accent)" fill-opacity=".1"/><path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  labels.forEach((l, i) => { s += `<text x="${x(i)}" y="${H - 4}" text-anchor="middle">${l}</text>`; });
  const lx = x(vals.length - 1), ly = y(vals[vals.length - 1]);
  s += `<circle cx="${lx}" cy="${ly}" r="5" fill="var(--accent)" stroke="var(--card)" stroke-width="2"/><text class="val" x="${lx + 9}" y="${ly + 4}">${vals[vals.length - 1]} d</text>`;
  const w = iw / (vals.length - 1);
  vals.forEach((v, i) => { s += `<g class="mark"><rect class="hl" x="${x(i) - w / 2}" y="${m.t}" width="${w}" height="${ih}"/><rect class="hit" tabindex="0" x="${x(i) - w / 2}" y="${m.t}" width="${w}" height="${ih}" data-tip="${attr(`<b>${labels[i]}</b><br>Median ${v} days`)}"/></g>`; });
  el.innerHTML = s + '</svg>';
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Median days by month: ' + labels.map((l, i) => `${l} ${vals[i]}`).join(', '));
}
function drawCharts() {
  const sl = $('[data-chart="speedLine"]'); if (sl) speedLine(sl);
  const st = $('[data-chart="stages"]');
  if (st) { const rows = stageRows(), days = Math.max(1, Math.ceil(Math.max(...rows.map(r => r.total), 1) / 24));
    hBars(st, rows, { stacked: true, labelW: 170, xMax: days * 24, ticks: Array.from({ length: days + 1 }, (_, i) => i * 24), valFmt: (v, axis) => axis ? (v / 24) + 'd' : fmtDur(v), tipFmt: r => `<b>${r.label}</b> · ${r.n} jobs<br>${STAGES.map((s, i) => `${s}: ${fmtDur(r.parts[i])}`).join('<br>')}` }); }
  const mo = $('[data-chart="money"]');
  if (mo) { const d = moneyData(); hBars(mo, d.cats, { xMax: niceMax(Math.max(...d.cats.map(c => Math.max(c.value, c.tick)))), tick: true, valFmt: (v, axis) => axis ? (v >= 1000 ? '$' + +(v / 1000).toFixed(1) + 'K' : '$' + v) : money(v), tipFmt: r => `<b>${r.label}</b><br>Last 30 days: ${money(r.value)}<br>12-month avg: ${money(r.tick)}` }); }
  const pj = $('[data-chart="perjob"]');
  if (pj) { const d = moneyData(); hBars(pj, d.perJob, { xMax: 400, tick: true, band: [235, 250], valFmt: v => '$' + Math.round(v), tipFmt: r => `<b>${r.label}</b><br>Avg. ${money(r.value)} across ${r.n} jobs<br>Budget ${money(r.tick)}` }); }
  const bc = $('[data-chart="bcats"]');
  if (bc) { const d = bLedgerData(); hBars(bc, d.cats.slice().sort((a, c) => c.value - a.value), { xMax: niceMax(Math.max(...d.cats.map(c => Math.max(c.value, c.tick)), 1)), tick: true, valFmt: (v, axis) => axis ? (v >= 1000 ? '$' + +(v / 1000).toFixed(1) + 'K' : '$' + Math.round(v)) : money(v), tipFmt: r => `<b>${r.label}</b><br>Spent: ${money(r.value)}<br>12-month average: ${money(r.tick)}` }); }
  const bf = $('[data-chart="bfreq"]');
  if (bf) { const d = bLedgerData(); hBars(bf, d.cats.map(c => ({ label: c.label, value: c.n, tick: c.avgN })).sort((a, c) => c.value - a.value), { xMax: niceMax(Math.max(...d.cats.map(c => Math.max(c.n, c.avgN)), 1)), tick: true, valFmt: v => String(Math.round(v)), tipFmt: r => `<b>${r.label}</b><br>${r.value} jobs<br>12-month average: ${r.tick.toFixed(1)}` }); }
  const vm = $('[data-chart="vendorMonths"]'); if (vm) { const s = vendorStats(vm.dataset.v); columns(vm, s.months.map(m => m.toLocaleDateString('en-US', { month: 'short' })), s.byMonth); }
}

/* ================= render & events ================= */
/* ================= Certification record (printable, saves as PDF) ================= */
/* One page per violation: what HPD cited, the repair that fixed it, and the filing. The PM can open a draft before filing; owners see it once filed. */
const hpdNo = v => String(1e7 + hashOf(v.id + v.b) % 9e7);
function recordHTML(v) {
  const b = B(v.b), o = state.owners[b.owner], c = OWNERS_SEED[b.owner].contact, job = state.jobs.find(j => j.id === v.wo), filed = v.status === 'certified';
  const doer = job ? (PEOPLE[job.who] ? (isOwner() ? 'In-house crew' : `${PEOPLE[job.who].name}, ${PEOPLE[job.who].role.toLowerCase()} (in-house)`) : V(job.who)?.name ?? job.who) : '—';
  const close = filed ? (v.reinspect ? 'After HPD reinspects' : `Around ${fmtDate(v.certifiedOn + 70 * DAY)}`) : '—';
  const row = (k, val) => `<tr><th>${k}</th><td>${val}</td></tr>`;
  const steps = [['HPD issued the violation', v.issued], ['Notice served, correction clock starts', v.served], ['Work order opened', job?.created], ['Repair finished', job?.closed], ['Certified to HPD', filed ? v.certifiedOn : null]];
  const att = v.attach || {};
  return `<header class="rec-head"><img src="${$('.logo').getAttribute('src')}" alt="Lucas" class="rec-logo"><div><h1>Certification of correction</h1><p>Record of an HPD violation, the repair and the filing</p></div>
      <div class="rec-status ${filed ? 'ok' : 'draft'}">${filed ? `Filed ${fmtDate(v.certifiedOn)}` : 'Draft · not filed yet'}</div></header>
    <section class="rec-grid">
      <div><h2>Building</h2><table>${row('Building', `${b.title}`)}${row('Address', b.address)}${row('Owner', o.name === c ? o.name : `${o.name} (${c})`)}${row('Managing agent', `${MANAGER.name}, ${MANAGER.org}`)}</table></div>
      <div><h2>Violation</h2><table>${row('HPD violation no.', `${hpdNo(v)} <small>(sample)</small>`)}${row('Class', `${v.cls} · ${CURE[v.cure].label.replace(/^Class [ABC] · /, '')}`)}${row('Condition', v.title)}${row('Location', place(v.where))}</table></div>
    </section>
    <section><h2>Dates</h2><ol class="rec-steps">${steps.sort((x, y) => (x[1] ?? Infinity) - (y[1] ?? Infinity)).map(([k, t]) => `<li class="${t ? 'done' : ''}"><span>${k}</span><b>${t ? fmtDate(t) : '—'}</b></li>`).join('')}</ol>
      <p class="rec-note">Certify-by deadline: <b>${fmtDate(v.certifyBy)}</b>${filed ? ` · filed ${Math.round((v.certifyBy - v.certifiedOn) / DAY)} days before it` : ''}.</p></section>
    <section class="rec-grid">
      <div><h2>Repair</h2><table>${row('Work order', job ? job.id : '—')}${row('Done by', doer)}${row('Cost', job ? money(job.cost) : '—')}${row('Invoice', job?.invoice ?? (job ? 'In-house: parts and labor, no invoice' : '—'))}</table></div>
      <div><h2>Filing</h2><table>${row('Status', filed ? 'Filed with HPD' : 'Not filed yet')}${row('Filed by', filed ? `${MANAGER.name}, ${MANAGER.org}, for ${o.name}` : '—')}${row('HPD confirmation', filed ? (v.conf || '<span class="muted">Not entered</span>') : '—')}${row('Expected to close', close)}</table></div>
    </section>
    <section><h2>Attached to the filing</h2><ul class="rec-files">
      ${['Before', 'After'].map((k, i) => `<li class="${att.photos ? '' : 'missing'}">${icon('file', 'i14')}<span>${k} photo</span><span>${att.photos ? fmtDate(i ? job?.closed ?? TODAY : job?.created ?? v.issued) : 'Not attached'}</span></li>`).join('')}
      <li class="${att.invoice && job?.invoice ? '' : 'missing'}">${icon('file', 'i14')}<span>Invoice</span><span>${job?.invoice ? (att.invoice ? job.invoice : 'Not attached') : 'In-house repair, no invoice'}</span></li></ul>
      ${v.reinspect ? `<p class="rec-note"><b>Lead paint or mold:</b> HPD reinspects before closing this violation. For lead paint, dust-wipe clearance results go with the certification.</p>` : ''}</section>
    <footer class="rec-foot"><span>Prepared by ${MANAGER.org} through Lucas · ${new Date(TODAY).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span><span>Sample data</span></footer>`;
}
function openRecord(id) {
  const v = state.violations.find(x => x.id === id);
  $('#recordSheet').innerHTML = recordHTML(v); $('#recordView').hidden = false; document.body.classList.add('record-open');
  $('#recordView').dataset.title = `Certification record - ${B(v.b).title} ${place(v.where)} - ${v.title}`; $('#recordPrint').focus();
}
function closeRecord() { $('#recordView').hidden = true; document.body.classList.remove('record-open'); }
document.addEventListener('click', e => {
  if (e.target.closest('#recordClose')) closeRecord();
  if (e.target.closest('#recordPrint')) { const t = document.title; document.title = $('#recordView').dataset.title; window.print(); document.title = t; }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#recordView').hidden) closeRecord(); });
const recordBtn = (v, label = 'Record') => `<button class="btn btn-sm btn-ghost" data-record="${v.id}" title="Open the certification record to print or save as PDF">${icon('file', 'i14')} ${label}</button>`;

const TABS = { certs: tabCerts, buildings: tabBuildings, building: buildingPage, speed: tabSpeed, units: tabUnits, time: tabTime, hotspots: tabHotspots, spend: tabSpend, money: tabMoney, vendors: tabVendors, approvals: tabApprovals, priority: tabPriority, violations: tabViolations, c311: tab311, activity: tabActivity, questions: tabQuestions, settings: tabSettings };
function render() {
  if (window.LUCAS_PORTAL) $('.role-switch').hidden = true;
  $$('.role-switch button').forEach(b => b.setAttribute('aria-pressed', b.dataset.role === state.portal));
  $('#toggleNotes').hidden = isOwner();
  document.body.classList.toggle('show-notes', state.notes && !isOwner());
  $('#toggleNotes').setAttribute('aria-pressed', state.notes);
  if (!allowed().includes(state.scope)) state.scope = 'all';
  if (state.tab && state.tab !== 'building' && !canSee(state.tab)) state.tab = null;
  if (state.tab === 'building' && !allowed().includes(state.building)) state.tab = 'buildings';
  const keep = state.scope; if (state.tab === 'building') state.scope = state.building;
  const html = state.tab ? sectionTabs(state.tab) + TABS[state.tab]() : home();
  $('#views').innerHTML = `<div class="view active">${html}</div>`;
  drawCharts();
  state.scope = keep;
  renderNav();
  window.syncHash?.();
  const t = $('#toast');
  if (state.toast) { t.textContent = state.toast; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3400); state.toast = null; }
}
function applyTheme() { document.documentElement.dataset.theme = (state.theme ? state.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'; }
function go(tab) { state.tab = tab; state.unit = null; state.vendor = null; render(); $('.window').scrollIntoView({ block: 'start' }); }
function openBuilding(id, btab = 'overview', unit = null) { state.tab = 'building'; state.building = id; state.btab = btab; state.unit = unit; state.vendor = null; state.ledgerAll = false; render(); $('.window').scrollIntoView({ block: 'start' }); }
const CAT_FROM = (text, fallback) => /heat|hot water/i.test(text) ? 'heat' : /mold/i.test(text) ? 'mold' : /mice|roach|pest|bedbug|unsanitary|rat/i.test(text) ? 'pest' : /leak|water|plumb|toilet|sink/i.test(text) ? 'plumb'
  : /paint|plaster|lead/i.test(text) ? 'paint' : /intercom|electric|smoke|outlet|light/i.test(text) ? 'elec' : /door|window|lock|guard/i.test(text) ? 'doors' : fallback;

function decide(id, v) {
  const a = state.approvals.find(x => x.id === id), noteText = $(`[data-note-for="${id}"]`)?.value?.trim() || '';
  if (v !== 'approved' && !noteText) { state.toast = 'Add a short note so the requester knows why.'; render(); $(`[data-note-for="${id}"]`)?.focus(); return; }
  const by = isOwner() ? state.owners[B(a.b).owner].name : MANAGER.name, amt = approvalAmount(a), vend = V(a.options[a.chosen ?? a.recommend ?? 0].vendor)?.name ?? a.options[a.chosen ?? 0].vendorName;
  if (v === 'quotes') { a.pmNote = `${by} asked for another quote: “${noteText}”`; a.requested = TODAY; }
  else a.status = v;
  state.history.unshift({ b: a.b, title: a.title, amount: amt, decision: v, by, when: 'Today', note: noteText });
  addActivity(a.b, v === 'approved' ? 'ok' : v === 'quotes' ? 'ask' : 'x', v === 'approved' ? 'ok' : 'warn', by, `${v === 'approved' ? `Approved ${vend}` : v === 'quotes' ? 'Asked for another quote on' : 'Declined'} ${a.title.toLowerCase()}, ${money(amt)}.${noteText ? ` “${esc(noteText)}”` : ''}`);
  state.toast = v === 'approved' ? `Approved: ${vend}, ${money(amt)}. It’s now committed spend.` : v === 'quotes' ? 'Another quote requested. The request stays open.' : 'Declined, with your note.';
  persist(); render();
}

document.addEventListener('click', e => {
  const row = e.target.closest('[data-unit], [data-vendor], li[data-tab]');
  const b = e.target.closest('button');
  if (!b && row && row.dataset.vendor) { state.tab = 'vendors'; state.vendor = row.dataset.vendor; render(); return; }
  if (!b && row) { if (row.dataset.unit) { const [bid, ...u] = row.dataset.unit.split('|'); openBuilding(bid, 'units', [bid, u.join('|')]); } else if (row.dataset.vendor) { state.vendor = row.dataset.vendor; render(); } else go(row.dataset.tab); return; }
  if (e.target.closest('[data-btoggle]')) { state.bOpen = !state.bOpen; renderNav(); return; }
  if (!b) return; const d = b.dataset;
  if (d.building) { openBuilding(d.building); return; }
  if (d.btab) { state.btab = d.btab; state.unit = null; render(); return; }
  if (d.period) { state.period = +d.period; render(); return; }
  if (d.unitOpen) { const [bid, ...u] = d.unitOpen.split('|'); openBuilding(bid, 'units', [bid, u.join('|')]); return; }
  if ('ledgerall' in d) { state.ledgerAll = !state.ledgerAll; render(); return; }
  if (d.vendor) { state.vendor = d.vendor; go('vendors'); state.vendor = d.vendor; render(); return; }
  if (d.role) { state.portal = d.role; store.set('portal', d.role); state.scope = 'all'; state.unit = null; state.vendor = null; state.tab = null; render(); return; }
  if (b.id === 'toggleNotes') { state.notes = !state.notes; store.set('notes', state.notes); render(); return; }
  if (b.id === 'toggleTheme') { state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', state.theme); applyTheme(); drawCharts(); return; }
  if (b.id === 'home' || 'home' in d) { state.tab = null; render(); return; }
  /* Reset asks on the button itself (a second click within 4 seconds): browser confirm boxes don't show inside claude.ai. */
  if ('reset' in d) { if (b.dataset.armed) { store.set('data', {}); store.set('reviewed', {}); store.set('plans', null); store.set('renting', {}); location.reload(); }
    else { b.dataset.armed = '1'; b.textContent = 'Click again to reset demo data'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Reset demo data'; } }, 4000); } return; }
  if (d.tab) { go(d.tab); if (d.tab === 'units') $('#unitq')?.focus(); return; }
  if ('unitback' in d) { state.unit = null; render(); return; }
  if ('vendorback' in d) { state.vendor = null; render(); return; }
  if (d.gomoney) { state.scope = d.gomoney; go('money'); return; }
  if (d.editbudget) { state.editBudget = d.editbudget; render(); $(`[data-budget="${d.editbudget}"]`)?.focus(); return; }
  if ('addvendor' in d) { state.addVendor = !state.addVendor; render(); if (state.addVendor) $('#vendorForm input')?.focus(); return; }
  if (d.timeby) { state.timeBy = d.timeby; render(); return; }
  if (d.blprio) { const bl = state.backlog; bl.prio = bl.prio === d.blprio ? null : d.blprio; render(); return; }
  if (d.bllate) { state.backlog.late = d.bllate === '1'; render(); return; }
  if (d.blcell) { const [p, i] = d.blcell.split(':'); const bl = state.backlog; if (bl.prio === p && bl.age === +i) { bl.prio = null; bl.age = null; } else { bl.prio = p; bl.age = +i; } render(); return; }
  if ('blclear' in d) { state.backlog.prio = null; state.backlog.age = null; state.backlog.late = false; render(); return; }
  if (d.decide) { decide(d.decide, d.v); return; }
  if (d.toowner) { const a = state.approvals.find(x => x.id === d.toowner); a.toOwner = true; addActivity(a.b, 'ask', 'warn', MANAGER.name, `Sent ${a.title.toLowerCase()} to ${state.owners[B(a.b).owner].name} to sign.`); state.toast = `Sent to ${state.owners[B(a.b).owner].name}.`; persist(); render(); return; }
  if (d.ack) { const em = state.emergencies.find(x => x.id === d.ack); em.ack = true; addActivity(em.b, 'ok', 'ok', state.owners[B(em.b).owner].name, `Acknowledged the emergency work: ${em.title.toLowerCase()}, ${money(em.amount)}.`); state.toast = 'Acknowledged. Your manager can see it.'; persist(); render(); return; }
  if (d.capital) { const s = SYSTEMS.find(x => x.id === d.capital); state.decisions[s.id] = { short: 'Another quote requested' }; addActivity(s.b, 'ask', 'warn', state.owners[B(s.b).owner].name, `Asked for another quote on ${s.label}.`); state.toast = `Request sent to ${MANAGER.name}.`; persist(); render(); return; }
  if (d.certify) { const v = state.violations.find(x => x.id === d.certify), dlg = $('#certDialog'); dlg.dataset.v = v.id; $('#certWhat').textContent = `${v.title}, ${place(v.where)} · ${B(v.b).title}. Certify by ${fmtDate(v.certifyBy)}.`; $('#certConf').value = ''; dlg.showModal(); $('#certConf').focus(); return; }
  if (d.record) { openRecord(d.record); return; }
  if ('sync' in d) {
    state.lastSync = 'just now';
    if (!state.synced) { state.synced = true; state.extraComplaints.unshift({ id: 'q99', b: 'lucas', type: 'HEAT/HOT WATER', where: '14C', cat: 'heat', filed: TODAY - 0.03 * DAY, note: 'New since the last sync' }); state.toast = 'Synced. 1 new heat complaint at 301 W 45th St, ranked Critical.'; }
    else state.toast = 'Synced. Nothing new.';
    persist(); render(); return;
  }
  if (d.createwo) {
    const [kind, sid] = d.createwo.split('|'), src = kind === 'hpd' ? state.violations.find(v => v.id === sid) : complaints().find(c => c.id === sid);
    const id = 'WO-' + (9300 + state.createdJobs.length), cat = src.cat || CAT_FROM(kind === 'hpd' ? src.title : src.type, 'plumb');
    const prio = kind === 'hpd' ? CURE[src.cure].prio : cat === 'heat' ? 'heat' : 'urgent';
    const job = { id, b: src.b, unit: src.where, cat, title: kind === 'hpd' ? src.title : src.type.charAt(0) + src.type.slice(1).toLowerCase(), prio, who: B(src.b).crew[0], created: TODAY, stages: [0, 0, 0], closed: null, cost: 0 };
    state.createdJobs.unshift(job); state.jobs.unshift(job);
    if (kind === 'hpd') src.wo = id;
    addActivity(src.b, 'plus', 'brand', MANAGER.name, `Opened ${id} for ${kind === 'hpd' ? `HPD Class ${src.cls}: ${src.title.toLowerCase()}` : `311 ${src.type.toLowerCase()}`}, ${place(src.where)} · ${catName(cat)}, ${PRIORITIES.find(p => p.id === prio).name.toLowerCase()} priority.`);
    state.toast = `${id} created (${catName(cat)}, ${PRIORITIES.find(p => p.id === prio).name}). It’s in ${RMS[src.b]}’s day-to-day queue.`; persist(); render(); return;
  }
  if (d.ask) { const [bid, ...ref] = d.ask.split('|'); const dlg = $('#askDialog'); dlg.dataset.b = bid; dlg.dataset.ref = ref.join('|'); $('#askRef').textContent = ref.join('|'); $('#askB').textContent = B(bid).name; $('#askText').value = ''; dlg.showModal(); $('#askText').focus(); return; }
  if (d.reply) {
    const th = state.threads.find(x => x.id === d.reply), text = $(`[data-reply-text="${d.reply}"]`).value.trim(); if (!text) return;
    const from = isOwner() ? 'owner' : 'pm'; th.msgs.push({ from, text, when: 'Today, just now' }); if (from === 'owner') th.seenByOwner = th.msgs.length;
    addActivity(th.b, 'chat', 'info', from === 'pm' ? MANAGER.name : state.owners[B(th.b).owner].name, `${from === 'pm' ? 'Replied to' : 'Followed up on'} “${esc(th.ref)}”.`);
    state.toast = from === 'pm' ? `Reply sent to ${state.owners[B(th.b).owner].contact}.` : `Sent to ${MANAGER.name}.`; persist(); render(); return;
  }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-unit], [data-vendor], li[data-tab]')) { e.preventDefault(); e.target.click(); } });
let qTimer;
document.addEventListener('input', e => {
  if (e.target.id === 'unitq') { state.q = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(() => { const pos = e.target.selectionStart; render(); const el = $('#unitq'); el.focus(); el.setSelectionRange(pos, pos); }, 180); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'scope') { state.scope = t.value; state.unit = null; render(); return; }
  if (d.budget) { state.budgets[d.budget] = Math.max(100, +t.value || 0); state.editBudget = null; persist(); render(); return; }
  if (d.blwho) { state.backlog.who = t.value; render(); return; }
  if ('ledgercat' in d) { state.ledgerCat = t.value; state.ledgerAll = false; render(); return; }
  if (d.option) { const a = state.approvals.find(x => x.id === d.option); a.chosen = +t.value; render(); return; }
  if ('rmlimit' in d) { state.rmLimit = +t.value; persist(); render(); return; }
  if ('pmlanding' in d) { state.pmLanding = t.value; persist(); render(); return; }
  if (d.gate) { state.owners[d.gate].gate = t.checked; persist(); render(); return; }
  if (d.threshold) { state.owners[d.threshold].threshold = +t.value; persist(); render(); return; }
  if (d.olanding) { state.owners[d.olanding].landing = t.value; persist(); render(); return; }
  if (d.otab) { const [oid, tab] = d.otab.split('|'), o = state.owners[oid], cur = new Set(o.tabs || OWNER_DEFAULT_TABS); t.checked ? cur.add(tab) : cur.delete(tab); o.tabs = [...cur]; persist(); return; }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'vendorForm') {
    e.preventDefault(); const f = new FormData(e.target), name = f.get('name').trim(); if (!name) return;
    state.vendors.push({ id: 'v' + Date.now().toString(36), name, trade: f.get('trade'), contact: f.get('contact') || '—', phone: f.get('phone') || '—', email: f.get('email') || '—', rate: f.get('rate') || '—', coi: f.get('coi'), base: 0 });
    state.addVendor = false; state.toast = `${name} added. Jobs assigned in the day-to-day portal will show up here with their invoices.`; persist(); render();
  }
  if (e.target.id === 'rentForm') {
    e.preventDefault(); const amt = +new FormData(e.target).get('amount'); if (!amt) return;
    state.rentRolls[state.scope] = { amount: amt, entered: 'Nov 16, 2026', by: isOwner() ? state.owners[OWNER_SEAT].contact : MANAGER.name };
    state.toast = 'Rent roll saved. Spend as a share of rent now includes this building.'; persist(); render();
  }
  if (e.target.id === 'certForm') {
    if (e.submitter?.value !== 'save') return;
    const v = state.violations.find(x => x.id === $('#certDialog').dataset.v);
    v.status = 'certified'; v.certifiedOn = TODAY; v.conf = $('#certConf').value.trim() || null; v.attach = { invoice: $('#certInv').checked, photos: $('#certPho').checked };
    addActivity(v.b, 'file', 'ok', MANAGER.name, `Certified correction to HPD: ${v.title.toLowerCase()}, ${place(v.where)}.${v.reinspect ? ' HPD will reinspect.' : ''}`);
    state.toast = `Certified. ${v.reinspect ? 'Lead and mold close only after HPD reinspects.' : `Expected to close around ${fmtDate(TODAY + 70 * DAY)}.`} The record is ready to download.`; persist(); setTimeout(render, 0);
  }
  if (e.target.id === 'askForm') {
    const dlg = $('#askDialog'); if (e.submitter?.value !== 'send') return;
    const text = $('#askText').value.trim(); if (!text) { e.preventDefault(); return; }
    state.threads.unshift({ id: 't' + Date.now().toString(36), b: dlg.dataset.b, ref: dlg.dataset.ref, msgs: [{ from: 'owner', text, when: 'Today, just now' }], seenByOwner: 1 });
    addActivity(dlg.dataset.b, 'chat', 'info', state.owners[B(dlg.dataset.b).owner].name, `Asked about ${esc(dlg.dataset.ref)}.`);
    state.toast = `Sent to ${MANAGER.name}. The reply will show under Questions.`; persist(); setTimeout(render, 0);
  }
});

/* Tooltips: hover and keyboard focus */
const tip = $('#tip');
const showTip = (el, x, y) => { tip.innerHTML = el.dataset.tip; tip.classList.add('on'); const r = tip.getBoundingClientRect(); let px = x + 14, py = y + 14; if (px + r.width > innerWidth - 8) px = x - r.width - 14; if (py + r.height > innerHeight - 8) py = y - r.height - 14; tip.style.left = px + 'px'; tip.style.top = py + 'px'; };
document.addEventListener('mousemove', e => { const t = e.target.closest?.('[data-tip]'); if (t) showTip(t, e.clientX, e.clientY); else tip.classList.remove('on'); });
document.addEventListener('focusin', e => { const t = e.target.closest?.('[data-tip]'); if (t) { const r = t.getBoundingClientRect(); showTip(t, r.left + 10, r.top + r.height / 2); } });
document.addEventListener('focusout', () => tip.classList.remove('on'));
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawCharts, 120); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!state.theme) applyTheme(); });
/* First render is at the end of spending.js, which loads after this file. */
