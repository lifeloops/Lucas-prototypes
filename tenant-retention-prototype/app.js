/* Tenant retention: three concepts on one model.
   Signals: repeat issues and unresolved issues from work-order history only.
   Outcome: turnover avoided, in dollars. The property manager acts; the owner sees the result. */

const store = {
  get(k, d) { try { const v = localStorage.getItem('lucas-retention:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('lucas-retention:' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};
const state = {
  concept: store.get('concept', 'D'),
  cut: 'outcome', openCut: null,
  theme: store.get('theme', null),
  a: { ...ASSUMPTIONS_DEFAULT },
  units: Object.fromEntries(UNITS.map(u => [u.unit, { status: 'open', pushed: false, checkins: [], plan: [false, false, false] }])),
  window: 'all', riskOnly: false,
  selected: '10C',
  showMath: false,
  toast: null,
};

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const moneyK = n => n >= 10000 ? '$' + (Math.round(n / 100) / 10).toLocaleString('en-US') + 'K' : money(n);
const pct = (n, d = 0) => (n * 100).toFixed(d) + '%';
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const daysUntil = d => Math.round((new Date(d) - TODAY) / 864e5);
const fmtDate = d => new Date(d + (d.length === 7 ? '-01' : '')).toLocaleDateString('en-US', { month: 'short', day: d.length === 7 ? undefined : 'numeric', year: d.length === 7 ? 'numeric' : undefined });
const U = id => UNITS.find(u => u.unit === id);
const turnover = rent => rent / 30 * state.a.vacantDays + state.a.makeReady + rent * state.a.leasingMonths;

function risk(u) {
  let s = 0;
  u.repeat.forEach(r => { s += 20 + (r.n - 3) * 8; });
  u.open.forEach(o => { s += 22 + Math.min(o.days, 30) * 0.6 + (o.hpd === 'C' ? 15 : o.hpd === 'B' ? 8 : 0); });
  s += u.reopened * 6 + u.c311 * 14;
  const d = daysUntil(u.leaseEnd);
  const w = d <= 60 ? 1.5 : d <= 120 ? 1.2 : 0.75; // a lease far out leaves time to fix it
  const score = Math.min(99, Math.round(s * w));
  return { score, level: score >= 55 ? 'High' : score >= 30 ? 'Medium' : 'Low', d };
}
function signalChips(u) {
  return [
    ...u.repeat.map(r => `<span class="chip warn">${r.cat} ×${r.n}</span>`),
    ...u.open.map(o => `<span class="chip danger">Open ${Math.round(o.days)}d${o.hpd ? ` · HPD ${o.hpd}` : ''}</span>`),
    u.reopened ? `<span class="chip">Reopened ${u.reopened}×</span>` : '',
    u.c311 ? `<span class="chip info">311 complaint</span>` : '',
  ].join('');
}
const riskPill = r => `<span class="risk ${r.level.toLowerCase()}" title="Risk score ${r.score}">${r.level}</span>`;

/* ---------- the savings model ---------- */
function ledger() {
  const sessionRenewed = UNITS.filter(u => state.units[u.unit].status === 'renewed');
  const sessionLeft = UNITS.filter(u => state.units[u.unit].status === 'leaving');
  const retained = [...RETAINED.map(([unit, rent, why, date]) => ({ unit, rent, why, date })), ...sessionRenewed.map(u => ({ unit: u.unit, rent: u.rent, why: (u.open[0]?.title ?? (u.repeat[0] ? u.repeat[0].cat + ' ×' + u.repeat[0].n : 'Issue')) + ' · fixed', date: 'Today' }))];
  const avoided = retained.reduce((s, r) => s + turnover(r.rent), 0);
  const g = Object.fromEntries(HISTORY.groups.map(x => [x.key, x]));
  const openRate = g.open.renewed / g.open.up;
  const fixedRate = g.fixed.renewed / g.fixed.up;
  const likelyKept = retained.length * (fixedRate - openRate);          // tenants who'd likely have left without the fix
  const avgCost = avoided / retained.length;
  const lostCost = [...MOVED_OUT.filter(m => m[3] === 'maintenance').map(m => turnover(m[1])), ...sessionLeft.map(u => turnover(u.rent))].reduce((s, x) => s + x, 0);
  const atRisk = UNITS.filter(u => state.units[u.unit].status === 'open' || state.units[u.unit].status === 'pushed');
  const exposure = atRisk.filter(u => risk(u).level !== 'Low').reduce((s, u) => s + turnover(u.rent), 0);
  return { retained, avoided, openRate, fixedRate, likelyKept, conservative: likelyKept * avgCost, lostCost, lostN: MOVED_OUT.filter(m => m[3] === 'maintenance').length + sessionLeft.length, atRisk, exposure,
    renewedTotal: HISTORY.groups.reduce((s, x) => s + x.renewed, 0) + sessionRenewed.length, upTotal: HISTORY.leasesUp + sessionRenewed.length + sessionLeft.length };
}
function whyLine(u) {
  return [...u.repeat.map(r => `${r.cat} ×${r.n}`), ...u.open.map(o => `${o.title.toLowerCase()}, open ${Math.round(o.days)}d`)].join(' · ') || (u.c311 ? 'Went to 311 first' : 'No open issues');
}
function fixFor(u) {
  if (u.unit === '10C') return 'Replace the C line riser section above 10C, then rebuild the ceiling';
  if (u.unit === '6B') return 'Seal entry points behind the stove and under the sink, not another bait visit';
  if (u.unit === '11G') return 'Send Citywide Boiler today and check the 11th-floor riser valve';
  if (u.unit === '15J') return 'Chase the handset part or swap in a loaner today';
  if (u.unit === '7B') return 'Restring the sash this week; it has waited 41 days';
  if (u.unit === '8D') return 'Finish the cold-water repair before the 24-hour HPD clock runs out';
  if (u.unit === '14A') return 'Confirm the new compressor is holding temperature';
  if (u.unit === '12D') return 'Fix the leak and show the tenant how to use the lobby QR code';
  if (u.unit === '3C') return 'Paint the bathroom and certify the Class A correction';
  return 'Close the open work order';
}

/* ---------- shared pieces ---------- */
function savingsStrip() {
  const L = ledger();
  return `<div class="grid-4">
    <div class="stat hero-stat"><div class="label">Turnover avoided, last 12 months</div><div class="value">${moneyK(L.avoided)}</div>
      <div class="delta">${L.retained.length} at-risk tenants renewed after a fix</div></div>
    <div class="stat"><div class="label">Renewal rate</div><div class="value">${pct(L.renewedTotal / L.upTotal)}</div><div class="delta">${L.renewedTotal} of ${L.upTotal} leases that came up</div></div>
    <div class="stat ${L.atRisk.some(u => risk(u).level === 'High') ? 'alert' : ''}"><div class="label">At risk right now</div><div class="value">${L.atRisk.filter(u => risk(u).level !== 'Low').length}</div><div class="delta">${moneyK(L.exposure)} in turnover if they leave</div></div>
    <div class="stat"><div class="label">Lost to maintenance</div><div class="value">${L.lostN}</div><div class="delta">${moneyK(L.lostCost)} turnover · issue open at lease end</div></div>
  </div>`;
}
function ownerCard(focus) {
  const L = ledger();
  const recent = UNITS.filter(u => state.units[u.unit].status === 'renewed');
  return `<section class="owner-card">
    <div class="owner-card-head"><span class="chip info">What the owner sees</span><span class="muted">Owner portal · ${BUILDING.owner} · Retention</span></div>
    <div class="owner-card-body">
      <div><div class="big">${moneyK(L.avoided)}</div><div class="muted">turnover avoided in 12 months</div></div>
      <div class="owner-lines">
        <p><b>${L.retained.length} tenants</b> with a repeat or unresolved repair renewed after it was fixed.</p>
        <p>Tenants whose issue was fixed renewed at <b>${pct(L.fixedRate)}</b>. Those whose issue was still open at lease end renewed at <b>${pct(L.openRate)}</b>.</p>
        ${focus === 'now' ? `<p><b>${L.atRisk.filter(u => risk(u).level === 'High').length} tenants</b> are at high risk now. ${BUILDING.pm} is working on them.</p>` : ''}
        ${recent.length ? `<p class="new">New: ${recent.map(u => u.unit).join(', ')} renewed. ${money(recent.reduce((s, u) => s + turnover(u.rent), 0))} added.</p>` : ''}
      </div>
    </div>
    <p class="foot-note">No tenant names. Owners see units, totals and outcomes. The work stays with the property manager.</p>
  </section>`;
}
function mathCard() {
  const a = state.a, L = ledger();
  return `<section class="card math ${state.showMath ? 'open' : ''}">
    <button class="math-toggle" data-math aria-expanded="${state.showMath}">${state.showMath ? '▾' : '▸'} How the savings are counted · turnover cost ${money(turnover(2910))} for an average ${money(2910)} unit</button>
    ${state.showMath ? `<div class="card-body">
      <div class="math-grid">
        <label>Days vacant<input class="input input-num" type="number" min="0" max="120" value="${a.vacantDays}" data-assume="vacantDays"></label>
        <label>Make-ready (paint, repairs, cleaning)<input class="input input-num" type="number" min="0" step="100" value="${a.makeReady}" data-assume="makeReady"></label>
        <label>Leasing fee, months of rent<input class="input input-num" type="number" min="0" max="3" step="0.25" value="${a.leasingMonths}" data-assume="leasingMonths"></label>
      </div>
      <p class="foot-note" style="margin-top:12px"><b>Turnover cost</b> = rent ÷ 30 × days vacant + make-ready + leasing fee. These are placeholders to set per owner, not research figures. When the landlord hires the broker, NYC’s FARE Act puts the fee on the landlord.</p>
      <p class="foot-note"><b>Headline</b> = turnover cost of every at-risk tenant who renewed after the fix (${L.retained.length}). <b>Conservative</b> = only the tenants the fix likely kept: ${L.retained.length} × (${pct(L.fixedRate)} − ${pct(L.openRate)}) ≈ ${L.likelyKept.toFixed(1)} tenants, ${moneyK(L.conservative)}. The gap between the two renewal rates is sample data from this building, not proof of cause.</p>
    </div>` : ''}
  </section>`;
}

/* ---------- Concept A: at-risk list ---------- */
function conceptA() {
  let list = UNITS.map(u => ({ u, r: risk(u), s: state.units[u.unit] })).filter(x => x.s.status !== 'renewed' && x.s.status !== 'leaving');
  if (state.window !== 'all') list = list.filter(x => x.r.d <= +state.window);
  if (state.riskOnly) list = list.filter(x => x.r.level === 'High');
  list.sort((a, b) => b.r.score - a.r.score);
  const done = UNITS.filter(u => ['renewed', 'leaving'].includes(state.units[u.unit].status));
  return `<div class="concept-head"><div><span class="concept-tag">Concept A</span><h1>Tenants at risk</h1>
      <p>A worklist for the property manager. Units ranked by repeat and unresolved issues, weighted by how soon the lease ends. Each row says what it costs if they leave and the one fix that matters.</p></div>
    <div class="filters">
      <select class="select" data-window aria-label="Lease ends within"><option value="all">Any lease end</option><option value="60" ${state.window === '60' ? 'selected' : ''}>Lease ends in 60 days</option><option value="120" ${state.window === '120' ? 'selected' : ''}>Lease ends in 120 days</option></select>
      <label class="check"><input type="checkbox" data-riskonly ${state.riskOnly ? 'checked' : ''}> High risk only</label></div></div>
  ${savingsStrip()}
  <section class="card">
    <div class="band danger" style="border-top:0">At risk <span class="mono">${list.length} UNITS</span></div>
    <ul class="rows">${list.map(({ u, r, s }) => `
      <li class="row arow">
        <div class="unit-badge"><b>${u.unit}</b><span>${u.tenant}</span></div>
        <div class="row-main">
          <div class="row-title">${riskPill(r)} ${fixFor(u)}</div>
          <div class="row-meta">${signalChips(u)}</div>
          <div class="row-meta" style="margin-top:6px"><span>Lease ends ${fmtDate(u.leaseEnd)} · <b class="${r.d <= 60 ? 'flag' : ''}">${r.d} days</b></span>
            ${s.pushed ? '<span class="chip ok">Fix pushed to resident manager</span>' : ''}${s.checkins.length ? `<span class="chip">${s.checkins.length} check-in${s.checkins.length > 1 ? 's' : ''} logged</span>` : ''}</div>
          <div class="row-actions">
            ${s.pushed ? '' : `<button class="btn btn-sm btn-accent" data-push="${u.unit}">Push the fix</button>`}
            <button class="btn btn-sm" data-checkin="${u.unit}">Log check-in</button>
            <span class="sep" aria-hidden="true"></span>
            <button class="btn btn-sm btn-ghost" data-outcome="${u.unit}" data-v="renewed">Renewed</button><button class="btn btn-sm btn-ghost" data-outcome="${u.unit}" data-v="leaving">Moving out</button>
            <button class="linkish small" data-story="${u.unit}">Unit story →</button>
          </div>
        </div>
        <div class="row-end"><div class="leave-cost"><span>If they leave</span><b>${money(turnover(u.rent))}</b></div></div>
      </li>`).join('') || '<div class="empty">No units match.</div>'}</ul>
    ${done.length ? `<div class="band neutral">Decided this session <span class="mono">${done.length}</span></div><ul class="rows">${done.map(u => { const s = state.units[u.unit]; return `<li class="row"><div class="unit-badge"><b>${u.unit}</b><span>${u.tenant}</span></div><div class="row-main"><div class="row-title">${s.status === 'renewed' ? `Renewed · ${money(turnover(u.rent))} turnover avoided` : `Moving out · ${money(turnover(u.rent))} turnover cost`}</div><div class="row-meta"><span>${whyLine(u)}</span></div></div><div class="row-end"><button class="btn btn-sm btn-ghost" data-undo="${u.unit}">Undo</button></div></li>`; }).join('')}</ul>` : ''}
  </section>
  ${mathCard()}
  ${ownerCard('now')}`;
}

/* ---------- Concept B: unit story ---------- */
function conceptB() {
  const u = U(state.selected), r = risk(u), s = state.units[u.unit];
  const ranked = UNITS.map(x => ({ x, r: risk(x) })).sort((a, b) => b.r.score - a.r.score);
  const plan = [fixFor(u), `Have the concierge tell ${u.tenant.split(' ')[0]} what’s happening and when`, 'Check in a week after the fix and before the renewal offer goes out'];
  const summary = storyLine(u, r);
  return `<div class="concept-head"><div><span class="concept-tag">Concept B</span><h1>Unit story</h1>
      <p>One tenancy on one line. Every request, how long each took, what repeated, what’s still open, and when the lease ends. Built for the conversation before a renewal.</p></div></div>
  ${savingsStrip()}
  <div class="story">
    <nav class="story-list card" aria-label="Units">${ranked.map(({ x, r: rr }) => { const st = state.units[x.unit].status; return `
      <button class="story-item ${x.unit === u.unit ? 'on' : ''}" data-story="${x.unit}"><b>${x.unit}</b><span>${x.tenant}</span>${st === 'renewed' ? '<span class="risk low">Renewed</span>' : st === 'leaving' ? '<span class="risk high">Leaving</span>' : riskPill(rr)}</button>`; }).join('')}</nav>
    <section class="card story-main">
      <div class="card-head"><div><h2>Apt ${u.unit} · ${u.tenant}</h2><p class="sub">Tenant since ${fmtDate(u.since)} · ${money(u.rent)}/mo · lease ends ${fmtDate(u.leaseEnd)} (${r.d} days)</p></div>
        <div class="card-head-right">${riskPill(r)}</div></div>
      <div class="card-body">
        <p class="story-line">${summary}</p>
        <div data-chart="timeline" class="tl-chart"></div>
        <div class="legend"><span><i style="background:var(--accent)"></i>Request, bar = days to fix</span><span><i style="background:var(--danger)"></i>Still open</span><span><i class="ref"></i>Today</span><span><i class="tick"></i>Lease ends</span></div>
        <div class="row-meta" style="margin-top:14px">${signalChips(u)}</div>
      </div>
      <div class="card-body plan">
        <p class="subhead">Recovery plan</p>
        ${plan.map((p, i) => `<label class="plan-step ${s.plan[i] ? 'done' : ''}"><input type="checkbox" data-plan="${u.unit}:${i}" ${s.plan[i] ? 'checked' : ''}><span>${p}</span></label>`).join('')}
        <div class="story-outcome"><span>If ${u.tenant.split(' ')[0]} leaves: <b>${money(turnover(u.rent))}</b> turnover</span>
          ${s.status === 'renewed' ? `<span class="chip ok">Renewed · ${money(turnover(u.rent))} avoided</span><button class="btn btn-sm btn-ghost" data-undo="${u.unit}">Undo</button>`
            : s.status === 'leaving' ? `<span class="chip danger">Moving out</span><button class="btn btn-sm btn-ghost" data-undo="${u.unit}">Undo</button>`
            : `<button class="btn btn-sm btn-accent" data-outcome="${u.unit}" data-v="renewed">Renewed</button><button class="btn btn-sm" data-outcome="${u.unit}" data-v="leaving">Moving out</button>`}</div>
      </div>
    </section>
  </div>
  ${mathCard()}
  ${ownerCard('unit')}`;
}
function storyLine(u, r) {
  const parts = [];
  u.repeat.forEach(x => parts.push(`${x.cat.toLowerCase()} has come up ${x.n} times in this tenancy`));
  u.open.forEach(o => parts.push(`“${o.title.toLowerCase()}” has been open ${Math.round(o.days)} days${o.overBy ? `, ${o.overBy} past target` : ''}${o.hpd ? ` and is now an HPD Class ${o.hpd} violation` : ''}`));
  if (u.c311) parts.push('the tenant went to 311 before telling the building');
  if (!parts.length) return `Nothing open. ${u.tenant.split(' ')[0]}’s lease ends in ${r.d} days.`;
  const s = parts.join('; ');
  return s.charAt(0).toUpperCase() + s.slice(1) + `. The lease ends in <b>${r.d} days</b>.`;
}

/* ---------- Concept C: renewal radar + savings ledger ---------- */
const RADAR_MONTHS = [['Dec', '2026-12', 9], ['Jan', '2027-01', 11], ['Feb', '2027-02', 8], ['Mar', '2027-03', 7], ['Apr', '2027-04', 9], ['May', '2027-05', 6]];
function conceptC() {
  const L = ledger();
  return `<div class="concept-head"><div><span class="concept-tag">Concept C</span><h1>Renewal radar and savings</h1>
      <p>Starts from the money. What keeping tenants saved, why fixed issues matter, and which upcoming lease ends are carrying an open problem.</p></div></div>
  <section class="card ledger-hero"><div class="card-body split">
    <div>
      <p class="subhead">Turnover avoided · last 12 months</p>
      <div class="hero"><span class="hero-num">${moneyK(L.avoided)}</span></div>
      <p class="muted" style="margin:6px 0 0">${L.retained.length} tenants with a repeat or unresolved issue renewed after it was fixed. At ${money(turnover(2910))} a turnover, that’s the cost of the vacancy, make-ready and leasing you didn’t pay.</p>
      <p class="foot-note" style="margin-top:10px">Conservative: ≈${L.likelyKept.toFixed(1)} tenants the fix likely kept, <b>${moneyK(L.conservative)}</b>. Opposite side: ${L.lostN} tenants left with an issue still open, <b>${moneyK(L.lostCost)}</b>.</p>
    </div>
    <div>
      <p class="subhead">Renewal rate by what happened during the lease</p>
      <div data-chart="renewal"></div>
      <p class="foot-note">Sample data, ${HISTORY.leasesUp} leases at ${BUILDING.name}. Research: renters satisfied with maintenance are 57% more likely to plan to renew (Buildium).</p>
    </div>
  </div></section>
  <section class="card">
    <div class="card-head"><div><h2>Lease ends, next six months</h2><p class="sub">Each chip is a unit whose lease ends that month. Open the ones carrying an issue before the renewal offer goes out.</p></div></div>
    <div class="card-body"><div class="radar">${RADAR_MONTHS.map(([m, key, total]) => {
      const us = UNITS.filter(u => u.leaseEnd.startsWith(key));
      const clean = total - us.length;
      return `<div class="radar-col"><div class="radar-m">${m}<span>${total} leases</span></div>
        ${us.map(u => { const st = state.units[u.unit].status, tone = st === 'renewed' ? 'ok' : st === 'leaving' ? 'gone' : u.open.length ? 'open' : u.repeat.length ? 'repeat' : 'watch';
          return `<button class="radar-chip ${tone}" data-story="${u.unit}" title="${attr(whyLine(u))}"><b>${u.unit}</b><span>${st === 'renewed' ? 'Renewed' : st === 'leaving' ? 'Leaving' : u.open.length ? 'Open issue' : u.repeat.length ? 'Repeat, fixed' : '311 first'}</span></button>`; }).join('')}
        <div class="radar-chip clean"><b>${clean}</b><span>No issues</span></div></div>`;
    }).join('')}</div>
    <div class="legend"><span><i style="background:var(--danger-bg);box-shadow:inset 0 0 0 1px var(--danger-line)"></i>Open issue now</span><span><i style="background:var(--warning-bg);box-shadow:inset 0 0 0 1px var(--warning-line)"></i>Repeat issue, fixed</span><span><i style="background:var(--info-bg);box-shadow:inset 0 0 0 1px var(--info-line)"></i>Went to 311 first</span><span><i style="background:var(--success-bg);box-shadow:inset 0 0 0 1px var(--success-line)"></i>Renewed</span><span><i style="background:var(--bg-sunk)"></i>No issues</span></div></div>
  </section>
  <div class="grid-2">
    <section class="card"><div class="card-head"><div><h2>Kept</h2><p class="sub">At-risk tenants who renewed after the fix.</p></div></div>
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Unit</th><th>What was fixed</th><th class="r">Turnover avoided</th></tr></thead><tbody>
      ${L.retained.slice().reverse().map(r => `<tr><td class="mono">${r.unit}</td><td>${r.why}<div class="muted" style="font-size:12.5px">Renewed ${r.date === 'Today' ? 'today' : fmtDate(r.date)}</div></td><td class="r">${money(turnover(r.rent))}</td></tr>`).join('')}
      <tr class="total"><td colspan="2"><b>${L.retained.length} tenants</b></td><td class="r"><b>${money(L.avoided)}</b></td></tr></tbody></table></div></section>
    <section class="card"><div class="card-head"><div><h2>Lost</h2><p class="sub">Tenants who moved out in the last 12 months.</p></div></div>
      <div class="card-body tbl-wrap"><table class="tbl"><thead><tr><th>Unit</th><th>Why</th><th class="r">Turnover cost</th></tr></thead><tbody>
      ${[...MOVED_OUT, ...UNITS.filter(u => state.units[u.unit].status === 'leaving').map(u => [u.unit, u.rent, whyLine(u) + ', still open', 'maintenance'])].map(([unit, rent, why, kind]) => `<tr><td class="mono">${unit}</td><td>${why} ${kind === 'maintenance' ? '<span class="chip danger">Maintenance</span>' : '<span class="chip">Other</span>'}</td><td class="r">${money(turnover(rent))}</td></tr>`).join('')}
      </tbody></table></div></section>
  </div>
  ${mathCard()}
  ${ownerCard('ledger')}`;
}


/* ---------- Concept D: savings deep dive ---------- */
const CUT_INSIGHT = {
  outcome: 'Fixing the issue nearly closes the gap: 93% renew, against 95% for tenants who never had one. Leave it open and it drops to 43%.',
  speed: 'Speed matters as much as the fix. Every tenant whose issue was fixed within a week renewed. Past 30 days, half left.',
  type: 'Pests cost the most renewals: 2 of 4 tenants with a repeat pest problem left. Plumbing is next.',
};
function retainedFull() {
  return [...RETAINED.map(([unit, rent, why]) => ({ unit, rent, why, fix: FIX[unit][0], days: FIX[unit][1] })),
    ...UNITS.filter(u => state.units[u.unit].status === 'renewed').map(u => ({ unit: u.unit, rent: u.rent, why: (u.open[0]?.title ?? u.repeat[0]?.cat ?? 'Issue') + ' · fixed', fix: 650, days: Math.round(u.open[0]?.days ?? 7) }))];
}
function conceptD() {
  const kept = retainedFull();
  const keptTurn = kept.reduce((s, r) => s + turnover(r.rent), 0), keptFix = kept.reduce((s, r) => s + r.fix, 0);
  const lostM = MOVED_OUT.filter(m => m[3] === 'maintenance'), lostO = MOVED_OUT.filter(m => m[3] !== 'maintenance');
  const lostTurn = lostM.reduce((s, m) => s + turnover(m[1]), 0), lostFix = lostM.reduce((s, m) => s + LOST_FIX[m[0]][1], 0);
  const L = ledger();
  const cut = RENEWAL_CUTS[state.cut];
  const avgRent = 2910, a = state.a;
  const parts = [['Vacancy', avgRent / 30 * a.vacantDays], ['Make-ready', a.makeReady], ['Leasing fee', avgRent * a.leasingMonths]];
  const at = v => kept.reduce((s2, r) => s2 + r.rent / 30 * v + a.makeReady + r.rent * a.leasingMonths, 0);
  const maxRatio = Math.max(...lostM.map(m => turnover(m[1]) / LOST_FIX[m[0]][1]));
  return `<div class="concept-head"><div><span class="concept-tag">Concept D · iteration on C</span><h1>What keeping tenants is worth</h1>
      <p>The savings ledger, the renewal-rate chart, the turnover math and the lost list, each taken one step further. Built to answer an owner’s question: was fixing it worth the money?</p></div></div>

  <section class="card"><div class="card-body">
    <p class="subhead">Return on the fixes · last 12 months</p>
    <div class="roi">
      <div class="roi-row kept">
        <div class="roi-label"><b>Kept</b><span>${kept.length} tenants renewed after a fix</span></div>
        <div class="roi-n"><span>Fixes cost</span><b>${money(keptFix)}</b></div>
        <div class="roi-op">→</div>
        <div class="roi-n"><span>Turnover avoided</span><b class="good">${moneyK(keptTurn)}</b></div>
        <div class="roi-x"><b>${(keptTurn / keptFix).toFixed(0)}×</b><span>back on every dollar</span></div>
      </div>
      <div class="roi-row lost">
        <div class="roi-label"><b>Lost</b><span>${lostM.length} tenants left with an issue still open</span></div>
        <div class="roi-n"><span>Fixes would have cost</span><b>${money(lostFix)}</b></div>
        <div class="roi-op">→</div>
        <div class="roi-n"><span>Turnover paid</span><b class="bad">${moneyK(lostTurn)}</b></div>
        <div class="roi-x"><b>${(lostTurn / lostFix).toFixed(0)}×</b><span>more than the fix</span></div>
      </div>
    </div>
    <p class="foot-note" style="margin-top:12px">Conservative: counting only the ≈${L.likelyKept.toFixed(1)} tenants the fix likely kept, turnover avoided is ${moneyK(L.conservative)}, still ${(L.conservative / keptFix).toFixed(0)}× what the fixes cost.</p>
  </div></section>

  <section class="card">
    <div class="card-head"><div><h2>Renewal rate by what happened during the lease</h2><p class="sub">Click a bar to see the units behind it.</p></div>
      <div class="card-head-right"><div class="seg" role="group" aria-label="Cut by"><button data-cut="outcome" aria-pressed="${state.cut === 'outcome'}">By outcome</button><button data-cut="speed" aria-pressed="${state.cut === 'speed'}">By time to fix</button><button data-cut="type" aria-pressed="${state.cut === 'type'}">By issue type</button></div></div></div>
    <div class="card-body">
      <p class="insight">${CUT_INSIGHT[state.cut]}</p>
      <div class="rbars">${cut.map((g, i) => {
        const rate = g.renewed / g.up, open = state.openCut === i;
        return `<button class="rbar ${open ? 'open' : ''}" data-opencut="${i}" aria-expanded="${open}" ${g.units.length ? '' : 'disabled'}>
          <span class="rbar-label"><b>${g.label}</b><span>${g.renewed} of ${g.up} renewed</span></span>
          <span class="rbar-track"><span class="rbar-fill ${g.tone}" style="width:${rate * 100}%"></span></span>
          <span class="rbar-val">${pct(rate)}</span></button>
          ${open ? `<div class="rbar-units">${g.units.map(id => { const r = RETAINED.find(x => x[0] === id), m = MOVED_OUT.find(x => x[0] === id);
            return r ? `<span class="chip ok">${id} · renewed · ${FIX[id][1]}d to fix</span>` : m ? `<span class="chip danger">${id} · moved out${LOST_FIX[id] ? ` · open ${LOST_FIX[id][0]}d` : ''}</span>` : `<span class="chip">${id}</span>`; }).join('')}
            ${g.up > g.units.length ? `<span class="chip">+${g.up - g.units.length} more</span>` : ''}</div>` : ''}`;
      }).join('')}</div>
      <p class="foot-note">Sample data, ${HISTORY.leasesUp} leases at ${BUILDING.name}; 21 had a repeat or unresolved issue. Research: renters satisfied with maintenance are 57% more likely to plan to renew (Buildium).</p>
    </div>
  </section>

  <div class="split">
    <section class="card"><div class="card-head"><div><h2>What it would have cost to keep them</h2><p class="sub">Tenants who left over maintenance: the fix they were waiting for, against the turnover their leaving cost.</p></div></div>
      <div class="card-body flush"><ul class="rows">${lostM.map(([unit, rent, why]) => { const [days, fix, what] = LOST_FIX[unit], t = turnover(rent);
        return `<li class="row lost-row"><div class="unit-badge"><b>${unit}</b><span>open ${days}d</span></div>
          <div class="row-main"><div class="row-title">${why}</div><div class="row-meta"><span>The fix: ${what.charAt(0).toLowerCase() + what.slice(1)}</span></div>
            <div class="vs"><span class="vs-bar fix" style="width:${Math.max(1.5, fix / t * 100)}%"></span><span class="vs-lbl">${money(fix)} fix</span></div>
            <div class="vs"><span class="vs-bar turn" style="width:100%"></span><span class="vs-lbl">${money(t)} turnover</span></div></div>
          <div class="row-end"><div class="leave-cost"><span>cost more</span><b>${(t / fix).toFixed(0)}×</b></div></div></li>`; }).join('')}
        <li class="row muted-row"><div class="unit-badge"><b>${lostO.length}</b><span>other</span></div><div class="row-main"><div class="row-title">Left for reasons maintenance can’t fix</div>
          <div class="row-meta">${lostO.map(([u, , w]) => `<span class="chip">${u} · ${w.toLowerCase()}</span>`).join('')}</div></div>
          <div class="row-end"><span class="muted">${moneyK(lostO.reduce((s2, m) => s2 + turnover(m[1]), 0))}</span></div></li>
      </ul></div></section>

    <section class="card"><div class="card-head"><div><h2>What a turnover costs</h2><p class="sub">For an average ${money(avgRent)} unit. Set these per owner.</p></div></div>
      <div class="card-body">
        <div class="tc-total"><b>${money(turnover(avgRent))}</b><span>per turnover</span></div>
        <div class="segbar" style="margin-top:10px">${parts.map(([l, v], i) => v > 0 ? `<div style="flex:${v};background:var(--seq-${i + 2});color:var(--seq-ink-${i + 2})" data-tip="${attr(`<b>${l}</b><br>${money(v)}`)}">${v / turnover(avgRent) > .14 ? money(v) : ''}</div>` : '').join('')}</div>
        <div class="legend">${parts.map(([l], i) => `<span><i style="background:var(--seq-${i + 2})"></i>${l}</span>`).join('')}</div>
        <div class="sliders">
          <label><span>Days vacant <output id="o-vacantDays">${a.vacantDays}</output></span><input type="range" min="0" max="90" step="5" value="${a.vacantDays}" data-assume="vacantDays"></label>
          <label><span>Make-ready <output id="o-makeReady">${money(a.makeReady)}</output></span><input type="range" min="0" max="10000" step="250" value="${a.makeReady}" data-assume="makeReady"></label>
          <label><span>Leasing fee, months of rent <output id="o-leasingMonths">${a.leasingMonths}</output></span><input type="range" min="0" max="2" step="0.25" value="${a.leasingMonths}" data-assume="leasingMonths"></label>
        </div>
        <p class="foot-note">How much the total depends on vacancy: at 15 days vacant, turnover avoided is ${moneyK(at(15))}; at 60 days, ${moneyK(at(60))}. NYC vacancy is 1.4%, so units re-rent fast, but make-ready and leasing are paid either way. Under the FARE Act the landlord pays the broker it hires.</p>
      </div></section>
  </div>
  ${ownerCardD(keptTurn, keptFix, lostTurn, lostFix, kept.length, lostM.length)}`;
}
function ownerCardD(keptTurn, keptFix, lostTurn, lostFix, nk, nl) {
  return `<section class="owner-card">
    <div class="owner-card-head"><span class="chip info">What the owner sees</span><span class="muted">Owner portal · ${BUILDING.owner} · Retention</span></div>
    <div class="owner-card-body">
      <div><div class="big">${(keptTurn / keptFix).toFixed(0)}×</div><div class="muted">return on retention fixes</div></div>
      <div class="owner-lines">
        <p>Fixing repeat and unresolved repairs cost <b>${money(keptFix)}</b> this year and kept <b>${nk} tenants</b>, avoiding <b>${moneyK(keptTurn)}</b> in turnover.</p>
        <p>${nl} tenants left over issues that would have cost <b>${money(lostFix)}</b> to fix. Their turnover cost <b>${moneyK(lostTurn)}</b>.</p>
        <p>Issues fixed within a week: every tenant renewed.</p>
      </div>
    </div>
    <p class="foot-note">No tenant names. Units, totals and outcomes only.</p>
  </section>`;
}

/* ---------- charts ---------- */
function drawTimeline(el) {
  const u = U(state.selected), W = el.clientWidth, H = 150, m = { l: 12, r: 12, t: 26, b: 26 };
  const start = new Date('2025-12-01'), end = new Date(Math.max(new Date(u.leaseEnd), new Date('2027-01-31')) + 20 * 864e5);
  const x = d => m.l + (new Date(d) - start) / (end - start) * (W - m.l - m.r);
  const cats = [...new Set(u.events.map(e => e[1]))];
  const lane = c => m.t + 14 + cats.indexOf(c) * 30;
  let s = `<svg class="chart" width="${W}" height="${H}" role="img" aria-label="Request timeline for ${u.unit}">`;
  for (let d = new Date(start); d <= end; d.setMonth(d.getMonth() + 1)) {
    const xx = x(d); s += `<line class="grid" x1="${xx}" x2="${xx}" y1="${m.t - 4}" y2="${H - m.b}"/>`;
    if (d.getMonth() % 2 === 0) s += `<text x="${xx + 3}" y="${H - 8}">${d.toLocaleDateString('en-US', { month: 'short' })}${d.getMonth() === 0 ? ' ’' + String(d.getFullYear()).slice(2) : ''}</text>`;
  }
  cats.forEach(c => { s += `<text x="${m.l}" y="${lane(c) - 9}" style="fill:var(--fg-2);font-size:11.5px">${c}</text>`; });
  u.events.forEach(([d, c, t, days]) => {
    const x0 = x(d), y = lane(c), open = days == null;
    const x1 = open ? x(TODAY) : x(new Date(new Date(d).getTime() + days * 864e5));
    const col = open ? 'var(--danger)' : 'var(--accent)';
    s += `<g class="mark"><rect x="${x0}" y="${y - 4}" width="${Math.max(3, x1 - x0)}" height="8" rx="4" fill="${col}" fill-opacity="${open ? .9 : .55}"/><circle cx="${x0}" cy="${y}" r="5" fill="${col}" stroke="var(--card)" stroke-width="2"/>
      <rect class="hit" x="${x0 - 8}" y="${y - 12}" width="${Math.max(16, x1 - x0 + 16)}" height="24" data-tip="${attr(`<b>${t}</b><br>${fmtDate(d)} · ${open ? 'still open' : days + (days === 1 ? ' day' : ' days') + ' to fix'}`)}"/></g>`;
  });
  const tx = x(TODAY), lx = x(u.leaseEnd);
  s += `<line x1="${tx}" x2="${tx}" y1="${m.t - 10}" y2="${H - m.b}" stroke="var(--fg-2)" stroke-dasharray="0"/><text x="${tx + 4}" y="${m.t - 12}" style="fill:var(--fg-2)">Today</text>`;
  s += `<rect x="${lx - 1}" y="${m.t - 10}" width="2" height="${H - m.b - m.t + 10}" fill="var(--fg)"/><text x="${lx - 4}" y="${m.t - 12}" text-anchor="end" class="val">Lease ends</text>`;
  el.innerHTML = s + '</svg>';
}
function drawRenewal(el) {
  const W = el.clientWidth, rowH = 46, lw = Math.min(200, W * .42), H = HISTORY.groups.length * rowH + 4;
  const x = v => lw + v * (W - lw - 60);
  let s = `<svg class="chart" width="${W}" height="${H}">`;
  HISTORY.groups.forEach((g, i) => {
    const y = i * rowH + 8, rate = g.renewed / g.up, col = g.key === 'open' ? 'var(--danger)' : g.key === 'fixed' ? 'var(--accent)' : 'var(--success)';
    s += `<g class="mark"><text x="0" y="${y + 12}" style="fill:var(--fg-2);font-size:12.5px">${g.label}</text><text x="0" y="${y + 28}" style="font-size:11.5px">${g.renewed} of ${g.up} renewed</text>
      <rect x="${lw}" y="${y + 6}" width="${W - lw - 60}" height="12" rx="6" fill="var(--bg-sunk)"/>
      <path d="M${lw} ${y + 6}h${Math.max(0, x(rate) - lw - 4)}q4 0 4 4v4q0 4-4 4h-${Math.max(0, x(rate) - lw - 4)}z" fill="${col}"/>
      <text class="val" x="${x(rate) + 8}" y="${y + 16}">${pct(rate)}</text>
      <rect class="hit" x="0" y="${y}" width="${W}" height="${rowH - 6}" data-tip="${attr(`<b>${g.label}</b><br>${g.renewed} of ${g.up} renewed · ${pct(rate)}`)}"/></g>`;
  });
  el.innerHTML = s + '</svg>';
}
function drawCharts() {
  const t = $('[data-chart="timeline"]'); if (t) drawTimeline(t);
  const r = $('[data-chart="renewal"]'); if (r) drawRenewal(r);
}

/* ---------- render & events ---------- */
const CONCEPTS = { A: ['At-risk list', 'PM worklist', conceptA], B: ['Unit story', 'One tenancy, one line', conceptB], C: ['Renewal radar', 'Starts from the money', conceptC], D: ['Savings deep dive', 'New · iteration on C', conceptD] };
function render() {
  $('#picker').innerHTML = Object.entries(CONCEPTS).map(([k, [name, sub]]) => `<button class="pick ${state.concept === k ? 'on' : ''}" data-concept="${k}" aria-pressed="${state.concept === k}"><span class="pick-k">${k}</span><span><b>${name}</b><small>${sub}</small></span></button>`).join('');
  $('#stage').innerHTML = CONCEPTS[state.concept][2]();
  drawCharts();
  const t = $('#toast');
  if (state.toast) { t.textContent = state.toast; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3200); state.toast = null; }
}
function applyTheme() { document.documentElement.dataset.theme = (state.theme ? state.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'; }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.concept) { state.concept = d.concept; store.set('concept', d.concept); render(); return; }
  if (b.id === 'toggleTheme') { state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', state.theme); applyTheme(); drawCharts(); return; }
  if (d.cut) { state.cut = d.cut; state.openCut = null; render(); return; }
  if (d.opencut) { state.openCut = state.openCut === +d.opencut ? null : +d.opencut; render(); return; }
  if ('math' in d) { state.showMath = !state.showMath; render(); return; }
  if (d.story) { state.selected = d.story; state.concept = 'B'; render(); $('#stage').scrollIntoView({ block: 'start' }); return; }
  if (d.push) { state.units[d.push].pushed = true; state.units[d.push].plan[0] = true; state.toast = `Sent to ${BUILDING.rm}’s queue, marked as a retention priority.`; render(); return; }
  if (d.checkin) { state.units[d.checkin].checkins.push('Today'); state.units[d.checkin].plan[1] = true; state.toast = `Check-in logged for ${d.checkin}.`; render(); return; }
  if (d.outcome) { state.units[d.outcome].status = d.v; const u = U(d.outcome); state.toast = d.v === 'renewed' ? `${d.outcome} renewed. ${money(turnover(u.rent))} added to turnover avoided.` : `${d.outcome} moving out. ${money(turnover(u.rent))} turnover cost logged.`; render(); return; }
  if (d.undo) { state.units[d.undo].status = 'open'; render(); return; }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if ('window' in d) { state.window = t.value; render(); }
  if ('riskonly' in d) { state.riskOnly = t.checked; render(); }
  if (d.assume) { state.a[d.assume] = Math.max(0, +t.value || 0); render(); }

  if (d.plan) { const [u, i] = d.plan.split(':'); state.units[u].plan[+i] = t.checked; render(); }
});
document.addEventListener('input', e => {
  const t = e.target; if (t.type !== 'range' || !t.dataset.assume) return;
  const o = document.getElementById('o-' + t.dataset.assume); if (o) o.textContent = t.dataset.assume === 'makeReady' ? money(+t.value) : t.value;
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
applyTheme(); render();
