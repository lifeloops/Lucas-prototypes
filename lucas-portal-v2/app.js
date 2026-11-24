/* Lucas portal v2. One tab per feature; the landing page is blank.
   Owner and property manager share the same tabs. What differs is scope
   (the owner sees their buildings) and who can sign which approval. */

const store = {
  get(k, d) { try { const v = localStorage.getItem('lucas-v2:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('lucas-v2:' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};
const state = {
  portal: window.LUCAS_PORTAL || store.get('portal', 'pm'),
  tab: null,                          // blank landing page
  scope: 'all',
  notes: store.get('notes', true),
  theme: store.get('theme', null),
  vendors: VENDORS_SEED.map(v => ({ ...v })),
  approvals: APPROVALS.map(a => ({ ...a })),
  violations: VIOLATIONS.map(v => ({ ...v })),
  complaints: C311.map(c => ({ ...c })),
  jobs: JOBS,
  budgets: Object.fromEntries(BUILDINGS.map(b => [b.id, b.budget])),
  owners: JSON.parse(JSON.stringify(OWNERS)),
  q: '', unit: null, vendor: null, addVendor: false, editBudget: null,
  timeBy: 'category',
  lastSync: 'Nov 16, 6:00 am', synced: false,
  nextWo: 9200, toast: null,
};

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
const whoName = id => PEOPLE[id]?.name ?? V(id)?.name ?? id;
const isVendor = id => !!V(id) && !PEOPLE[id];
const catName = id => CATS.find(c => c.id === id)?.name ?? id;
const fmtDate = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const daysAgo = t => (TODAY - t) / DAY;
const fmtDur = h => h < 24 ? (h < 10 ? +h.toFixed(1) : Math.round(h)) + 'h' : (h / 24).toFixed(1) + 'd';
const fmtAge = d => d < 1 ? Math.max(1, Math.round(d * 24)) + 'h' : Math.round(d) + 'd';
function median(a) { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
function countdown(h, heat) {
  if (heat || h <= 0) return { text: 'Now', tone: 'danger' };
  return { text: h < 48 ? Math.round(h) + 'h left' : Math.round(h / 24) + 'd left', tone: h <= 24 ? 'danger' : h <= 7 * 24 ? 'warn' : 'ok' };
}
const allowed = () => state.portal === 'owner' ? BUILDINGS.filter(b => b.owner === OWNER_SEAT).map(b => b.id) : BUILDINGS.map(b => b.id);
const scopeIds = () => state.scope === 'all' ? allowed() : [state.scope];
const inScope = x => scopeIds().includes(x.b);
const scopeLabel = () => state.scope === 'all' ? (state.portal === 'owner' ? 'your buildings' : 'all buildings') : B(state.scope).short;
const note = html => `<div class="note">${html}</div>`;
const bchip = id => `<span class="chip brand">${B(id).short}</span>`;
const avatar = id => { const p = PEOPLE[id], v = V(id); const ini = p ? p.initials : v ? v.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('') : '?'; return `<span class="avatar ${p ? '' : 'vendor'}" title="${attr(whoName(id))}">${ini}</span>`; };
const jobStatus = j => j.closed ? `Closed ${fmtDate(j.closed)}` : (j.stages[0] * 3600e3 + j.created > TODAY ? 'Unassigned' : `${whoName(j.who)} · open ${fmtAge(daysAgo(j.created))}`);
function approvalLevel(a) { const o = state.owners[B(a.b).owner]; return a.toOwner || (o.gate && a.amount >= o.threshold) ? 'owner' : 'pm'; }
const canSign = a => (state.portal === 'pm' && approvalLevel(a) === 'pm') || (state.portal === 'owner' && approvalLevel(a) === 'owner');

const I = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 6h1M14 6h1M9 10h1M14 10h1M9 14h1M14 14h1M10 22v-4h4v4"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 9M22 21a7 7 0 0 0-5-6.7"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  stopwatch: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  dollar: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  flag: '<path d="M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v11s-1 1-4 1-5-2-8-2-4 1-4 1"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  sync: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
};
const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

/* ================= tabs ================= */
function priorityItems() {
  const items = [];
  state.violations.filter(inScope).forEach(v => {
    const tier = v.heat || (v.cls === 'C' && (v.dueH <= 24 || !v.wo)) ? 1 : v.cls === 'C' ? 2 : v.cls === 'B' && (!v.wo || v.dueH <= 7 * 24) ? 2 : v.cls === 'B' ? 3 : 4;
    items.push({ kind: 'hpd', tier, v, b: v.b, sort: v.heat ? -1 : v.dueH });
  });
  state.complaints.filter(inScope).forEach(c => {
    const job = c.wo && state.jobs.find(j => j.id === c.wo);
    const tier = !c.wo ? 2 : job && !job.closed ? 3 : 4;
    items.push({ kind: '311', tier, c, b: c.b, sort: c.ageD * 24 });
  });
  return items.sort((a, b) => a.tier - b.tier || a.sort - b.sort);
}
function tabsDef() {
  const p = priorityItems();
  const appr = state.approvals.filter(a => inScope(a) && a.status === 'pending' && canSign(a)).length;
  return [
    ['units', 'Unit search', 'search'],
    ['spend', 'Spend by building', 'building'],
    ['vendors', 'Vendors', 'people', appr],
    ['priority', '311 / HPD priority', 'shield', p.filter(x => x.tier <= 2).length],
    ['time', 'Where the time goes', 'stopwatch'],
    ['money', 'Where the money went', 'dollar'],
    ['violations', 'Violations & compliance', 'alert'],
    ['hotspots', 'Repeat-repair hot spots', 'flag'],
    ['c311', '311 vs Lucas requests', 'chat'],
  ];
}
function renderNav() {
  $('#sidebar').innerHTML = `<div class="side-label">${state.portal === 'owner' ? OWNERS[OWNER_SEAT].name : MANAGER.org}</div>` +
    tabsDef().map(([id, text, ic, count]) => `<button class="nav-item" data-tab="${id}" ${state.tab === id ? 'aria-current="page"' : ''}>${icon(ic)}<span>${text}</span>${count ? `<span class="count">${count}</span>` : ''}</button>`).join('') +
    `<div class="side-foot"><b>${state.portal === 'owner' ? OWNERS[OWNER_SEAT].contact : MANAGER.name}</b>${state.portal === 'owner' ? 'Owner' : 'Property manager'} · ${allowed().length} building${allowed().length > 1 ? 's' : ''}</div>`;
  $('#scope').innerHTML = (allowed().length > 1 ? `<option value="all">${state.portal === 'owner' ? 'All my buildings' : 'All buildings'}</option>` : '') + allowed().map(id => `<option value="${id}" ${state.scope === id ? 'selected' : ''}>${B(id).name}</option>`).join('');
  $('#scope').value = state.scope;
  $('#crumb').innerHTML = `<b>${state.portal === 'owner' ? 'Owner portal' : 'PM portal'}</b>${state.tab ? ' · ' + tabsDef().find(t => t[0] === state.tab)[1] : ''}`;
}
const head = (title, sub, right = '') => `<div class="view-head"><div><h1>${title}</h1><p>${sub}</p></div>${right ? `<div class="head-right">${right}</div>` : ''}</div>`;

/* ---------- 1. Unit search ---------- */
function unitIndex() {
  const out = [];
  scopeIds().forEach(bid => {
    const b = B(bid), spots = [...new Set(state.jobs.filter(j => j.b === bid && !/^\d/.test(j.unit)).map(j => j.unit))];
    [...unitsOf(b), ...spots].forEach(u => out.push({ b: bid, unit: u }));
  });
  return out;
}
function unitStats(bid, unit) {
  const js = state.jobs.filter(j => j.b === bid && j.unit === unit);
  const open = js.filter(j => !j.closed), closed = js.filter(j => j.closed);
  const recent = js.filter(j => daysAgo(j.created) <= 90);
  const repeats = CATS.map(c => [c, recent.filter(j => j.cat === c.id).length]).filter(([, n]) => n >= 3);
  return { js, open, closed, spend: closed.reduce((s, j) => s + j.cost, 0), med: median(closed.map(j => (j.closed - j.created) / DAY)), repeats,
    viol: state.violations.filter(v => v.b === bid && v.where === unit), c311: state.complaints.filter(c => c.b === bid && c.where === unit) };
}
function tabUnits() {
  if (state.unit) return unitDetail(...state.unit);
  const q = state.q.trim().toLowerCase();
  let rows = unitIndex();
  if (q) rows = rows.filter(r => r.unit.toLowerCase().startsWith(q) || r.unit.toLowerCase().includes(q) || B(r.b).name.toLowerCase().includes(q));
  rows = rows.map(r => ({ ...r, s: unitStats(r.b, r.unit) }));
  if (!q) rows = rows.filter(r => r.s.open.length || r.s.repeats.length || r.s.viol.length).sort((a, b) => (b.s.open.length + b.s.repeats.length * 2 + b.s.viol.length * 2) - (a.s.open.length + a.s.repeats.length * 2 + a.s.viol.length * 2));
  const shown = rows.slice(0, 40);
  return head('Unit search', `Every unit in ${scopeLabel()}: its work orders, spend, repeat issues, violations and 311 complaints.`) + `<div class="view-body">
    <label class="searchbox">${icon('search')}<input id="unitq" type="search" placeholder="Search a unit, like 10C, or a building" value="${attr(state.q)}" autocomplete="off" aria-label="Search units"></label>
    <p class="subhead" style="margin:0">${q ? `${rows.length} match${rows.length === 1 ? '' : 'es'}` : 'Units that need attention'}</p>
    <section class="card"><div class="card-body flush"><ul class="rows">${shown.map(r => `
      <li class="row clickable" data-unit="${r.b}|${attr(r.unit)}" tabindex="0" role="button">
        <div class="unit-badge"><b>${r.unit}</b><span>${B(r.b).short}</span></div>
        <div class="row-main"><div class="row-meta">
          ${r.s.open.length ? `<span class="chip warn">${r.s.open.length} open</span>` : '<span class="chip ok">Nothing open</span>'}
          ${r.s.repeats.map(([c, n]) => `<span class="chip danger">${c.name} ×${n} in 90 days</span>`).join('')}
          ${r.s.viol.map(v => `<span class="chip danger">HPD Class ${v.cls}</span>`).join('')}
          ${r.s.c311.length ? `<span class="chip info">311 ×${r.s.c311.length}</span>` : ''}</div>
          <div class="row-meta" style="margin-top:4px"><span>${r.s.js.length} work orders in 12 months</span><span>${money(r.s.spend)} spent</span></div></div>
        <div class="row-end"><span class="muted">Open →</span></div></li>`).join('') || '<div class="empty">No units match.</div>'}</ul>
      ${rows.length > shown.length ? `<p class="foot-note" style="padding:10px 16px">Showing 40 of ${rows.length}. Keep typing to narrow it.</p>` : ''}</div></section></div>`;
}
function unitDetail(bid, unit) {
  const s = unitStats(bid, unit);
  return head(`${unit} · ${B(bid).short}`, `${s.js.length} work orders in the last 12 months.`, `<button class="btn btn-sm" data-unitback>${icon('back', 'i14')} All units</button>`) + `<div class="view-body">
    <div class="grid-4">
      <div class="stat ${s.open.length ? 'alert' : ''}"><div class="label">Open now</div><div class="value">${s.open.length}</div><div class="delta">${s.open[0] ? esc(s.open[0].title) : 'Nothing open'}</div></div>
      <div class="stat"><div class="label">Spent, 12 months</div><div class="value">${money(s.spend)}</div><div class="delta">${s.closed.length} closed jobs</div></div>
      <div class="stat"><div class="label">Median days to fix</div><div class="value">${s.med ? s.med.toFixed(1) : '—'}</div><div class="delta">building target: under 6.8</div></div>
      <div class="stat ${s.repeats.length || s.viol.length ? 'alert' : ''}"><div class="label">Flags</div><div class="value">${s.repeats.length + s.viol.length + s.c311.length}</div><div class="delta">${[...s.repeats.map(([c, n]) => `${c.name} ×${n}`), ...s.viol.map(v => `HPD ${v.cls}`), ...s.c311.map(() => '311')].join(' · ') || 'None'}</div></div>
    </div>
    <section class="card"><div class="card-head"><div><h2>Work order history</h2><p class="sub">Newest first. Open jobs are on top.</p></div></div>
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Request</th><th>Who</th><th class="r">Days to fix</th><th class="r">Cost</th><th>Invoice</th></tr></thead><tbody>
      ${[...s.open, ...s.closed].map(j => `<tr><td class="mono">${fmtDate(j.created)}</td><td>${esc(j.title)}<div class="muted" style="font-size:12.5px">${catName(j.cat)} · <span class="mono">${j.id}</span></div></td>
        <td><div class="who">${avatar(j.who)}<span>${whoName(j.who)}</span></div></td>
        <td class="r">${j.closed ? ((j.closed - j.created) / DAY).toFixed(1) : `<span class="flag">open ${fmtAge(daysAgo(j.created))}</span>`}</td><td class="r">${j.closed ? money(j.cost) : '—'}</td>
        <td>${j.invoice && j.closed ? `<a class="attach" href="#" onclick="return false">${icon('file')}${j.invoice}</a>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No work orders.</td></tr>'}
      </tbody></table></div></section></div>`;
}

/* ---------- 2. Spend by building ---------- */
const PACE = 16 / 30;
function tabSpend() {
  const ids = scopeIds(), mtd = ids.reduce((s, id) => s + B(id).mtd, 0), bud = ids.reduce((s, id) => s + state.budgets[id], 0);
  return head('Spend by building', `November maintenance spend against each building’s monthly budget.`) + `<div class="view-body">
    <div class="grid-3">
      <div class="stat"><div class="label">Spent, Nov 1–16</div><div class="value">${money(mtd)}</div><div class="delta">of ${money(bud)} budgeted</div></div>
      <div class="stat"><div class="label">Even pace by today</div><div class="value">${money(bud * PACE)}</div><div class="delta">${pct(PACE)} of the month</div></div>
      <div class="stat ${ids.some(id => B(id).mtd / state.budgets[id] > PACE + .25) ? 'alert' : ''}"><div class="label">Ahead of pace</div><div class="value">${ids.filter(id => B(id).mtd / state.budgets[id] > PACE + .1).length}</div><div class="delta">buildings</div></div>
    </div>
    <section class="card"><div class="card-head"><div><h2>November spend by building</h2><p class="sub">Nov 1–16. The marker shows where spend would be at an even pace (${pct(PACE)} of the month).${state.portal === 'pm' ? ' Click the pencil to change a budget.' : ''}</p></div></div>
      <div class="card-body" style="display:flex;flex-direction:column;gap:18px">${ids.map(id => {
        const b = B(id), budget = state.budgets[id], used = b.mtd / budget, tone = used > PACE + .25 ? 'danger' : used > PACE + .1 ? 'warn' : '';
        const chip = tone === 'danger' ? '<span class="chip danger">Well ahead of pace</span>' : tone === 'warn' ? '<span class="chip warn">Ahead of pace</span>' : '<span class="chip ok">On pace</span>';
        const editing = state.editBudget === id;
        return `<div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><button class="linkish" data-gomoney="${id}"><b>${b.short}</b></button>${chip}
          <span class="muted num" style="margin-left:auto;font-size:14px;display:flex;gap:6px;align-items:center">${money(b.mtd)} of ${editing ? `<input class="input input-num" type="number" step="100" min="100" value="${budget}" data-budget="${id}" aria-label="Budget for ${b.short}">` : money(budget)}
          ${state.portal === 'pm' && !editing ? `<button class="btn btn-sm btn-ghost icon-only" data-editbudget="${id}" aria-label="Edit budget">${icon('pencil', 'i14')}</button>` : ''}</span></div>
          <div class="meter ${tone}" role="img" aria-label="${b.short}: ${money(b.mtd)} of ${money(budget)}"><div class="fill" style="width:${Math.min(used, 1) * 100}%"></div><div class="mark pace" style="left:${PACE * 100}%" data-tip="Even pace: ${money(budget * PACE)} by Nov 16"></div></div></div>`;
      }).join('')}</div></section></div>`;
}

/* ---------- 3. Vendors ---------- */
function vendorStats(id) {
  const js = state.jobs.filter(j => j.who === id && j.closed && inScope(j));
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(TODAY); d.setDate(1); d.setMonth(d.getMonth() - 11 + i); return d; });
  const byMonth = months.map(m => js.filter(j => { const c = new Date(j.closed); return c.getFullYear() === m.getFullYear() && c.getMonth() === m.getMonth(); }).reduce((s, j) => s + j.cost, 0));
  const committed = state.approvals.filter(a => a.vendor === id && a.status === 'approved' && inScope(a)).reduce((s, a) => s + a.amount, 0);
  return { js, total: js.reduce((s, j) => s + j.cost, 0), last30: js.filter(j => daysAgo(j.closed) <= 30).reduce((s, j) => s + j.cost, 0), months, byMonth, committed,
    blds: [...new Set(js.map(j => j.b))], avg: js.length ? js.reduce((s, j) => s + j.cost, 0) / js.length : 0 };
}
function coiChip(v) {
  const d = (new Date(v.coi).getTime() - TODAY) / DAY;
  return d < 0 ? '<span class="chip danger">COI expired</span>' : d <= 30 ? `<span class="chip warn">COI expires in ${Math.round(d)}d</span>` : `<span class="chip ok">COI to ${new Date(v.coi).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>`;
}
function approvalRow(a) {
  const lvl = approvalLevel(a), o = state.owners[B(a.b).owner];
  return `<li class="row" style="align-items:flex-start"><span class="pdot ${lvl === 'owner' ? 'p-emergency' : 'p-urgent'}" style="margin-top:8px"></span>
    <div class="row-main"><div class="row-title">${a.title}</div>
      <div class="row-meta">${bchip(a.b)}<span class="chip">${V(a.vendor)?.name ?? a.vendor}</span><span>Requested by ${a.by} · ${a.when}</span><a class="attach" href="#" onclick="return false">${icon('file')}${a.file}</a></div>
      <div class="muted" style="font-size:13.5px;margin-top:4px">${a.why}</div>
      <div class="row-meta" style="margin-top:6px"><span class="chip ${lvl === 'owner' ? 'warn' : 'info'}">Signs: ${lvl === 'owner' ? `owner · ${o.name} (opted in at ${money(o.threshold)})` : `property manager · ${MANAGER.name}`}</span></div></div>
    <div class="row-end" style="flex-direction:column;align-items:flex-end;gap:8px"><b style="font-size:20px">${money(a.amount)}</b>
      ${canSign(a) ? `<div style="display:flex;gap:6px"><button class="btn btn-sm" data-decide="${a.id}" data-v="declined">Decline</button><button class="btn btn-sm btn-accent" data-decide="${a.id}" data-v="approved">Approve</button></div>`
        : `<span class="chip">Waiting on ${lvl === 'owner' ? o.name : MANAGER.name}</span>`}
      ${state.portal === 'pm' && lvl === 'pm' ? `<button class="btn btn-sm btn-ghost" data-toowner="${a.id}">Send to owner</button>` : ''}</div></li>`;
}
function tabVendors() {
  if (state.vendor) return vendorDetail(state.vendor);
  const pending = state.approvals.filter(a => inScope(a) && a.status === 'pending').sort((a, b) => b.amount - a.amount);
  const rows = state.vendors.map(v => ({ v, s: vendorStats(v.id) })).sort((a, b) => b.s.total - a.s.total);
  const max = Math.max(1, ...rows.map(r => r.s.total)), all = rows.reduce((s, r) => s + r.s.total, 0);
  return head('Vendors', `Outside vendors working in ${scopeLabel()}, what each one costs, and the large quotes waiting for sign-off.`,
    `<button class="btn btn-accent" data-addvendor>${icon('plus', 'i14')} Add vendor</button>`) + `<div class="view-body">
    ${note(`<b>Who signs:</b> the resident manager approves up to ${money(PM_LIMIT_FROM)} in the day-to-day portal. Above that, the property manager signs here. Owners who opted in sign at or above their threshold. Approved quotes show as committed spend on the vendor.`)}
    ${state.addVendor ? addVendorForm() : ''}
    <section class="card"><div class="card-head"><div><h2>Waiting for approval</h2><p class="sub">Quotes too large for the resident manager to approve.</p></div></div>
      <div class="card-body flush">${pending.length ? `<ul class="rows">${pending.map(approvalRow).join('')}</ul>` : '<div class="empty">Nothing waiting.</div>'}</div></section>
    <div class="grid-4">
      <div class="stat"><div class="label">Vendor spend, 12 months</div><div class="value">${moneyK(all)}</div><div class="delta">${rows.filter(r => r.s.total).length} active vendors</div></div>
      <div class="stat"><div class="label">Last 30 days</div><div class="value">${moneyK(rows.reduce((s, r) => s + r.s.last30, 0))}</div><div class="delta">invoiced</div></div>
      <div class="stat"><div class="label">Committed</div><div class="value">${moneyK(rows.reduce((s, r) => s + r.s.committed, 0))}</div><div class="delta">approved, not yet invoiced</div></div>
      <div class="stat ${state.vendors.some(v => (new Date(v.coi) - TODAY) / DAY <= 30) ? 'alert' : ''}"><div class="label">Insurance to chase</div><div class="value">${state.vendors.filter(v => (new Date(v.coi) - TODAY) / DAY <= 30).length}</div><div class="delta">COI expired or expiring in 30 days</div></div>
    </div>
    <section class="card"><div class="card-head"><div><h2>All vendors</h2><p class="sub">Sorted by spend over 12 months. Click a vendor for its spend history and invoices.</p></div></div>
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Vendor</th><th>Spend, 12 months</th><th class="r">Last 30 days</th><th class="r">Jobs</th><th class="r">Avg. per job</th><th class="r">Committed</th><th>Insurance</th></tr></thead><tbody>
      ${rows.map(({ v, s }) => `<tr class="clickable" data-vendor="${v.id}" tabindex="0" role="button"><td><div class="who">${avatar(v.id)}<div><div style="font-weight:500">${v.name}</div><div class="muted" style="font-size:12.5px">${v.trade} · ${s.blds.length} building${s.blds.length === 1 ? '' : 's'}</div></div></div></td>
        <td><div class="inbar" style="justify-content:flex-start"><span class="track" style="width:120px"><i style="width:${s.total / max * 100}%"></i></span><span>${money(s.total)}</span></div></td>
        <td class="r">${money(s.last30)}</td><td class="r">${s.js.length}</td><td class="r">${s.js.length ? money(s.avg) : '—'}</td><td class="r">${s.committed ? money(s.committed) : '—'}</td><td>${coiChip(v)}</td></tr>`).join('')}
      </tbody></table></div></section></div>`;
}
function addVendorForm() {
  return `<section class="card add-vendor"><form id="vendorForm" class="card-body">
    <h2 style="margin:0 0 12px;font-family:var(--font-display);font-size:18px">Add a vendor</h2>
    <div class="form-grid">
      <label>Company name<input class="input" name="name" required placeholder="e.g. Hudson Valley Roofing"></label>
      <label>Trade<select class="select" name="trade">${[...new Set([...CATS.map(c => c.name), 'Elevators', 'Roofing', 'Painting', 'General contractor'])].map(t => `<option>${t}</option>`).join('')}</select></label>
      <label>Contact<input class="input" name="contact" placeholder="Name"></label>
      <label>Phone<input class="input" name="phone" placeholder="(212) 555-0100"></label>
      <label>Email<input class="input" name="email" type="email" placeholder="office@vendor.com"></label>
      <label>Rate<input class="input" name="rate" placeholder="$125/hr"></label>
      <label>Insurance (COI) expires<input class="input" name="coi" type="date" required></label>
    </div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button type="button" class="btn" data-addvendor>Cancel</button><button class="btn btn-accent" type="submit">Add vendor</button></div>
  </form></section>`;
}
function vendorDetail(id) {
  const v = V(id), s = vendorStats(id), apprs = state.approvals.filter(a => a.vendor === id && inScope(a));
  return head(v.name, `${v.trade} · ${v.contact} · ${v.phone} · ${v.email}`, `<button class="btn btn-sm" data-vendorback>${icon('back', 'i14')} All vendors</button>`) + `<div class="view-body">
    <div class="grid-4">
      <div class="stat"><div class="label">Spend, 12 months</div><div class="value">${money(s.total)}</div><div class="delta">${s.js.length} jobs in ${scopeLabel()}</div></div>
      <div class="stat"><div class="label">Average per job</div><div class="value">${s.js.length ? money(s.avg) : '—'}</div><div class="delta">${v.rate}</div></div>
      <div class="stat"><div class="label">Committed</div><div class="value">${money(s.committed)}</div><div class="delta">approved quotes</div></div>
      <div class="stat"><div class="label">Insurance</div><div class="value" style="font-size:18px;margin-top:10px">${coiChip(v)}</div><div class="delta">${v.coi}</div></div>
    </div>
    <section class="card"><div class="card-head"><div><h2>Spend history</h2><p class="sub">Invoiced per month, last 12 months.</p></div></div>
      <div class="card-body"><div data-chart="vendorMonths" data-v="${id}" style="height:200px"></div></div></section>
    ${apprs.length ? `<section class="card"><div class="card-head"><div><h2>Quotes</h2></div></div><div class="card-body flush"><ul class="rows">${apprs.map(a => a.status === 'pending' ? approvalRow(a)
      : `<li class="row"><div class="row-main"><div class="row-title">${a.title}</div><div class="row-meta">${bchip(a.b)}<span class="chip ${a.status === 'approved' ? 'ok' : ''}">${a.status === 'approved' ? 'Approved' : 'Declined'} by ${a.decidedBy}</span></div></div><b>${money(a.amount)}</b></li>`).join('')}</ul></div></section>` : ''}
    <section class="card"><div class="card-head"><div><h2>Invoices</h2><p class="sub">Every job this vendor closed, with its invoice.</p></div></div>
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Closed</th><th>Job</th><th>Building</th><th class="r">Amount</th><th>Invoice</th></tr></thead><tbody>
      ${s.js.slice().sort((a, b) => b.closed - a.closed).slice(0, 25).map(j => `<tr><td class="mono">${fmtDate(j.closed)}</td><td>${esc(j.title)} <span class="muted">· ${j.unit}</span></td><td>${B(j.b).short}</td><td class="r">${money(j.cost)}</td><td><a class="attach" href="#" onclick="return false">${icon('file')}${j.invoice}</a></td></tr>`).join('') || '<tr><td colspan="5" class="empty">No invoices yet.</td></tr>'}
      </tbody></table>${s.js.length > 25 ? `<p class="foot-note" style="margin-top:10px">Showing the latest 25 of ${s.js.length}.</p>` : ''}</div></section></div>`;
}

/* ---------- 4. 311 / HPD priority ---------- */
const TIERS = { 1: ['Critical', 'danger', 'Heat, or a Class C with its clock under 24 hours or no work order'], 2: ['High', 'warn', 'Class C, open 311 complaints with no work order, Class B without a work order or due this week'], 3: ['Medium', 'neutral', 'Class B with a work order, 311 complaints whose work order is still open'], 4: ['Low', 'neutral', 'Class A, and 311 complaints already fixed'] };
function tabPriority() {
  const items = priorityItems();
  const synced = items.filter(x => (x.v || x.c).wo).length;
  const row = x => {
    const src = x.kind === 'hpd' ? x.v : x.c, job = src.wo && state.jobs.find(j => j.id === src.wo);
    const when = x.kind === 'hpd' ? (() => { const c = countdown(x.v.dueH, x.v.heat); return `<span class="countdown ${c.tone}">${c.text}</span>`; })() : `<span class="countdown ok">filed ${fmtAge(x.c.ageD)} ago</span>`;
    const sync = src.wo ? `<span class="chip ok">${icon('sync', 'i12')} ${src.wo} · ${job ? jobStatus(job) : 'synced'}</span>`
      : state.portal === 'pm' ? `<button class="btn btn-sm btn-accent" data-createwo="${x.kind}|${x.b}|${attr(x.kind === 'hpd' ? x.v.title : x.c.type)}|${attr(src.where)}">Create work order</button>` : '<span class="chip danger">No work order yet</span>';
    return `<li class="row"><span class="${x.kind === 'hpd' ? `vclass ${x.v.cls}` : 'vclass c311'}">${x.kind === 'hpd' ? x.v.cls : '311'}</span>
      <div class="row-main"><div class="row-title">${x.kind === 'hpd' ? x.v.title : x.c.type.charAt(0) + x.c.type.slice(1).toLowerCase()}</div>
        <div class="row-meta">${bchip(x.b)}<span class="chip">${src.where}</span><span>${x.kind === 'hpd' ? `HPD Class ${x.v.cls} · issued ${x.v.issued}` : `311 complaint · ${x.c.when}`}</span>${x.v?.heat ? '<span class="chip danger">Heat: correct immediately</span>' : x.v?.rule ? `<span class="chip round">${x.v.rule}</span>` : ''}</div>
        ${x.c?.note && !x.c.wo ? `<div class="muted" style="font-size:13px;margin-top:3px">${x.c.note}</div>` : ''}</div>
      <div class="row-end">${sync}${when}</div></li>`;
  };
  return head('311 / HPD priority', `Every open HPD violation and 311 complaint in ${scopeLabel()}, synced to the work order fixing it and ranked by risk.`,
    `<span class="chip round">NYC Open Data · last sync ${state.lastSync}</span><button class="btn btn-sm" data-sync>${icon('sync', 'i14')} Sync now</button>`) + `<div class="view-body">
    ${note('<b>Research (10/12):</b> HPD issued 288,075 Class C violations in FY2025, and a 311 complaint can lead to an inspection and then a violation. Lucas matches each record to the work order fixing it, so the list shows what is covered and what nobody is working on.')}
    <div class="grid-4">
      <div class="stat ${items.some(x => x.tier === 1) ? 'alert' : ''}"><div class="label">Critical</div><div class="value">${items.filter(x => x.tier === 1).length}</div><div class="delta">act today</div></div>
      <div class="stat"><div class="label">High</div><div class="value">${items.filter(x => x.tier === 2).length}</div><div class="delta">this week</div></div>
      <div class="stat"><div class="label">Synced to a work order</div><div class="value">${synced} <small>of ${items.length}</small></div><div class="delta">${pct(synced / Math.max(1, items.length))} covered</div></div>
      <div class="stat ${items.length - synced ? 'alert' : ''}"><div class="label">No work order</div><div class="value">${items.length - synced}</div><div class="delta">${state.portal === 'pm' ? 'create one from the row' : 'your PM has been notified'}</div></div>
    </div>
    <section class="card">${[1, 2, 3, 4].map(t => { const g = items.filter(x => x.tier === t); return g.length ? `<div class="band ${TIERS[t][1]}" ${t === 1 || !items.some(x => x.tier < t) ? 'style="border-top:0"' : ''} title="${attr(TIERS[t][2])}">${TIERS[t][0]} <span class="mono">${g.length}</span><span class="band-why">${TIERS[t][2]}</span></div><ul class="rows">${g.map(row).join('')}</ul>` : ''; }).join('') || '<div class="empty">Nothing open.</div>'}</section>
  </div>`;
}

/* ---------- 5. Where the time goes ---------- */
const STAGES = ['Created → assigned', 'Assigned → started', 'Started → completed'];
function stageRows(fromD, toD) {
  const js = state.jobs.filter(j => inScope(j) && j.closed && daysAgo(j.closed) <= fromD && daysAgo(j.closed) > toD);
  const groups = state.timeBy === 'category' ? CATS.map(c => [c.name, js.filter(j => j.cat === c.id)])
    : [['In-house crew', js.filter(j => PEOPLE[j.who])], ...state.vendors.map(v => [v.name, js.filter(j => j.who === v.id)])];
  return groups.filter(([, g]) => g.length >= 3).map(([label, g]) => { const parts = [0, 1, 2].map(i => median(g.map(j => j.stages[i]))); return { label, parts, total: parts[0] + parts[1] + parts[2], n: g.length }; }).sort((a, b) => b.total - a.total);
}
function tabTime() {
  const rows = stageRows(90, 0);
  const js = state.jobs.filter(j => inScope(j) && j.closed && daysAgo(j.closed) <= 90), prev = state.jobs.filter(j => inScope(j) && j.closed && daysAgo(j.closed) > 90 && daysAgo(j.closed) <= 180);
  const share = rows.reduce((s, r) => s + r.parts[1], 0) / Math.max(1, rows.reduce((s, r) => s + r.total, 0));
  return `<div class="view-body">
    <div class="grid-3">${STAGES.map((s, i) => { const now = median(js.map(j => j.stages[i])), was = median(prev.map(j => j.stages[i])), up = now > was;
      return `<div class="stat"><div class="label">${s}</div><div class="value">${fmtDur(now)}</div><div class="delta"><span class="${up ? 'up-bad' : 'down-good'}">${up ? '↑' : '↓'} ${fmtDur(Math.abs(now - was))}</span> vs. prior 90 days</div></div>`; }).join('')}</div>
    <section class="card"><div class="card-head"><div><h2>Where the time goes</h2><p class="sub">Created → assigned → started → completed, median hours. Last 90 days in ${scopeLabel()}. Sorted slowest first.</p></div>
      <div class="card-head-right"><div class="seg" role="group" aria-label="Split by"><button data-timeby="category" aria-pressed="${state.timeBy === 'category'}">By category</button><button data-timeby="who" aria-pressed="${state.timeBy === 'who'}">Crew and vendors</button></div></div></div>
      ${note('<b>Why (11/12):</b> Property Meld found delays tend to come after assignment, not before, and links slow creation-to-assignment to lease churn. Splitting by stage tells a manager whether to fix intake, scheduling or the work itself.')}
      <div class="card-body"><p class="insight">${pct(share)} of the time is spent between assigned and started. ${rows[0] ? `${rows[0].label} is slowest at ${fmtDur(rows[0].total)}.` : ''}</p>
        <div data-chart="stages"></div><div class="legend">${STAGES.map((s, i) => `<span><i style="background:var(--seq-${i + 1})"></i>${s}</span>`).join('')}</div></div></section></div>`;
}

/* ---------- 6. Where the money went ---------- */
function moneyData() {
  const js = state.jobs.filter(j => inScope(j) && j.closed);
  const last = js.filter(j => daysAgo(j.closed) <= 30);
  const cats = CATS.map(c => ({ label: c.name, value: last.filter(j => j.cat === c.id).reduce((s, j) => s + j.cost, 0), tick: js.filter(j => j.cat === c.id).reduce((s, j) => s + j.cost, 0) / 12 })).sort((a, b) => b.value - a.value);
  const units = scopeIds().reduce((s, id) => s + B(id).units, 0), rent = scopeIds().reduce((s, id) => s + B(id).units * B(id).rent, 0);
  const total = cats.reduce((s, c) => s + c.value, 0);
  return { cats, total, units, rent, top: last.slice().sort((a, b) => b.cost - a.cost).slice(0, 5) };
}
function tabMoney() {
  const d = moneyData();
  return `<div class="view-body">
    <section class="card"><div class="card-head"><div><h2>Where the maintenance money went</h2><p class="sub">${money(d.total)} over 30 days in ${scopeLabel()}, ${money(d.total / d.units)} per unit. Every job has its invoice attached.</p></div></div>
      ${note('<b>Why (10/12):</b> rents on stabilized units are frozen at 0% through Sep 2027, so cost is the lever left. Maintenance is the largest controllable cost (18.5% of operating costs, up 6.0% last year). 34% of owners left a manager over lack of transparency, so every line carries its receipt.')}
      <div class="card-body split">
        <div><p class="subhead">By category</p><div data-chart="money"></div><div class="legend"><span><i style="background:var(--accent)"></i>Last 30 days</span><span><i class="tick"></i>12-month monthly average</span></div></div>
        <div><p class="subhead">Spend as a share of rent</p>
          <div style="display:flex;align-items:baseline;gap:8px"><span style="font-size:28px;font-weight:600;letter-spacing:-.02em">${pct(d.total / d.rent, 1)}</span><span class="muted">of ${money(d.rent)} monthly rent roll</span></div>
          ${rentMeter(d.total / d.rent)}
          <p class="foot-note" style="margin-top:6px">Rent roll entered Oct 2. The 12% line is an unverified industry rule of thumb, shown for reference only.</p>
          <p class="subhead" style="margin-top:22px">Five biggest jobs</p>
          <ul class="rows" style="border:1px solid var(--divider);border-radius:10px">${d.top.map(j => `<li class="row" style="padding:10px 12px"><div class="row-main"><div class="row-title" style="font-size:14px">${esc(j.title)}</div>
            <div class="row-meta"><span class="chip">${/^\d/.test(j.unit) ? 'Apt ' + j.unit : j.unit}</span>${state.scope === 'all' ? `<span>${B(j.b).short}</span>` : ''}<span>${whoName(j.who)}</span></div></div>
            <div class="row-end" style="flex-direction:column;align-items:flex-end;gap:4px"><b class="num">${money(j.cost)}</b>${j.invoice ? `<a class="attach" href="#" onclick="return false">${icon('file')}${j.invoice}</a>` : '<span class="attach">Parts receipt.jpg</span>'}</div></li>`).join('')}</ul></div>
      </div></section></div>`;
}

/* ---------- 7. Violations & compliance ---------- */
function tabViolations() {
  const vs = state.violations.filter(inScope).sort((a, b) => (a.heat ? -1 : a.dueH) - (b.heat ? -1 : b.dueH));
  const c = { A: vs.filter(v => v.cls === 'A').length, B: vs.filter(v => v.cls === 'B').length, C: vs.filter(v => v.cls === 'C').length };
  const cv = vs.find(v => v.cls === 'C');
  return `<div class="view-body">
    <section class="card"><div class="card-head"><div><h2>Violations and compliance</h2><p class="sub">Open HPD and DOB violations in ${scopeLabel()}${state.scope !== 'all' && B(state.scope).bbl ? ` (BBL ${B(state.scope).bbl})` : ''}, matched to the work orders fixing them.</p></div>
      <div class="card-head-right"><span class="tag-v">V1.5</span><span class="chip round">NYC Open Data · as of Nov 15, 2026</span></div></div>
      ${note('<b>Why (10/12):</b> HPD issued 288,075 Class C violations in FY2025, and over 70% of active Class C violations have been open more than a year. Unpaid emergency repair charges become tax liens. These are public records buyers and lenders can see. Only 1 of 25 products tracks them, as a separate tool.')}
      <div class="card-body">
        <div class="grid-3"><div class="counter C"><span class="n">${c.C}</span><span class="l">Class C · immediately hazardous</span></div><div class="counter B"><span class="n">${c.B}</span><span class="l">Class B · hazardous</span></div><div class="counter"><span class="n">${c.A}</span><span class="l">Class A · non-hazardous</span></div></div>
        <div class="split" style="margin-top:20px">
          <div><p class="subhead">Cure deadlines</p><ul class="rows" style="border:1px solid var(--divider);border-radius:10px">${vs.map(v => { const cd = countdown(v.dueH, v.heat); const job = v.wo && state.jobs.find(j => j.id === v.wo);
            return `<li class="row" style="padding:10px 12px"><span class="vclass ${v.cls}">${v.cls}</span><div class="row-main"><div class="row-title" style="font-size:14px">${v.title}</div>
              <div class="row-meta">${state.scope === 'all' ? bchip(v.b) : ''}<span class="chip">${/^\d/.test(v.where) ? 'Apt ' + v.where : v.where}</span><span>Issued ${v.issued}</span>${v.wo ? `<span class="chip ok">${v.wo} · ${job ? jobStatus(job) : ''}</span>` : '<span class="chip danger">No work order yet</span>'}</div></div>
              <span class="countdown ${cd.tone}">${cd.text}</span></li>`; }).join('') || '<div class="empty">No open violations.</div>'}</ul></div>
          <div><p class="subhead">Exposure</p><dl class="kv">
            <dt>If ${cv ? 'the Class C is' : 'a Class C were'} not cured</dt><dd>$150–$1,200<br><span class="muted" style="font-size:13px">plus $150–$1,200 a day</span></dd>
            <dt>Emergency Repair Program charges, 2026</dt><dd>$0</dd>
            <dt>Violations without a work order</dt><dd><span class="flag">${vs.filter(v => !v.wo).length}</span></dd></dl>
            <p class="subhead" style="margin-top:22px">Next required filings</p><dl class="kv">${FILINGS.map(([t, d]) => `<dt>${t}</dt><dd class="mono">${d}</dd>`).join('')}</dl></div>
        </div></div></section></div>`;
}

/* ---------- 8. Repeat-repair hot spots ---------- */
function hotspots() {
  const js = state.jobs.filter(j => inScope(j) && daysAgo(j.created) <= 90 && !OPS_ONLY.test(j.title)), m = {};
  js.forEach(j => { const k = j.b + '|' + j.unit + '|' + j.cat + '|' + j.title.replace(/,? again$/i, ''); (m[k] = m[k] || []).push(j); });
  return Object.entries(m).filter(([, g]) => g.length >= 3).map(([k, g]) => {
    const [b, unit, cat, what] = k.split('|'), open = g.filter(j => !j.closed), appr = state.approvals.find(a => a.b === b && a.status === 'pending' && (a.title.toLowerCase().includes(unit.toLowerCase()) || (unit === 'Basement' && cat === 'heat' && /boiler/i.test(a.title)) || (unit === 'Elevator 2' && /elevator 2/i.test(a.title)) || (unit === '10C' && /riser/i.test(a.title))));
    const viol = state.violations.find(v => v.b === b && v.where === unit && g.some(j => j.id === v.wo));
    return { b, unit, cat, what, n: g.length, spent: g.reduce((s, j) => s + (j.closed ? j.cost : 0), 0), hint: appr ? `${appr.title}: ${money(appr.amount)} quote waiting for approval` : viol ? `Now an HPD Class ${viol.cls} violation` : open.length ? `${open.length} still open` : `Last fixed ${fmtDate(Math.max(...g.map(j => j.closed || 0)))}` };
  }).sort((a, b) => b.spent - a.spent);
}
function tabHotspots() {
  const hs = hotspots();
  return `<div class="view-body">
    <section class="card"><div class="card-head"><div><h2>Repeat-repair hot spots</h2><p class="sub">Three or more requests of the same kind in 90 days, in ${scopeLabel()}. Usually where a replacement beats another patch. Click a row for the unit’s history.</p></div></div>
      ${note('<b>Why (10/12):</b> repeated patching of the same pipe or boiler is the clearest capital signal, and owners make capital decisions. 17% of prewar units report 3+ housing problems vs. 7.7% in newer stock (CHPC).')}
      <div class="card-body"><table class="tbl"><thead><tr><th>Where</th><th class="r">Requests</th><th class="r">Spent</th></tr></thead><tbody>
      ${hs.map(h => `<tr class="clickable" data-unit="${h.b}|${attr(h.unit)}" tabindex="0" role="button"><td><div style="font-weight:500">${/^\d/.test(h.unit) ? 'Apt ' + h.unit : h.unit}${state.scope === 'all' ? ` <span class="muted">· ${B(h.b).short}</span>` : ''}</div><div class="muted" style="font-size:13px">${catName(h.cat)} · “${esc(h.what)}” · ${h.hint}</div></td><td class="r mono">${h.n}</td><td class="r">${money(h.spent)}</td></tr>`).join('') || '<tr><td colspan="3" class="empty">No repeats in 90 days.</td></tr>'}
      </tbody></table></div></section></div>`;
}

/* ---------- 9. 311 vs Lucas requests ---------- */
function tab311() {
  const cs = state.complaints.filter(inScope), matched = cs.filter(c => c.wo), un = cs.filter(c => !c.wo);
  return `<div class="view-body">
    <section class="card"><div class="card-head"><div><h2>311 complaints vs. Lucas requests</h2><p class="sub">HPD complaints against ${scopeLabel()} in the last 30 days, and whether the tenant also told you.</p></div><div class="card-head-right"><span class="tag-v">V1.5</span></div></div>
      ${note('<b>Why (9/12):</b> a 311 complaint can lead to an inspection, and an inspection to a violation. A complaint with no matching Lucas request means a tenant went around the building, the earliest warning there is.')}
      <div class="card-body">
        <div class="ratio"><span class="big">${matched.length} of ${cs.length}</span><span class="muted">complaints matched a Lucas request</span></div>
        <div class="dotrow">${'<i class="m"></i>'.repeat(matched.length)}${'<i class="u"></i>'.repeat(un.length)}</div>
        <div class="legend"><span><i style="background:var(--success);border-radius:50%"></i>Matched</span><span><i style="box-shadow:inset 0 0 0 2px var(--danger);border-radius:50%"></i>No Lucas request</span></div>
        <p class="subhead" style="margin-top:18px">Went straight to the city</p>
        <ul class="rows">${un.map(u => `<li class="row" style="padding:10px 0"><div class="row-main"><div class="row-title mono" style="font-size:13px;font-weight:600">${u.type}</div>
          <div class="row-meta">${state.scope === 'all' ? bchip(u.b) : ''}<span class="chip">${/^\d/.test(u.where) ? 'Apt ' + u.where : u.where}</span><span>${u.when}</span></div><div class="muted" style="font-size:13px">${u.note ?? ''}</div></div></li>`).join('') || '<div class="empty" style="padding:12px 0">Every complaint matched a request.</div>'}</ul>
      </div></section></div>`;
}

/* ================= figures & charts ================= */
function rentMeter(share) {
  const max = 0.15, tone = share >= 0.12 ? 'danger' : share >= 0.09 ? 'warn' : '';
  return `<div style="margin-top:10px"><div class="meter ${tone}" role="img" aria-label="${pct(share, 1)} of rent; reference line at 12%"><div class="fill" style="width:${Math.min(share / max, 1) * 100}%"></div><div class="mark" style="left:80%" data-tip="12% of rent: Property Meld says owner churn rises past this. No study cited."></div></div>
    <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-top:6px"><span>0%</span><span style="margin-left:auto;margin-right:calc(20% - 14px)">12% ref.</span><span>15%</span></div></div>`;
}
function hBars(el, rows, { labelW = 130, valFmt, tipFmt, tick, xMax, stacked, ticks: tickList }) {
  const W = el.clientWidth, rowH = 34, barH = 14, m = { t: 6, r: 64, b: 22 };
  const lw = Math.min(labelW, W * .38), iw = W - lw - m.r, H = m.t + rows.length * rowH + m.b, x = v => lw + (v / xMax) * iw;
  let s = `<svg class="chart" width="${W}" height="${H}">`;
  (tickList || niceTicks(xMax)).forEach(t => { s += `<line class="grid" x1="${x(t)}" x2="${x(t)}" y1="${m.t}" y2="${H - m.b}"/><text x="${x(t)}" y="${H - 6}" text-anchor="middle">${valFmt(t, true)}</text>`; });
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
const niceMax = v => { const t = niceTicks(Math.max(1, v) * 1.08); return t[t.length - 1] >= v * 1.08 ? t[t.length - 1] : t[t.length - 1] + (t[1] - t[0]); };
function columns(el, labels, values) {
  const W = el.clientWidth, H = el.clientHeight || 200, m = { l: 44, r: 8, t: 14, b: 22 }, max = niceMax(Math.max(...values, 1)), iw = W - m.l - m.r, ih = H - m.t - m.b;
  const bw = Math.min(24, iw / labels.length - 6), x = i => m.l + (i + .5) * iw / labels.length, y = v => m.t + ih - v / max * ih;
  let s = `<svg class="chart" width="${W}" height="${H}">`;
  niceTicks(max).forEach(t => { s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/><text x="${m.l - 6}" y="${y(t) + 4}" text-anchor="end">${t >= 1000 ? '$' + t / 1000 + 'K' : '$' + t}</text>`; });
  values.forEach((v, i) => {
    const h = Math.max(0, y(0) - y(v)), r = Math.min(4, bw / 2, h);
    s += `<g class="mark">${h ? `<path d="M${x(i) - bw / 2} ${y(0)}V${y(v) + r}Q${x(i) - bw / 2} ${y(v)} ${x(i) - bw / 2 + r} ${y(v)}H${x(i) + bw / 2 - r}Q${x(i) + bw / 2} ${y(v)} ${x(i) + bw / 2} ${y(v) + r}V${y(0)}Z" fill="var(--accent)"/>` : ''}
      <text x="${x(i)}" y="${H - 6}" text-anchor="middle">${labels[i]}</text><rect class="hit" x="${x(i) - iw / labels.length / 2}" y="${m.t}" width="${iw / labels.length}" height="${ih}" data-tip="${attr(`<b>${labels[i]}</b><br>${money(v)} invoiced`)}"/></g>`;
  });
  el.innerHTML = s + '</svg>';
}
function drawCharts() {
  const st = $('[data-chart="stages"]');
  if (st) { const rows = stageRows(90, 0), days = Math.max(1, Math.ceil(Math.max(...rows.map(r => r.total), 1) / 24));
    hBars(st, rows, { stacked: true, labelW: 160, xMax: days * 24, ticks: Array.from({ length: days + 1 }, (_, i) => i * 24), valFmt: (v, axis) => axis ? (v / 24) + 'd' : fmtDur(v),
      tipFmt: r => `<b>${r.label}</b> · ${r.n} jobs<br>${STAGES.map((s, i) => `${s}: ${fmtDur(r.parts[i])}`).join('<br>')}<br>Total: ${fmtDur(r.total)}` }); }
  const mo = $('[data-chart="money"]');
  if (mo) { const d = moneyData(); hBars(mo, d.cats, { xMax: niceMax(Math.max(...d.cats.map(c => Math.max(c.value, c.tick)))), tick: true, valFmt: (v, axis) => axis ? (v >= 1000 ? '$' + +(v / 1000).toFixed(1) + 'K' : '$' + v) : money(v),
    tipFmt: r => `<b>${r.label}</b><br>Last 30 days: ${money(r.value)}<br>12-month avg: ${money(r.tick)}<br>${r.value >= r.tick ? '+' : ''}${pct((r.value - r.tick) / Math.max(1, r.tick))} vs. average` }); }
  const vm = $('[data-chart="vendorMonths"]');
  if (vm) { const s = vendorStats(vm.dataset.v); columns(vm, s.months.map(m => m.toLocaleDateString('en-US', { month: 'short' })), s.byMonth); }
}

/* ================= render & events ================= */
const TABS = { units: tabUnits, spend: tabSpend, vendors: tabVendors, priority: tabPriority, time: tabTime, money: tabMoney, violations: tabViolations, hotspots: tabHotspots, c311: tab311 };
function render() {
  if (window.LUCAS_PORTAL) $('.role-switch').hidden = true;
  $$('.role-switch button').forEach(b => b.setAttribute('aria-pressed', b.dataset.role === state.portal));
  document.body.classList.toggle('show-notes', state.notes);
  $('#toggleNotes').setAttribute('aria-pressed', state.notes);
  if (!allowed().includes(state.scope)) state.scope = 'all';
  renderNav();
  $('#views').innerHTML = state.tab ? `<div class="view active">${TABS[state.tab]()}</div>` : '<div class="blank" aria-label="Choose a tab"></div>';
  drawCharts();
  const t = $('#toast');
  if (state.toast) { t.textContent = state.toast; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3200); state.toast = null; }
}
function applyTheme() { document.documentElement.dataset.theme = (state.theme ? state.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'; }
function openUnit(key) { const [b, ...u] = key.split('|'); state.unit = [b, u.join('|')]; state.tab = 'units'; render(); $('.window').scrollIntoView({ block: 'start' }); }

document.addEventListener('click', e => {
  const row = e.target.closest('[data-unit], [data-vendor]');
  const b = e.target.closest('button');
  if (!b && row) { if (row.dataset.unit) openUnit(row.dataset.unit); else { state.vendor = row.dataset.vendor; render(); } return; }
  if (!b) return; const d = b.dataset;
  if (d.role) { state.portal = d.role; store.set('portal', d.role); state.scope = 'all'; state.unit = null; state.vendor = null; render(); return; }
  if (b.id === 'toggleNotes') { state.notes = !state.notes; store.set('notes', state.notes); render(); return; }
  if (b.id === 'toggleTheme') { state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', state.theme); applyTheme(); drawCharts(); return; }
  if (b.id === 'home') { state.tab = null; render(); return; }
  if (d.tab) { state.tab = d.tab; state.unit = null; state.vendor = null; render(); if (d.tab === 'units') $('#unitq')?.focus(); return; }
  if ('unitback' in d) { state.unit = null; render(); return; }
  if ('vendorback' in d) { state.vendor = null; render(); return; }
  if (d.gomoney) { state.scope = d.gomoney; state.tab = 'money'; render(); return; }
  if (d.editbudget) { state.editBudget = d.editbudget; render(); $(`[data-budget="${d.editbudget}"]`)?.focus(); return; }
  if ('addvendor' in d) { state.addVendor = !state.addVendor; render(); if (state.addVendor) $('#vendorForm input')?.focus(); return; }
  if (d.timeby) { state.timeBy = d.timeby; render(); return; }
  if (d.decide) {
    const a = state.approvals.find(x => x.id === d.decide); a.status = d.v; a.decidedBy = state.portal === 'owner' ? state.owners[B(a.b).owner].name : MANAGER.name;
    state.toast = `${d.v === 'approved' ? 'Approved' : 'Declined'}: ${a.title}, ${money(a.amount)}.${d.v === 'approved' ? ` Now committed spend on ${V(a.vendor).name}.` : ''}`; render(); return;
  }
  if (d.toowner) { const a = state.approvals.find(x => x.id === d.toowner); a.toOwner = true; state.toast = `Sent to ${state.owners[B(a.b).owner].name} to sign.`; render(); return; }
  if ('sync' in d) {
    state.lastSync = 'just now';
    if (!state.synced) { state.synced = true; state.complaints.unshift({ b: 'lucas', type: 'HEAT/HOT WATER', where: '14C', when: 'Mon, Nov 16 · 8:55 am', ageD: 0.03, wo: null, note: 'New since the last sync' }); state.toast = 'Synced. 1 new 311 complaint at 301 W 45th St.'; }
    else state.toast = 'Synced. Nothing new.';
    render(); return;
  }
  if (d.createwo) {
    const [kind, bid, what, where] = d.createwo.split('|'), id = 'WO-' + state.nextWo++;
    const title = kind === 'hpd' ? what : what.charAt(0) + what.slice(1).toLowerCase();
    state.jobs.unshift({ id, b: bid, unit: where, cat: /HEAT/.test(what) ? 'heat' : /LEAK|PLUMB/.test(what) ? 'plumb' : 'doors', title, prio: 'urgent', who: B(bid).crew[0], created: TODAY, stages: [0, 0, 0], closed: null, cost: 0 });
    if (kind === 'hpd') state.violations.find(v => v.b === bid && v.title === what && v.where === where).wo = id;
    else state.complaints.filter(c => c.b === bid && c.type === what && c.where === where).forEach(c => { c.wo = id; });
    state.toast = `${id} created and synced. It’s in the resident manager’s queue.`; render(); return;
  }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-unit], [data-vendor]')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('input', e => {
  if (e.target.id === 'unitq') { state.q = e.target.value; const pos = e.target.selectionStart; render(); const el = $('#unitq'); el.focus(); el.setSelectionRange(pos, pos); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'scope') { state.scope = t.value; state.unit = null; render(); return; }
  if (d.budget) { state.budgets[d.budget] = Math.max(100, +t.value || 0); state.editBudget = null; render(); return; }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'vendorForm') return; e.preventDefault();
  const f = new FormData(e.target), name = f.get('name').trim(); if (!name) return;
  const id = 'v' + Date.now().toString(36);
  state.vendors.push({ id, name, trade: f.get('trade'), contact: f.get('contact') || '—', phone: f.get('phone') || '—', email: f.get('email') || '—', rate: f.get('rate') || '—', coi: f.get('coi'), base: 0 });
  state.addVendor = false; state.toast = `${name} added. Assign it from the day-to-day portal and its invoices land here.`; render();
});
const tip = $('#tip');
document.addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]'); if (!t) return; tip.innerHTML = t.dataset.tip; tip.classList.add('on'); });
document.addEventListener('mouseout', e => { if (e.target.closest('[data-tip]') && !e.relatedTarget?.closest?.('[data-tip]')) tip.classList.remove('on'); });
document.addEventListener('mousemove', e => {
  if (!tip.classList.contains('on')) return; const r = tip.getBoundingClientRect();
  let x = e.clientX + 14, y = e.clientY + 14; if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14; if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
});
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawCharts, 120); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!state.theme) applyTheme(); });
applyTheme(); render();
