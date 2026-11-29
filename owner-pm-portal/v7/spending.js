/* Lucas portal v7 · the PM's Spending tools, from the v6 Spending lab.
   Three tabs in Spending, next to Overview and Vendors:
     Budget       · budget, spent, expected rest of month and forecast for each building; open a row for the work orders behind it
     Forecast     · where each building is heading by Nov 30, and the open work still to be billed
     Cost review  · only the work orders whose cost needs a second look, each with the reason and a decision
   Every figure traces back to work orders. Sample data. Loads after app.js and does the first render. */
const LAB = { open: null, editBudget: null, reviewed: store.get('reviewed', {}) };
const saveLab = () => store.set('reviewed', LAB.reviewed);
const MONTH_END = new Date('2026-12-01T00:00:00').getTime(), DAYS_LEFT = (MONTH_END - TODAY) / DAY;

/* ---------- shared money math ---------- */
const closedIn = (bid, days) => state.jobs.filter(j => j.b === bid && j.closed && daysAgo(j.closed) <= days);
/* What a job of this kind usually costs in this building (last 120 days), else the category's budget per job. */
function usualCost(bid, cat) { const js = closedIn(bid, 120).filter(j => j.cat === cat); return js.length >= 3 ? js.reduce((s, j) => s + j.cost, 0) / js.length : CATS.find(c => c.id === cat).budget; }
function ledger(bid) {
  const spent = mtd(bid), budget = state.budgets[bid];
  const rate = closedIn(bid, 60).reduce((s, j) => s + j.cost, 0) / 60, rest = rate * DAYS_LEFT;
  const open = state.jobs.filter(j => j.b === bid && !j.closed).map(j => ({ j, est: usualCost(bid, j.cat) })), openEst = open.reduce((s, o) => s + o.est, 0);
  const approved = state.approvals.filter(a => a.b === bid && a.status === 'approved').map(a => ({ a, amt: approvalAmount(a) })), approvedT = approved.reduce((s, x) => s + x.amt, 0);
  const forecast = spent + rest, month = state.jobs.filter(j => j.b === bid && j.closed && j.closed >= MONTH_START);
  const byCat = CATS.map(c => { const js = month.filter(j => j.cat === c.id); return { c, n: js.length, amt: js.reduce((s, j) => s + j.cost, 0) }; }).filter(x => x.n).sort((x, y) => y.amt - x.amt);
  return { bid, spent, budget, rate, rest, open, openEst, approved, approvedT, forecast, gap: forecast - budget, month, byCat };
}
const sign = n => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n));
const ownerOf = bid => { const o = state.owners[B(bid).owner], c = OWNERS_SEED[B(bid).owner].contact; return o.name === c ? o.name : `${o.name} · ${c}`; };
/* Within 3% of budget (or $50) counts as on budget: a forecast is not that precise. */
const near = (g, budget) => Math.abs(g) < Math.max(50, budget * .03);
const headingOver = L => L.gap > Math.max(50, L.budget * .03);
const gapChip = (g, budget = 0) => near(g, budget) ? '<span class="lab-gap even">About on budget</span>' : g > 0 ? `<span class="lab-gap over">${sign(g)} over</span>` : `<span class="lab-gap under">${money(-g)} under</span>`;
/* One line per work order: id, what and where, then who/when/invoice underneath, amount on the right. */
const labLine = (id, what, meta, amt) => `<li><span class="mono">${id}</span><div><span>${what}</span><small>${meta}</small></div><b class="num">${amt}</b></li>`;
const woLine = j => labLine(j.id, `${esc(j.title)} · ${place(j.unit)}`, `${whoName(j.who)} · ${fmtDate(j.closed)} · ${j.invoice ? `<a class="attach-inline" href="#" onclick="return false">${icon('file', 'i12')}${j.invoice}</a>` : 'in-house, no invoice'}`, money(j.cost));
const openLine = o => labLine(o.j.id, `${esc(o.j.title)} · ${place(o.j.unit)}`, `${whoName(o.j.who)} · open ${fmtAge(daysAgo(o.j.created))} · estimate from similar jobs`, `~${money(o.est)}`);
const budgetActions = (L, extra = '') => `<div class="lab-acts">${headingOver(L) ? `<button class="btn btn-sm btn-accent" data-explain="${L.bid}">Explain to ${esc(state.owners[B(L.bid).owner].name)}</button>` : ''}<button class="btn btn-sm" data-labbudget="${L.bid}">Change budget</button>${extra}</div>
  ${LAB.editBudget === L.bid ? `<form class="budget-edit" data-labbudgetform="${L.bid}"><label>November budget for ${B(L.bid).title} <input class="input input-num" name="amount" type="number" min="0" step="any" value="${Math.round(Math.max(L.forecast, L.budget) / 50) * 50}"></label><button class="btn btn-sm btn-accent" type="submit">Save</button><button class="btn btn-sm" type="button" data-labbudget="">Cancel</button><span class="muted">Filled in with the forecast.</span></form>` : ''}`;
const scopeSub = () => `${scopeLabel().replace(/^./, c => c.toUpperCase())} · work orders through ${fmtDate(TODAY)}`;

/* ---------- Budget: a ledger per building ---------- */
function labLedger() {
  const rows = scopeIds().map(ledger).sort((a, b) => b.gap - a.gap);
  const T = k => rows.reduce((s, r) => s + r[k], 0), over = rows.filter(headingOver);
  return `<p class="lab-lede">${scopeIds().length > 1 ? 'Your portfolio is' : `${B(scopeIds()[0]).title} is`} on track to spend <b>${money(T('forecast'))}</b> in November against <b>${money(T('budget'))}</b> budgeted${over.length ? `. ${over.length > 2 ? `${over.length} buildings are heading over, led by ${B(over[0].bid).title} (${sign(over[0].gap)})` : `${listNames(over.map(r => B(r.bid).title))} ${over.length > 1 ? 'are' : 'is'} heading over`}.` : ', with every building inside its budget.'}</p>
  <section class="card"><div class="card-body flush tbl-wrap"><table class="tbl lab-ledger"><thead><tr><th>Building</th><th class="r">Budget</th><th class="r">Spent so far</th><th class="r">Rest of month</th><th class="r">Forecast</th><th class="r">Against budget</th><th class="r">Approved, not billed</th></tr></thead><tbody>
    ${rows.map(r => `<tr class="lab-row ${LAB.open === r.bid ? 'open' : ''}" data-labrow="${r.bid}" tabindex="0" aria-expanded="${LAB.open === r.bid}"><td><b>${B(r.bid).title}</b><div class="muted small">${ownerOf(r.bid)}</div></td><td class="r num">${money(r.budget)}</td><td class="r num">${money(r.spent)}</td><td class="r num muted">${money(r.rest)}</td><td class="r num"><b>${money(r.forecast)}</b></td><td class="r">${gapChip(r.gap, r.budget)}</td><td class="r num ${r.approvedT ? '' : 'muted'}">${r.approvedT ? money(r.approvedT) : '—'}</td></tr>
      ${LAB.open === r.bid ? `<tr class="lab-detail"><td colspan="7">${ledgerDetail(r)}</td></tr>` : ''}`).join('')}
    ${rows.length > 1 ? `<tr class="lab-total"><td>All ${rows.length} buildings</td><td class="r num">${money(T('budget'))}</td><td class="r num">${money(T('spent'))}</td><td class="r num">${money(T('rest'))}</td><td class="r num">${money(T('forecast'))}</td><td class="r">${gapChip(T('gap'), T('budget'))}</td><td class="r num">${T('approvedT') ? money(T('approvedT')) : '—'}</td></tr>` : ''}
  </tbody></table></div></section>
  <p class="foot-note">Spent so far: work orders closed since Nov 1. Rest of month: this building’s daily spend over the last 60 days × ${Math.round(DAYS_LEFT)} days left. Approved quotes are billed when the work is done, so they sit outside the forecast. Click a row to open it.</p>`;
}
function ledgerDetail(r) {
  const top = r.month.slice().sort((a, b) => b.cost - a.cost).slice(0, 6);
  return `<div class="lab-open"><div><h3>Where November’s ${money(r.spent)} went</h3><ul class="lab-cats">${r.byCat.map(x => `<li><span>${x.c.name}</span><span class="muted">${x.n} job${x.n > 1 ? 's' : ''}</span><span class="lab-catbar"><span style="width:${r.spent ? x.amt / r.spent * 100 : 0}%"></span></span><b class="num">${money(x.amt)}</b></li>`).join('') || '<li class="muted">Nothing billed yet this month.</li>'}</ul>
      <h3>Biggest work orders this month</h3><ul class="lab-wos">${top.map(woLine).join('') || '<li class="muted">None yet.</li>'}</ul></div>
    <div><h3>Still open · about ${money(r.openEst)} to come</h3><ul class="lab-wos">${r.open.map(openLine).join('') || '<li class="muted">Nothing open.</li>'}</ul>
      ${r.approved.length ? `<h3>Approved, not billed</h3><ul class="lab-wos">${r.approved.map(x => labLine(x.a.id.toUpperCase(), esc(x.a.title), `${V(x.a.options[x.a.chosen ?? 0].vendor)?.name ?? x.a.options[x.a.chosen ?? 0].vendorName ?? ''} · approved quote`, money(x.amt))).join('')}</ul>` : ''}
      ${budgetActions(r, `<button class="btn btn-sm btn-ghost" data-building="${r.bid}">Open ${B(r.bid).title}</button>`)}</div></div>`;
}

/* ---------- Cost review: work orders to check before payment ---------- */
function reviewItems() {
  const ids = scopeIds(), items = [], recent = state.jobs.filter(j => ids.includes(j.b) && j.closed && daysAgo(j.closed) <= 30);
  splitFlags().forEach(f => items.push({ key: `split-${f.b}-${f.vendor}`, kind: 'Split to stay under the limit', tone: 'bad', b: f.b, amount: f.total,
    title: `${f.rows.length} approvals for ${V(f.vendor)?.name ?? f.vendor} at ${B(f.b).title}, ${money(f.total)} together`,
    why: `Each was under the resident manager’s ${money(state.rmLimit)} limit, but they were approved within two weeks for the same vendor. Together they should have come to you.`,
    list: f.rows.map(x => labLine('', esc(x.title), `approved by ${x.by} · ${fmtDate(x.when)}`, money(x.amount))).join('') }));
  /* Paid twice: a vendor was paid for a repair in an apartment, and the same problem came back within 14 days. One item per apartment and category. */
  const seen = new Set();
  recent.forEach(j => { const prev = state.jobs.find(k => k !== j && k.b === j.b && k.unit === j.unit && k.cat === j.cat && k.invoice && k.closed && k.closed < j.created && j.created - k.closed <= 14 * DAY);
    const id = `${j.b}|${j.unit}|${j.cat}`;
    if (prev && /^\d/.test(j.unit) && j.cost > 0 && !seen.has(id)) { seen.add(id); items.push({ key: `repeat-${j.id}`, kind: 'Paid twice for the same fix', tone: 'watch', b: j.b, amount: j.cost,
      title: `${catName(j.cat)} in ${place(j.unit)} at ${B(j.b).title}, again within ${Math.max(1, Math.round((j.created - prev.closed) / DAY))} days`,
      why: `${prev.id} (${money(prev.cost)}, ${whoName(prev.who)}) didn’t hold. Check whether ${whoName(j.who) === whoName(prev.who) ? 'the same vendor should cover the return visit' : 'the first repair should be redone under warranty'}.`,
      list: [prev, j].map(woLine).join('') }); } });
  /* Vendor jobs are compared with vendor jobs of the same kind across the portfolio (last 120 days), not with cheap in-house work. */
  const vendorUsual = cat => { const js = state.jobs.filter(k => k.invoice && k.cat === cat && k.closed && daysAgo(k.closed) <= 120); return js.length ? js.reduce((s, k) => s + k.cost, 0) / js.length : 0; };
  recent.forEach(j => { const u = j.invoice ? vendorUsual(j.cat) : 0; if (u && j.cost >= 400 && j.cost > u * 2) items.push({ key: `high-${j.id}`, kind: 'Much more than usual', tone: 'watch', b: j.b, amount: j.cost,
    title: `${money(j.cost)} for “${esc(j.title)}”, ${place(j.unit)} at ${B(j.b).title}`, why: `A ${catName(j.cat).toLowerCase()} vendor job usually costs about ${money(u)}. Check the invoice for scope or parts before it’s paid.`, list: woLine(j) }); });
  state.vendors.filter(v => new Date(v.coi).getTime() < TODAY).forEach(v => { const js = recent.filter(j => j.who === v.id && j.closed > new Date(v.coi).getTime());
    if (js.length) items.push({ key: `coi-${v.id}`, kind: 'Worked without valid insurance', tone: 'bad', b: js[0].b, amount: js.reduce((s, j) => s + j.cost, 0),
      title: `${v.name} did ${js.length} job${js.length > 1 ? 's' : ''} after their insurance expired on ${fmtDate(new Date(v.coi).getTime())}`, why: 'Get a current certificate before paying, and don’t assign more work until it’s in.', list: js.map(woLine).join('') }); });
  return items.sort((x, y) => (x.tone === 'bad' ? 0 : 1) - (y.tone === 'bad' ? 0 : 1) || y.amount - x.amount);
}
/* Still to decide, in the current building scope. Used for the Cost review badge and Home. */
const reviewOpen = () => reviewItems().filter(x => !LAB.reviewed[x.key]);
function labQueue() {
  const all = reviewItems(), open = all.filter(x => !LAB.reviewed[x.key]), done = all.filter(x => LAB.reviewed[x.key]);
  const atStake = open.reduce((s, x) => s + x.amount, 0);
  return `<p class="lab-lede">${open.length ? `<b>${open.length} work order${open.length > 1 ? 's need' : ' needs'}</b> a second look before payment, <b>${money(atStake)}</b> in all. Everything else in the last 30 days looks normal.` : 'Nothing needs a second look. Every work order in the last 30 days looks normal.'}</p>
  ${open.map(x => `<section class="card lab-item ${x.tone}"><div class="card-body"><div class="lab-item-head"><span class="lab-kind ${x.tone}">${x.kind}</span><b class="num">${money(x.amount)}</b></div>
    <h3>${x.title}</h3><p class="lab-why">${x.why}</p><ul class="lab-wos">${x.list}</ul>
    <div class="lab-acts"><button class="btn btn-sm btn-accent" data-labdecide="${x.key}|ok">Cost is fine</button><button class="btn btn-sm" data-labdecide="${x.key}|hold">Hold payment</button><button class="btn btn-sm btn-ghost" data-labdecide="${x.key}|rm">Ask ${RMS[x.b]}</button></div></div></section>`).join('')}
  ${done.length ? `<details class="lab-done"><summary>${done.length} reviewed</summary><ul>${done.map(x => `<li><span>${x.title}</span><span class="muted">${{ ok: 'Cost is fine', hold: 'Payment on hold', rm: `Asked ${RMS[x.b]}` }[LAB.reviewed[x.key]]}</span><button class="linkish small" data-labundo="${x.key}">Undo</button></li>`).join('')}</ul></details>` : ''}
  <p class="foot-note">Cost review checks the last 30 days for: approvals split to stay under the resident manager’s limit, a vendor repair in an apartment that came back within 14 days, vendor jobs costing more than twice the usual vendor price for that kind of work, and vendors working with expired insurance.</p>`;
}

/* ---------- Forecast: where November is heading ---------- */
function labForecast() {
  const rows = scopeIds().map(ledger).sort((a, b) => b.gap / b.budget - a.gap / a.budget);
  const max = Math.max(...rows.map(r => Math.max(r.forecast, r.budget))) * 1.05;
  const over = rows.filter(headingOver);
  return `<p class="lab-lede">${Math.round(DAYS_LEFT)} days left in November. ${over.length ? `<b>${over.length} building${over.length > 1 ? 's are' : ' is'}</b> likely to finish over budget, by ${money(over.reduce((s, r) => s + r.gap, 0))} in all.` : 'Every building is likely to finish inside its budget.'}</p>
  <section class="card"><div class="card-body"><div class="lab-fc">${rows.map(r => `<div class="lab-fcrow">
      <div class="lab-fcname"><b>${B(r.bid).title}</b><span class="muted small">${ownerOf(r.bid)}</span></div>
      <div class="lab-fcbar" aria-hidden="true"><span class="sp" style="width:${r.spent / max * 100}%"></span><span class="rs ${headingOver(r) ? 'over' : ''}" style="width:${r.rest / max * 100}%"></span><i style="left:${r.budget / max * 100}%"><em>${money(r.budget)}</em></i></div>
      <div class="lab-fcsay">Likely <b>${money(r.forecast)}</b>${gapChip(r.gap, r.budget)}</div>
      ${headingOver(r) ? `<div class="lab-fcact">${budgetActions(r, `<button class="btn btn-sm btn-ghost" data-labopen="${r.bid}" aria-expanded="${LAB.open === r.bid}">What’s still to come</button>`)}</div>` : ''}
      ${LAB.open === r.bid ? `<div class="lab-fcopen"><ul class="lab-wos">${r.open.map(openLine).join('') || '<li class="muted">No open work orders; the rest is new work at the usual daily rate.</li>'}</ul></div>` : ''}
    </div>`).join('')}</div>
    <div class="legend"><span><i style="background:var(--brand-400)"></i>Spent so far</span><span><i style="background:var(--brand-100)"></i>Expected rest of month</span><span><i style="background:var(--warning)"></i>Expected, past budget</span><span><i class="tick"></i>Budget</span></div></div></section>
  <p class="foot-note">Expected rest of month: the building’s daily spend over the last 60 days × ${Math.round(DAYS_LEFT)} days. Open work orders are estimated at what that kind of job usually costs in that building.</p>`;
}

/* ---------- tabs ---------- */
TABS.budget = () => head('November budget', `${scopeSub()}. Budget, spent so far and forecast for each building.`) + `<div class="view-body">${labLedger()}</div>`;
TABS.forecast = () => head('Where November is heading', `${scopeSub()}. Spent so far plus the expected rest of the month, against each budget.`) + `<div class="view-body">${labForecast()}</div>`;
TABS.review = () => head('Costs to review', `${scopeSub()}. Work orders whose cost needs a second look before the invoice is paid.`) + `<div class="view-body">${labQueue()}</div>`;
/* Spending · Overview (PM): one line pointing into the three tools, with what each holds right now. */
function spendLinks() {
  const rows = scopeIds().map(ledger), over = rows.filter(headingOver).length, n = reviewOpen().length;
  return `<div class="spend-links">
    <button class="linkish small" data-tab="budget">Budget by building →</button>
    <button class="linkish small" data-tab="forecast">${over ? `${over} heading over budget` : 'Month-end forecast'} →</button>
    <button class="linkish small" data-tab="review">${n ? `${n} cost${n > 1 ? 's' : ''} to review` : 'Cost review'} →</button></div>`;
}

/* ---------- actions ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-labrow],[data-labopen],[data-labbudget],[data-labdecide],[data-labundo]'); if (!t) return;
  const d = t.dataset;
  if (d.labrow) LAB.open = LAB.open === d.labrow ? null : d.labrow;
  if (d.labopen) LAB.open = LAB.open === d.labopen ? null : d.labopen;
  if (d.labbudget !== undefined) LAB.editBudget = d.labbudget || null;
  if (d.labdecide) { const [k, v] = d.labdecide.split('|'); LAB.reviewed[k] = v; saveLab(); state.toast = { ok: 'Marked fine. It moves to Reviewed.', hold: 'Payment on hold. It moves to Reviewed.', rm: 'Question sent to the resident manager. It moves to Reviewed.' }[v]; }
  if (d.labundo) { delete LAB.reviewed[d.labundo]; saveLab(); }
  render();
  if (d.labbudget) $(`[data-labbudgetform="${d.labbudget}"] input`)?.focus();
});
document.addEventListener('keydown', e => { const r = e.target.closest?.('[data-labrow]'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); r.click(); } });
document.addEventListener('submit', e => {
  if (e.target.dataset.labbudgetform) { e.preventDefault(); const id = e.target.dataset.labbudgetform, v = +new FormData(e.target).get('amount'); if (!(v > 0)) return;
    const old = state.budgets[id]; state.budgets[id] = Math.round(v); LAB.editBudget = null; addActivity(id, 'dollar', 'info', MANAGER.name, `Changed the November maintenance budget from ${money(old)} to ${money(v)}.`);
    state.toast = `${B(id).title} budget is now ${money(v)}. The owner sees the change in Activity.`; persist(); render(); }
  if (e.target.id === 'noteForm') { if (e.submitter?.value !== 'send') return; const dlg = $('#noteDialog'), text = $('#noteText').value.trim(); if (!text) { e.preventDefault(); return; }
    state.threads.unshift({ id: 't' + Date.now().toString(36), b: dlg.dataset.b, ref: `November spending · ${B(dlg.dataset.b).title}`, msgs: [{ from: 'pm', text, when: 'Today, just now' }], seenByOwner: 0 });
    addActivity(dlg.dataset.b, 'chat', 'info', MANAGER.name, 'Explained November spending to the owner.');
    state.toast = `Sent to ${state.owners[B(dlg.dataset.b).owner].name}. It shows in their Questions.`; persist(); setTimeout(render, 0); }
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-explain]'); if (!t) return; const id = t.dataset.explain, L = ledger(id), dlg = $('#noteDialog'); dlg.dataset.b = id;
  $('#noteTo').textContent = `To ${OWNERS_SEED[B(id).owner].contact}, ${state.owners[B(id).owner].name} · about ${B(id).title}`;
  $('#noteText').value = `November maintenance at ${B(id).title} is ${money(L.spent)} so far against a ${money(L.budget)} budget, and likely to finish near ${money(L.forecast)}. Most of it is ${L.byCat[0] ? `${L.byCat[0].c.name.toLowerCase()} (${money(L.byCat[0].amt)} across ${L.byCat[0].n} jobs)` : 'routine work'}. `;
  dlg.showModal(); $('#noteText').focus();
});

applyTheme(); render();
