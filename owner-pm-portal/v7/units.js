/* Lucas portal v7 · Units: a unit list you can browse, with a preview of each unit.
   The Unit button opens every unit in scope (needs attention first, then by floor, then common areas), with a search.
   Hover a unit (or tap it on a phone, or move to it with the arrow keys) to see the unit, the tenant and its work order history.
   Click it (or tap it again, or press Enter) to open the unit's full record.
   Tenants, leases and rents are generated sample data, the same for a unit every time. */

/* ---------- sample unit and tenant data ---------- */
const T_FIRST = ['Priyanka', 'Andre', 'Maya', 'Luis', 'Hannah', 'Kwame', 'Sofia', 'Daniel', 'Aisha', 'Tom', 'Mei', 'Jorge', 'Fatima', 'Noah', 'Rosa', 'Ravi', 'Ines', 'Malik', 'Yuki', 'Owen', 'Chloe', 'Samuel', 'Leah', 'Diego', 'Nora', 'Isaac', 'Amara', 'Ben', 'Zoe', 'Hector', 'Lena', 'Victor', 'Ada', 'Felix', 'Tara', 'Gabriel'];
const T_LAST = 'ABCDFGHJKLMNOPRSTVWY';
const UNIT_LAYOUTS = [[0, 'Studio', 430], [1, '1 bedroom', 620], [1, '1 bedroom', 660], [2, '2 bedroom', 840], [2, '2 bedroom', 880], [1, '1 bedroom', 600], [3, '3 bedroom', 1080], [2, '2 bedroom', 820], [1, '1 bedroom', 640], [2, '2 bedroom', 860]];
const YEAR = 365 * DAY;
const monthYear = t => new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
const fullDate = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const UNIT_INFO = {};
function unitInfo(bid, unit) {
  const k = bid + '|' + unit; if (k in UNIT_INFO) return UNIT_INFO[k];
  if (!/^\d/.test(unit)) return (UNIT_INFO[k] = null); // common area: no tenant
  const b = B(bid), r = rng(hashOf(k)), pick = a => a[Math.floor(r() * a.length)];
  const [beds, layout, size] = UNIT_LAYOUTS[Math.max(0, b.letters.indexOf(unit.slice(-1))) % UNIT_LAYOUTS.length];
  const stabilized = b.stabilized === 'mixed' ? r() < .55 : !!b.stabilized;
  const rent = Math.round(b.rent * (.72 + beds * .16 + r() * .18) * (stabilized ? .88 : 1.12) / 5) * 5;
  const info = { floor: parseInt(unit, 10), beds, layout, sqft: size + Math.round(r() * 8) * 5, stabilized, rent };
  if (r() < .04) return (UNIT_INFO[k] = { ...info, vacant: true, since: TODAY - Math.round(5 + r() * 40) * DAY });
  const moveIn = TODAY - Math.round((.4 + r() * r() * 14) * 365) * DAY, term = stabilized && r() < .5 ? 2 : 1;
  let leaseEnd = moveIn; while (leaseEnd <= TODAY) leaseEnd += term * YEAR;
  return (UNIT_INFO[k] = { ...info, vacant: false, tenant: `${pick(T_FIRST)} ${T_LAST[Math.floor(r() * T_LAST.length)]}.`, moveIn, leaseEnd, term,
    household: Math.min(beds + 2, 1 + Math.floor(r() * 3.2)), contact: b.frontDesk && r() < .25 ? 'a note at the front desk' : pick(['text', 'text', 'email', 'a phone call']),
    pets: r() < .22 ? pick(['a dog', 'a cat', 'two cats']) : null });
}
const tenantLine = i => !i ? 'Common area' : i.vacant ? 'Vacant' : i.tenant;
/* One compact block, used in the preview and on the unit's own page. */
function unitFacts(bid, unit, s = unitStats(bid, unit)) {
  const i = unitInfo(bid, unit), b = B(bid);
  const unitBit = i ? `${i.layout} · about ${i.sqft.toLocaleString('en-US')} sq ft · floor ${i.floor}${b.elevator ? '' : ', walk-up'} · ${i.stabilized ? 'rent-stabilized' : 'market rate'}` : `Common area of ${b.title}`;
  const leaseSoon = i && !i.vacant && i.leaseEnd - TODAY < 90 * DAY;
  const tenantBit = !i ? '<p class="muted">No tenant. Work here is charged to the building.</p>'
    : i.vacant ? `<p><b>Vacant</b> since ${fullDate(i.since)}. Last rent ${money(i.rent)} a month.</p>`
    : `<dl class="ufacts"><div><dt>Tenant</dt><dd><b>${i.tenant}</b></dd></div>
        <div><dt>Lives here since</dt><dd>${monthYear(i.moveIn)}</dd></div>
        <div><dt>Lease ends</dt><dd>${fullDate(i.leaseEnd)}${leaseSoon ? ' <span class="chip warn">within 90 days</span>' : ''} <span class="muted">(${i.term}-year)</span></dd></div>
        <div><dt>Rent</dt><dd>${money(i.rent)} a month</dd></div>
        <div><dt>Household</dt><dd>${i.household} ${i.household > 1 ? 'people' : 'person'}${i.pets ? `, ${i.pets}` : ''}</dd></div>
        <div><dt>Prefers</dt><dd>${i.contact}</dd></div></dl>`;
  const flags = [s.open.length ? `<span class="chip warn">${s.open.length} open</span>` : '<span class="chip ok">Nothing open</span>',
    ...s.repeats.map(([c, n]) => `<span class="chip danger">${c.name} ×${n} in 90 days</span>`), ...s.viol.map(v => `<span class="chip danger">HPD Class ${v.cls}</span>`), s.c311.length ? `<span class="chip info">311 ×${s.c311.length}</span>` : ''].join('');
  return { unitBit, tenantBit, flags };
}
/* Unit page: the unit and the tenant, above the stats. */
function unitCard(bid, unit) {
  const f = unitFacts(bid, unit);
  return `<section class="card ucard"><div class="card-body"><p class="ucard-unit">${f.unitBit}</p>${f.tenantBit}<div class="row-meta" style="margin-top:10px">${f.flags}</div></div></section>`;
}

/* ---------- the picker ---------- */
state.upick = { open: false, q: '', hover: null, tapped: null }; // tapped: on touch screens, the unit shown by the last tap (a second tap opens it)
const canHover = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const upickScore = r => r.s.open.length + r.s.repeats.length * 2 + r.s.viol.length * 2;
function upickRows() {
  const multi = scopeIds().length > 1;
  return unitIndex().map(r => ({ ...r, key: `${r.b}|${r.unit}`, s: unitStats(r.b, r.unit), multi }));
}
function upickGroups(rows) {
  const q = state.upick.q.trim().toLowerCase();
  if (q) rows = rows.filter(r => `${r.unit} ${place(r.unit)} ${tenantLine(unitInfo(r.b, r.unit))} ${B(r.b).title}`.toLowerCase().includes(q));
  const hot = rows.filter(upickScore).sort((a, b) => upickScore(b) - upickScore(a)), groups = [];
  if (hot.length && !q) groups.push([`Needs attention (${hot.length})`, hot]);
  const byB = {}; rows.forEach(r => (byB[r.b] = byB[r.b] || []).push(r));
  Object.entries(byB).forEach(([bid, rs]) => {
    const floors = {}; rs.filter(r => /^\d/.test(r.unit)).forEach(r => { const f = parseInt(r.unit, 10); (floors[f] = floors[f] || []).push(r); });
    const pre = rs[0].multi ? `${B(bid).title} · ` : '';
    Object.keys(floors).sort((a, b) => a - b).forEach(f => groups.push([`${pre}Floor ${f}`, floors[f]]));
    const spots = rs.filter(r => !/^\d/.test(r.unit)); if (spots.length) groups.push([`${pre}Common areas`, spots]);
  });
  return { groups, n: rows.length };
}
function upickList(rows) {
  const { groups, n } = upickGroups(rows);
  if (!n) return '<p class="upick-empty">No unit or tenant matches that.</p>';
  return groups.map(([label, rs]) => `<div class="upick-group" role="presentation">${label}</div>` + rs.map(r => {
    const i = unitInfo(r.b, r.unit);
    return `<button type="button" class="upick-item ${state.upick.hover === r.key ? 'on' : ''}" role="option" aria-selected="${state.upick.hover === r.key}" data-upickitem="${attr(r.key)}">
      <b>${esc(r.unit)}</b><span class="upick-who ${i && !i.vacant ? '' : 'muted'}">${esc(tenantLine(i))}${r.multi && /^\d/.test(r.unit) ? ` <small>${B(r.b).title}</small>` : ''}</span>
      <span class="upick-marks">${r.s.open.length ? `<i class="m warn" title="${r.s.open.length} open">${r.s.open.length}</i>` : ''}${r.s.viol.length ? '<i class="m bad" title="Open HPD violation">HPD</i>' : ''}${r.s.repeats.length ? '<i class="m bad" title="The same problem 3 or more times in 90 days">Repeat</i>' : ''}</span></button>`;
  }).join('')).join('');
}
function upickPreview(key) {
  if (!key) return '<div class="upick-hint">Point at a unit to see the tenant and its work orders.<br>Click it to open the unit.</div>';
  const [bid, ...u] = key.split('|'), unit = u.join('|'), s = unitStats(bid, unit), f = unitFacts(bid, unit, s);
  const jobs = [...s.open, ...s.closed].slice(0, 6);
  return `<div class="upick-pv"><div class="upick-pvhead"><h3>${esc(place(unit))}</h3><span class="muted">${B(bid).title}</span></div>
    <p class="ucard-unit">${f.unitBit}</p>${f.tenantBit}<div class="row-meta">${f.flags}</div>
    <h4>Work order history <span class="muted">· ${s.js.length} in 12 months, ${money(s.spend)} spent</span></h4>
    <ul class="upick-wos">${jobs.map(j => `<li><span class="mono">${fmtDate(j.created)}</span><span>${esc(j.title)}<small>${whoName(j.who)} · ${j.closed ? `fixed in ${fmtAge((j.closed - j.created) / DAY)}` : `<b class="flag">open ${fmtAge(daysAgo(j.created))}</b>`}</small></span><b class="num">${j.closed ? money(j.cost) : '—'}</b></li>`).join('') || '<li class="muted">No work orders in the last 12 months.</li>'}</ul>
    ${s.js.length > jobs.length ? `<p class="muted small">and ${s.js.length - jobs.length} more on the unit’s page.</p>` : ''}
    <button type="button" class="btn btn-sm btn-accent" data-upickopen="${attr(key)}">Open ${esc(place(unit))} →</button></div>`;
}
/* Replaces v6's plain dropdown. */
function unitPicker(selected) {
  const rows = upickRows(), cur = selected && state.unit ? `${state.unit[0]}|${state.unit[1]}` : null;
  const curInfo = cur ? unitInfo(state.unit[0], selected) : null;
  const apts = rows.filter(r => /^\d/.test(r.unit)).length;
  if (state.upick.open && !state.upick.hover) state.upick.hover = cur;
  return `<div class="upick ${state.upick.open ? 'open' : ''}"><span class="upick-label">Unit</span>
    <button type="button" class="select upick-btn" data-upicktoggle aria-haspopup="listbox" aria-expanded="${state.upick.open}">${cur ? `<b>${esc(place(selected))}</b><span class="muted">${esc(tenantLine(curInfo))}</span>` : `Choose from ${apts} apartment${apts === 1 ? '' : 's'}${rows.length > apts ? ` and ${rows.length - apts} common area${rows.length - apts === 1 ? '' : 's'}` : ''}`}</button>
    ${state.upick.open ? `<div class="upick-panel" role="dialog" aria-label="Units">
      <div class="upick-side"><input class="input" id="upickq" type="search" placeholder="Find a unit or tenant" value="${attr(state.upick.q)}" autocomplete="off" aria-label="Find a unit or tenant">
        <div class="upick-scroll" role="listbox" aria-label="Units" id="upickList">${upickList(rows)}</div></div>
      <div class="upick-preview" id="upickPreview" aria-live="polite">${upickPreview(state.upick.hover)}</div></div>` : ''}</div>`;
}
const upickShow = key => {
  if (!key || state.upick.hover === key) return; state.upick.hover = key;
  $$('.upick-item').forEach(el => { const on = el.dataset.upickitem === key; el.classList.toggle('on', on); el.setAttribute('aria-selected', on); });
  const pv = $('#upickPreview'); if (pv) { pv.innerHTML = upickPreview(key); pv.scrollTop = 0; }
};
const upickOpenUnit = key => { const [bid, ...u] = key.split('|'); state.upick = { open: false, q: '', hover: null, tapped: null };
  if (state.tab === 'building' && bid !== state.building) { openBuilding(bid, 'units', [bid, u.join('|')]); return; }
  state.unit = [bid, u.join('|')]; render(); $('.upick-btn')?.focus(); };

/* Hover and keyboard focus show the preview; click opens (on touch, the first tap previews). Capture phase, so app.js's own click handler never sees these. */
document.addEventListener('mouseover', e => { const it = e.target.closest?.('[data-upickitem]'); if (it && canHover()) upickShow(it.dataset.upickitem); });
document.addEventListener('focusin', e => { const it = e.target.closest?.('[data-upickitem]'); if (it) upickShow(it.dataset.upickitem); });
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-upicktoggle]')) { e.stopPropagation(); state.upick.open = !state.upick.open; state.upick.q = ''; state.upick.tapped = null; render(); if (state.upick.open) $('#upickq')?.focus(); return; }
  const it = t.closest('[data-upickitem]');
  if (it) { e.stopPropagation(); const k = it.dataset.upickitem; if (!canHover() && state.upick.tapped !== k) { state.upick.tapped = k; upickShow(k); $('#upickPreview')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; } upickOpenUnit(k); return; }
  const op = t.closest('[data-upickopen]'); if (op) { e.stopPropagation(); upickOpenUnit(op.dataset.upickopen); return; }
  if (state.upick.open && !t.closest('.upick')) { state.upick.open = false; render(); }
}, true);
document.addEventListener('input', e => {
  if (e.target.id !== 'upickq') return; state.upick.q = e.target.value;
  $('#upickList').innerHTML = upickList(upickRows());
});
document.addEventListener('keydown', e => {
  if (!state.upick.open || !e.target.closest?.('.upick')) return;
  const items = $$('.upick-item'), i = items.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); state.upick.open = false; render(); $('.upick-btn')?.focus(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = items[e.key === 'ArrowDown' ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1)]; n?.focus(); n?.scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'Enter' && e.target.id === 'upickq' && items[0]) { e.preventDefault(); upickOpenUnit(items[0].dataset.upickitem); }
});
