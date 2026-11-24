/* Spending prototypes · shared money logic. Prototype surface only: nothing in v6 imports this.
   Every figure is computed from work orders in the v6 sample data. */
const P = { editBudget: null, open: null, sel: null, day: null, done: {} };
try { Object.assign(P.done, JSON.parse(localStorage.getItem('lucas-proto-spend:done') || '{}')); } catch (e) { /* private mode */ }
const saveP = () => { try { localStorage.setItem('lucas-proto-spend:done', JSON.stringify(P.done)); } catch (e) { /* ignore */ } };
const MONTH_END = new Date('2026-12-01T00:00:00').getTime(), DAYS_LEFT = (MONTH_END - TODAY) / DAY, DAY_NOW = Math.ceil((TODAY - MONTH_START) / DAY);

const closedIn = (bid, days) => state.jobs.filter(j => j.b === bid && j.closed && daysAgo(j.closed) <= days);
/* What a job of this kind usually costs in this building (last 120 days), else the category's budget per job. */
function usualCost(bid, cat) { const js = closedIn(bid, 120).filter(j => j.cat === cat); return js.length >= 3 ? js.reduce((s, j) => s + j.cost, 0) / js.length : CATS.find(c => c.id === cat).budget; }
/* Budget, spent, expected and forecast for one building. Forecast = spent + daily spend over 60 days × days left. */
function ledger(bid) {
  const spent = mtd(bid), budget = state.budgets[bid];
  const rate = closedIn(bid, 60).reduce((s, j) => s + j.cost, 0) / 60, rest = rate * DAYS_LEFT, forecast = spent + rest;
  const open = state.jobs.filter(j => j.b === bid && !j.closed).map(j => ({ j, est: usualCost(bid, j.cat) }));
  const month = state.jobs.filter(j => j.b === bid && j.closed && j.closed >= MONTH_START).sort((a, b) => b.cost - a.cost);
  const byCat = CATS.map(c => { const js = month.filter(j => j.cat === c.id); return { c, n: js.length, amt: js.reduce((s, j) => s + j.cost, 0) }; }).filter(x => x.n).sort((x, y) => y.amt - x.amt);
  return { bid, spent, budget, rate, rest, forecast, gap: forecast - budget, open, openEst: open.reduce((s, o) => s + o.est, 0), month, byCat };
}
const isOver = L => L.gap > Math.max(50, L.budget * .03);
const near = L => Math.abs(L.gap) <= Math.max(50, L.budget * .03);
const sign = n => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n));
const ownerName = bid => state.owners[B(bid).owner].name;
const ownerLong = bid => { const o = ownerName(bid), c = OWNERS_SEED[B(bid).owner].contact; return o === c ? o : `${o} · ${c}`; };
const gapPill = L => near(L) ? '<span class="sp-gap even">About on budget</span>' : L.gap > 0 ? `<span class="sp-gap over">${sign(L.gap)} over</span>` : `<span class="sp-gap under">${money(-L.gap)} under</span>`;

/* Work orders whose cost needs a decision. Each item keeps the rows it is about, and the work order ids it flags. */
function reviewItems() {
  const ids = scopeIds(), items = [], recent = state.jobs.filter(j => ids.includes(j.b) && j.closed && daysAgo(j.closed) <= 30);
  splitFlags().forEach(f => items.push({ key: `split-${f.b}-${f.vendor}`, kind: 'Split under the limit', tone: 'bad', b: f.b, amount: f.total, jobIds: [],
    title: `${f.rows.length} approvals for ${V(f.vendor)?.name ?? f.vendor}, ${money(f.total)} together`,
    why: `Each was under the resident manager’s ${money(state.rmLimit)} limit, but both went to the same vendor within two weeks. Together they should have come to you.`,
    rows: f.rows.map(x => ({ id: '', what: esc(x.title), meta: `approved by ${x.by} · ${fmtDate(x.when)}`, amt: x.amount })) }));
  const seen = new Set();
  recent.forEach(j => { const prev = state.jobs.find(k => k !== j && k.b === j.b && k.unit === j.unit && k.cat === j.cat && k.invoice && k.closed && k.closed < j.created && j.created - k.closed <= 14 * DAY);
    const id = `${j.b}|${j.unit}|${j.cat}`;
    if (prev && /^\d/.test(j.unit) && j.cost > 0 && !seen.has(id)) { seen.add(id); items.push({ key: `repeat-${j.id}`, kind: 'Came back', tone: 'watch', b: j.b, amount: j.cost, jobIds: [j.id],
      title: `${catName(j.cat)} in ${place(j.unit)} again, ${Math.max(1, Math.round((j.created - prev.closed) / DAY))} days after it was fixed`,
      why: `${prev.id} (${money(prev.cost)}, ${whoName(prev.who)}) didn’t hold. ${whoName(j.who) === whoName(prev.who) ? 'The same vendor should cover the return visit.' : 'Ask whether the first repair is under warranty.'}`, rows: [prev, j].map(woRow) }); } });
  const vendorUsual = cat => { const js = state.jobs.filter(k => k.invoice && k.cat === cat && k.closed && daysAgo(k.closed) <= 120); return js.length ? js.reduce((s, k) => s + k.cost, 0) / js.length : 0; };
  recent.forEach(j => { const u = j.invoice ? vendorUsual(j.cat) : 0; if (u && j.cost >= 400 && j.cost > u * 2) items.push({ key: `high-${j.id}`, kind: 'High price', tone: 'watch', b: j.b, amount: j.cost, jobIds: [j.id],
    title: `${money(j.cost)} for “${esc(j.title)}”, ${place(j.unit)}`, why: `A ${catName(j.cat).toLowerCase()} vendor job usually costs about ${money(u)}. Check the invoice for scope or parts before it’s paid.`, rows: [woRow(j)] }); });
  state.vendors.filter(v => new Date(v.coi).getTime() < TODAY).forEach(v => { const js = recent.filter(j => j.who === v.id && j.closed > new Date(v.coi).getTime());
    if (js.length) items.push({ key: `coi-${v.id}`, kind: 'Expired insurance', tone: 'bad', b: js[0].b, amount: js.reduce((s, j) => s + j.cost, 0), jobIds: js.map(j => j.id),
      title: `${v.name} worked after their insurance expired`, why: 'Get a current certificate before paying, and don’t assign more work until it’s in.', rows: js.map(woRow) }); });
  return items.sort((x, y) => (x.tone === 'bad' ? 0 : 1) - (y.tone === 'bad' ? 0 : 1) || y.amount - x.amount);
}
const woRow = j => ({ id: j.id, what: `${esc(j.title)} · ${place(j.unit)}`, meta: `${whoName(j.who)} · ${fmtDate(j.closed)} · ${j.invoice ? `<span class="sp-inv">${icon('file', 'i12')}${j.invoice}</span>` : 'in-house, no invoice'}`, amt: j.cost });
const openRow = o => ({ id: o.j.id, what: `${esc(o.j.title)} · ${place(o.j.unit)}`, meta: `${whoName(o.j.who)} · open ${fmtAge(daysAgo(o.j.created))} · estimate from similar jobs`, amt: o.est, est: true });
const rowsHTML = rows => `<ul class="sp-wos">${rows.map(r => `<li><span class="mono">${r.id}</span><div><span>${r.what}</span><small>${r.meta}</small></div><b class="num">${r.est ? '~' : ''}${money(r.amt)}</b></li>`).join('')}</ul>`;

/* Decisions shared by every variant. */
const DECIDED = { ok: 'Cost is fine', hold: 'Payment on hold', rm: 'Asked the resident manager', explained: 'Explained to the owner', budget: 'Budget changed' };
const decideButtons = x => `<button class="btn btn-sm btn-accent" data-pdecide="${x.key}|ok">Cost is fine</button><button class="btn btn-sm" data-pdecide="${x.key}|hold">Hold payment</button><button class="btn btn-sm btn-ghost" data-pdecide="${x.key}|rm">Ask ${RMS[x.b]}</button>`;
const budgetButtons = L => `${isOver(L) ? `<button class="btn btn-sm btn-accent" data-pexplain="${L.bid}">Explain to ${esc(ownerName(L.bid))}</button>` : ''}<button class="btn btn-sm" data-pbudget="${L.bid}">Change budget</button>`;
const budgetForm = L => P.editBudget === L.bid ? `<form class="sp-budget" data-pbudgetform="${L.bid}"><label>November budget <input class="input input-num" name="amount" type="number" min="0" step="any" value="${Math.round(Math.max(L.forecast, L.budget) / 50) * 50}"></label><button class="btn btn-sm btn-accent" type="submit">Save</button><button class="btn btn-sm" type="button" data-pbudget="">Cancel</button><span class="muted">Filled in with the forecast.</span></form>` : '';
const pageHead = sub => head('Spending', sub);

document.addEventListener('click', e => {
  const t = e.target.closest('[data-pdecide],[data-pundo],[data-pbudget],[data-popen],[data-psel],[data-pday],[data-pexplain]'); if (!t) return;
  const d = t.dataset;
  if (d.pdecide) { const [k, v] = d.pdecide.split('|'); P.done[k] = v; saveP(); state.toast = `${DECIDED[v]}.${v === 'rm' ? ' The question is in their day-to-day queue.' : ''}`; if (window.onDecided) window.onDecided(k); }
  if (d.pundo) { delete P.done[d.pundo]; saveP(); }
  if (d.pbudget !== undefined) P.editBudget = d.pbudget || null;
  if (d.popen !== undefined) P.open = P.open === d.popen ? null : d.popen;
  if (d.psel) P.sel = d.psel;
  if (d.pday) P.day = P.day === d.pday ? null : d.pday;
  if (d.pexplain) { const id = d.pexplain, L = ledger(id), dlg = $('#noteDialog'); dlg.dataset.b = id;
    $('#noteTo').textContent = `To ${OWNERS_SEED[B(id).owner].contact}, ${ownerName(id)} · about ${B(id).title}`;
    $('#noteText').value = `November maintenance at ${B(id).title} is ${money(L.spent)} so far against a ${money(L.budget)} budget, and likely to finish near ${money(L.forecast)}. Most of it is ${L.byCat[0] ? `${L.byCat[0].c.name.toLowerCase()} (${money(L.byCat[0].amt)} across ${L.byCat[0].n} jobs)` : 'routine work'}. `;
    dlg.showModal(); $('#noteText').focus(); return; }
  render();
});
document.addEventListener('keydown', e => { const r = e.target.closest?.('[data-popen]'); if (r && r.tagName === 'TR' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); r.click(); } });
document.addEventListener('submit', e => {
  if (e.target.dataset.pbudgetform) { e.preventDefault(); const id = e.target.dataset.pbudgetform, v = +new FormData(e.target).get('amount'); if (!(v > 0)) return;
    const old = state.budgets[id]; state.budgets[id] = Math.round(v); P.editBudget = null; P.done[`over-${id}`] = 'budget'; saveP();
    addActivity(id, 'dollar', 'info', MANAGER.name, `Changed the November maintenance budget from ${money(old)} to ${money(v)}.`);
    state.toast = `${B(id).title} budget is now ${money(v)}. The owner sees the change in Activity.`; persist(); if (window.onDecided) window.onDecided(`over-${id}`); render(); }
  if (e.target.id === 'noteForm') { if (e.submitter?.value !== 'send') return; const dlg = $('#noteDialog'), text = $('#noteText').value.trim(); if (!text) { e.preventDefault(); return; }
    state.threads.unshift({ id: 't' + Date.now().toString(36), b: dlg.dataset.b, ref: `November spending · ${B(dlg.dataset.b).title}`, msgs: [{ from: 'pm', text, when: 'Today, just now' }], seenByOwner: 0 });
    addActivity(dlg.dataset.b, 'chat', 'info', MANAGER.name, 'Explained November spending to the owner.'); P.done[`over-${dlg.dataset.b}`] = 'explained'; saveP();
    state.toast = `Sent to ${ownerName(dlg.dataset.b)}. It shows in their Questions.`; persist(); if (window.onDecided) window.onDecided(`over-${dlg.dataset.b}`); setTimeout(render, 0); }
});
