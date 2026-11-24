/* Variant 1 · Ledger. Axis: density. One accounting table; each building opens to its work orders,
   with the ones that need a decision flagged right where they sit, and decided in place. */
function vLedger() {
  const rows = scopeIds().map(ledger).sort((a, b) => b.gap - a.gap), items = reviewItems();
  const T = k => rows.reduce((s, r) => s + r[k], 0), over = rows.filter(isOver);
  const openItems = b => items.filter(x => x.b === b && !P.done[x.key]);
  const lede = `${scopeIds().length > 1 ? 'Your portfolio is' : `${B(scopeIds()[0]).title} is`} heading for <b>${money(T('forecast'))}</b> against <b>${money(T('budget'))}</b> budgeted. ${over.length ? `${over.length} building${over.length > 1 ? 's are' : ' is'} heading over` : 'Every building is inside its budget'}${items.filter(x => !P.done[x.key]).length ? `, and <b>${items.filter(x => !P.done[x.key]).length} work orders</b> need a decision before they’re paid.` : '.'}`;
  return pageHead(`November maintenance by building · work orders through ${fmtDate(TODAY)} · sample data`) + `<div class="view-body">
    <p class="sp-lede">${lede}</p>
    <section class="card"><div class="card-body flush tbl-wrap"><table class="tbl sp-ledger"><thead><tr><th>Building</th><th class="r">Budget</th><th class="r">Spent</th><th class="r">Forecast</th><th>Against budget</th><th class="r">To decide</th><th aria-hidden="true"></th></tr></thead><tbody>
      ${rows.map(r => { const n = openItems(r.bid).length, open = P.open === r.bid;
        return `<tr class="sp-row ${open ? 'open' : ''}" data-popen="${r.bid}" tabindex="0" aria-expanded="${open}"><td><b>${B(r.bid).title}</b><small>${ownerLong(r.bid)}</small></td>
          <td class="r num">${money(r.budget)}</td><td class="r num">${money(r.spent)}</td><td class="r num"><b>${money(r.forecast)}</b></td>
          <td><div class="sp-against"><div class="sp-mini" aria-hidden="true"><span style="width:${Math.min(r.spent / Math.max(r.budget, r.forecast), 1) * 100}%"></span><span class="${isOver(r) ? 'over' : ''}" style="width:${Math.min(r.rest / Math.max(r.budget, r.forecast), 1) * 100}%"></span><i style="left:${r.budget / Math.max(r.budget, r.forecast) * 100}%"></i></div>${gapPill(r)}</div></td>
          <td class="r">${n ? `<span class="sp-count">${n}</span>` : '<span class="muted">—</span>'}</td><td class="sp-chev" aria-hidden="true">${open ? '▾' : '▸'}</td></tr>
        ${open ? `<tr class="sp-detail"><td colspan="7">${ledgerOpen(r, items.filter(x => x.b === r.bid))}</td></tr>` : ''}`; }).join('')}
      <tr class="sp-total"><td>All ${rows.length} buildings</td><td class="r num">${money(T('budget'))}</td><td class="r num">${money(T('spent'))}</td><td class="r num">${money(T('forecast'))}</td><td>${gapPill({ gap: T('gap'), budget: T('budget') })}</td><td class="r">${items.filter(x => !P.done[x.key]).length || '—'}</td><td></td></tr>
    </tbody></table></div></section>
    <p class="foot-note">Spent: work orders closed since Nov 1. Forecast: spent plus the building’s daily spend over the last 60 days for the ${Math.round(DAYS_LEFT)} days left. Open a building to see every work order behind it.</p></div>`;
}
function ledgerOpen(r, items) {
  const flagged = {}; items.forEach(x => x.jobIds.forEach(id => { flagged[id] = x; }));
  /* Items not attached to one of this month's work orders (split approvals, or October jobs that came back) show as their own blocks. */
  const monthIds = new Set(r.month.map(j => j.id)), splits = items.filter(x => !x.jobIds.some(id => monthIds.has(id)));
  const woLi = j => { const x = flagged[j.id], d = x && P.done[x.key];
    return `<li class="${x && !d ? 'is-flag' : ''}"><span class="mono">${j.id}</span><div><span>${esc(j.title)} · ${place(j.unit)}</span><small>${whoName(j.who)} · ${fmtDate(j.closed)} · ${j.invoice ? `<span class="sp-inv">${icon('file', 'i12')}${j.invoice}</span>` : 'in-house'}</small>
      ${x ? (d ? `<small class="sp-decided">${icon('check', 'i12')} ${DECIDED[d]} · <button class="linkish small" data-pundo="${x.key}">Undo</button></small>` : `<div class="sp-flag"><span class="sp-kind ${x.tone}">${x.kind}</span><span>${x.why}</span><div class="sp-acts">${decideButtons(x)}</div></div>`) : ''}</div><b class="num">${money(j.cost)}</b></li>`; };
  return `<div class="sp-open">
    <div><p class="sp-cats">${r.byCat.map(x => `<span>${x.c.name} <b>${money(x.amt)}</b></span>`).join('<i>·</i>') || 'Nothing billed yet this month.'}</p>
      ${splits.map(x => `<div class="sp-split ${P.done[x.key] ? 'done' : ''}"><div class="sp-flag"><span class="sp-kind ${x.tone}">${x.kind}</span><b>${x.title}</b><span>${x.why}</span></div>${rowsHTML(x.rows)}
        ${P.done[x.key] ? `<small class="sp-decided">${icon('check', 'i12')} ${DECIDED[P.done[x.key]]} · <button class="linkish small" data-pundo="${x.key}">Undo</button></small>` : `<div class="sp-acts">${decideButtons(x)}</div>`}</div>`).join('')}
      <h3>${r.month.length} work orders this month, biggest first</h3><ul class="sp-wos">${r.month.map(woLi).join('') || '<li class="muted">None yet.</li>'}</ul></div>
    <aside><h3>Still open · about ${money(r.openEst)} to come</h3>${r.open.length ? rowsHTML(r.open.map(openRow)) : '<p class="muted">Nothing open.</p>'}
      <h3>Budget</h3><p class="sp-budgetline">${money(r.spent)} spent of ${money(r.budget)} · heading for ${money(r.forecast)}</p><div class="sp-acts">${budgetButtons(r)}</div>${budgetForm(r)}</aside></div>`;
}
