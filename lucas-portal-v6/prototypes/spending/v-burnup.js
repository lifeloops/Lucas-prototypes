/* Variant 3 · Burn-up. Axis: time. One small chart per building: November's spend day by day against the budget,
   with the projection to Nov 30. Under it, a strip of days: click a day to see the work orders that made it. */
function vBurnup() {
  const items = reviewItems(), rows = scopeIds().map(ledger).sort((a, b) => b.gap / b.budget - a.gap / a.budget);
  const over = rows.filter(isOver);
  return pageHead(`November, day by day · work orders through ${fmtDate(TODAY)} · sample data`) + `<div class="view-body">
    <p class="sp-lede">Day ${DAY_NOW} of 30. ${over.length ? `<b>${over.length} building${over.length > 1 ? 's are' : ' is'}</b> on a line that crosses the budget before Nov 30.` : 'Every building’s line stays under its budget.'} Click a day to see what was spent.</p>
    <div class="bu-grid">${rows.map(L => burnCard(L, items.filter(x => x.b === L.bid))).join('')}</div>
    <p class="foot-note">Solid line: what’s been spent each day so far, added up. Dashed line: where it’s heading at the building’s usual daily spend. Thin diagonal: an even pace that lands exactly on budget. Amber days hold a work order that needs a decision.</p></div>`;
}
function burnCard(L, items) {
  const daily = Array.from({ length: 31 }, () => 0), jobsByDay = {};
  L.month.forEach(j => { const d = Math.min(30, Math.max(1, Math.ceil((j.closed - MONTH_START) / DAY))); daily[d] += j.cost; (jobsByDay[d] = jobsByDay[d] || []).push(j); });
  const cum = [0]; for (let d = 1; d <= DAY_NOW; d++) cum[d] = cum[d - 1] + daily[d];
  const flagged = {}; items.forEach(x => x.jobIds.forEach(id => { flagged[id] = x; }));
  const W = 560, H = 120, l = 8, t = 18, max = Math.max(L.budget, L.forecast) * 1.15;
  const x = d => l + d / 30 * W, y = v => t + H - v / max * H, over = isOver(L);
  const line = cum.map((v, d) => `${d ? 'L' : 'M'}${x(d).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const svg = `<svg viewBox="0 0 ${l * 2 + W} ${t + H + 6}" class="bu-chart" role="img" aria-label="${attr(`${B(L.bid).title}: ${money(L.spent)} spent by Nov ${DAY_NOW}, heading for ${money(L.forecast)} against a ${money(L.budget)} budget`)}">
    <line class="bu-pace" x1="${x(0)}" y1="${y(0)}" x2="${x(30)}" y2="${y(L.budget)}"/>
    <line class="bu-budget" x1="${x(0)}" x2="${x(30)}" y1="${y(L.budget)}" y2="${y(L.budget)}"/><text class="bu-label" x="${x(0) + 2}" y="${y(L.budget) - 5}">Budget ${money(L.budget)}</text>
    <path class="bu-area" d="${line}L${x(DAY_NOW)},${y(0)}L${x(0)},${y(0)}Z"/><path class="bu-line" d="${line}"/>
    <line class="bu-proj ${over ? 'over' : ''}" x1="${x(DAY_NOW)}" y1="${y(L.spent)}" x2="${x(30)}" y2="${y(L.forecast)}"/>
    <circle class="bu-now" cx="${x(DAY_NOW)}" cy="${y(L.spent)}" r="3.5"/><circle class="bu-end ${over ? 'over' : ''}" cx="${x(30)}" cy="${y(L.forecast)}" r="3.5"/>
    <text class="bu-label end" x="${x(30) - 2}" y="${y(L.forecast) + (L.forecast > L.budget ? -7 : 14)}" text-anchor="end">Likely ${money(L.forecast)}</text></svg>`;
  const dmax = Math.max(...daily, 1), sel = P.day && P.day.startsWith(L.bid + '|') ? +P.day.split('|')[1] : null;
  const strip = `<div class="bu-days" role="group" aria-label="Days in November">${Array.from({ length: 30 }, (_, i) => { const d = i + 1, js = jobsByDay[d] || [], fl = js.some(j => flagged[j.id] && !P.done[flagged[j.id].key]);
    return d > DAY_NOW ? `<span class="bu-day future"></span>` : `<button class="bu-day ${fl ? 'is-flag' : ''} ${sel === d ? 'sel' : ''}" data-pday="${L.bid}|${d}" ${js.length ? '' : 'disabled'} aria-label="Nov ${d}: ${money(daily[d])}, ${js.length} work order${js.length === 1 ? '' : 's'}"><span style="height:${Math.max(js.length ? 8 : 0, daily[d] / dmax * 100)}%"></span></button>`; }).join('')}</div>
    <div class="bu-ticks"><span>Nov 1</span><span>8</span><span>15</span><span>22</span><span>30</span></div>`;
  const dayList = sel ? `<div class="bu-open"><h3>Nov ${sel} · ${money(daily[sel])} across ${(jobsByDay[sel] || []).length} work order${(jobsByDay[sel] || []).length === 1 ? '' : 's'}</h3><ul class="sp-wos">${(jobsByDay[sel] || []).map(j => { const f = flagged[j.id], d = f && P.done[f.key];
      return `<li class="${f && !d ? 'is-flag' : ''}"><span class="mono">${j.id}</span><div><span>${esc(j.title)} · ${place(j.unit)}</span><small>${whoName(j.who)} · ${j.invoice ? `<span class="sp-inv">${icon('file', 'i12')}${j.invoice}</span>` : 'in-house'}</small>
        ${f ? (d ? `<small class="sp-decided">${icon('check', 'i12')} ${DECIDED[d]} · <button class="linkish small" data-pundo="${f.key}">Undo</button></small>` : `<div class="sp-flag"><span class="sp-kind ${f.tone}">${f.kind}</span><span>${f.why}</span><div class="sp-acts">${decideButtons(f)}</div></div>`) : ''}</div><b class="num">${money(j.cost)}</b></li>`; }).join('')}</ul></div>` : '';
  return `<section class="card bu-card ${over ? 'over' : ''}"><div class="card-body">
    <div class="bu-head"><div><b>${B(L.bid).title}</b><small>${ownerLong(L.bid)}</small></div><div class="bu-say"><span class="num">${money(L.spent)} <small>so far</small></span>${gapPill(L)}</div></div>
    ${svg}${strip}${dayList}
    ${over ? `<div class="sp-acts">${budgetButtons(L)}</div>${budgetForm(L)}` : ''}</div></section>`;
}
