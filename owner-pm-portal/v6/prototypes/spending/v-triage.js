/* Variant 2 · Triage. Axis: interaction model. A two-pane inbox of money decisions, ranked by dollars at stake.
   Pick one on the left, see its evidence on the right, decide, and the next one opens. */
function triageItems() {
  const over = scopeIds().map(ledger).filter(isOver).map(L => ({ key: `over-${L.bid}`, kind: 'Heading over budget', tone: 'bad', b: L.bid, amount: L.gap, L,
    title: `${B(L.bid).title} will likely finish ${money(L.gap)} over`, why: `${money(L.spent)} spent of a ${money(L.budget)} budget with ${Math.round(DAYS_LEFT)} days left.` }));
  return [...over, ...reviewItems()].sort((x, y) => y.amount - x.amount);
}
function vTriage() {
  const all = triageItems(), open = all.filter(x => !P.done[x.key]), done = all.filter(x => P.done[x.key]);
  if (!open.some(x => x.key === P.sel)) P.sel = open[0]?.key ?? null;
  const sel = all.find(x => x.key === P.sel), stake = open.reduce((s, x) => s + x.amount, 0);
  const li = x => `<button class="tri-item ${x.key === P.sel ? 'sel' : ''}" data-psel="${x.key}" aria-pressed="${x.key === P.sel}">
      <span class="sp-kind ${x.tone}">${x.kind}</span><b class="num">${money(x.amount)}</b><span class="tri-title">${x.title}</span><small>${B(x.b).title}</small></button>
      ${x.key === P.sel ? `<div class="tri-inline">${triDetail(x)}</div>` : ''}`;
  return pageHead(`Money decisions · work orders through ${fmtDate(TODAY)} · sample data`) + `<div class="view-body">
    <div class="tri-stats"><div><b>${open.length}</b><span>to decide</span></div><div><b class="num">${money(stake)}</b><span>at stake</span></div><div><b>${done.length}</b><span>decided</span></div></div>
    <div class="tri">
      <nav class="tri-list" aria-label="Decisions">${open.map(li).join('') || '<p class="tri-empty">Nothing left to decide. Every cost in the last 30 days has been looked at.</p>'}
        ${done.length ? `<details class="tri-done"><summary>${done.length} decided</summary>${done.map(x => `<div><span>${x.title}</span><small>${DECIDED[P.done[x.key]]}</small><button class="linkish small" data-pundo="${x.key}">Undo</button></div>`).join('')}</details>` : ''}</nav>
      <section class="tri-pane card" aria-live="polite">${sel && !P.done[sel.key] ? `<div class="card-body tri-enter" key="${sel.key}">${triDetail(sel)}</div>` : '<div class="card-body tri-blank">Pick a decision on the left.</div>'}</section>
    </div></div>`;
}
function triDetail(x) {
  if (x.L) { const L = x.L, max = Math.max(L.budget, L.forecast);
    return `<div class="tri-head"><span class="sp-kind ${x.tone}">${x.kind}</span><h2>${x.title}</h2><p>${ownerLong(L.bid)} · ${x.why}</p></div>
      <div class="tri-bar" aria-hidden="true"><span style="width:${L.spent / max * 100}%"></span><span class="over" style="width:${L.rest / max * 100}%"></span><i style="left:${L.budget / max * 100}%"></i></div>
      <dl class="tri-nums"><div><dt>Budget</dt><dd>${money(L.budget)}</dd></div><div><dt>Spent so far</dt><dd>${money(L.spent)}</dd></div><div><dt>Expected rest of month</dt><dd>${money(L.rest)}</dd></div><div><dt>Forecast</dt><dd><b>${money(L.forecast)}</b></dd></div></dl>
      <h3>Where it went</h3><p class="sp-cats">${L.byCat.map(c => `<span>${c.c.name} <b>${money(c.amt)}</b> (${c.n})</span>`).join('<i>·</i>')}</p>
      <h3>Biggest work orders this month</h3>${rowsHTML(L.month.slice(0, 5).map(woRow))}
      ${L.open.length ? `<h3>Still open · about ${money(L.openEst)}</h3>${rowsHTML(L.open.map(openRow))}` : ''}
      <div class="sp-acts tri-acts">${budgetButtons(L)}<button class="btn btn-sm btn-ghost" data-pdecide="${x.key}|expected">It’s expected</button></div>${budgetForm(L)}`; }
  return `<div class="tri-head"><span class="sp-kind ${x.tone}">${x.kind}</span><h2>${x.title}</h2><p>${B(x.b).title} · ${ownerLong(x.b)}</p></div>
    <p class="tri-why">${x.why}</p>${rowsHTML(x.rows)}<div class="sp-acts tri-acts">${decideButtons(x)}</div>`;
}
DECIDED.expected = 'Marked as expected';
