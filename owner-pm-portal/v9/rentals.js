/* Lucas portal v9 · Rentals: Returns, Plan, Renting and Repairs.
   Adapted from the "Owner Portal, Updated" prototype (one owner, one apartment) to owners of whole buildings.
   v9 brings back what v8 dropped from that prototype: your time and a comparison return on Returns, the
   "Is renting worth it?" figures, board approvals and per-building access rules on Plan, Plan A, owners acting
   on plans and listings, Post everywhere, the Repairs tab, and links that keep the page in the address bar.
   Rents, vacancies and leases come from units.js; repair costs are the real work orders. Mortgage, tax, payroll,
   utilities, insurance, inquiries and showings are generated sample data. Loads after units.js, before spending.js. */
(() => {
  const D0 = new Date(TODAY).setHours(0, 0, 0, 0);
  const at = n => D0 + n * DAY, dayNo = t => Math.round((new Date(t).setHours(0, 0, 0, 0) - D0) / DAY);
  const sd = n => new Date(at(n)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const wd = n => new Date(at(n)).toLocaleDateString('en-US', { weekday: 'short' });
  const sum = a => a.reduce((s, x) => s + x, 0);
  const seeded = k => rng(hashOf(k));
  const st = (tone, w) => `<span class="rst ${tone}">${w}</span>`;
  const signed = r => `${r >= 0 ? '+' : '−'}${Math.abs(r * 100).toFixed(1)}%`;
  const owner = bid => state.owners[B(bid).owner];
  const crewName = bid => isOwner() ? 'In-house crew' : PEOPLE[B(bid).crew[0]].name;
  const actor = bid => isOwner() ? owner(bid).name : MANAGER.name;
  const unitsIn = bid => unitsOf(B(bid));
  const num = (s, fb) => { const v = Number(s); return isFinite(v) && v >= 0 ? v : fb; };
  const R = { period: 'year', hours: '4', rate: '40', compare: '4', planShow: 'all', planKey: null, closer: 'all', rentKey: null, option: {}, asked: {}, plans: null,
    listing: store.get('renting', {}) || {}, posted: {}, confirmed: {} };
  const save = () => { store.set('plans', R.plans); store.set('renting', R.listing); };

  /* ================= money ================= */
  const potential = bid => sum(unitsIn(bid).map(u => unitInfo(bid, u).rent)); // a month, every apartment rented
  const FIXED = [['debt', 'Mortgage', .24], ['tax', 'Property tax', .205], ['payroll', 'Payroll', .11], ['util', 'Heat, water and power', .085], ['ins', 'Insurance', .034]];
  const FIXED_HOW = { debt: 'Loan payments', tax: 'NYC Department of Finance', payroll: 'Resident manager and crew', util: 'Fuel, water and common-area power', ins: 'Building policy' };
  const fixedFor = bid => { const r = seeded('fin' + bid), P = potential(bid); return FIXED.map(([id, label, s]) => ({ id, label, amt: Math.round(P * s * (.92 + r() * .16) / 10) * 10 })); };
  const MGMT = .04;
  /* What the owner put in: about 35% of a value of 9 years of full rent, 80% at purchase and 20% capital work since (sample). */
  const equity = bid => Math.round(potential(bid) * 12 * 9 * .35 / 1000) * 1000;
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
  const MCACHE = {};
  function months(bid) {
    if (MCACHE[bid]) return MCACHE[bid];
    const P = potential(bid), fx = sum(fixedFor(bid).map(f => f.amt)), r = seeded('vac' + bid), empty = turnovers(bid).filter(t => t.status === 'vacant');
    return (MCACHE[bid] = MONTH_NAMES.map((label, m) => {
      const s = new Date(2026, m, 1).getTime(), e = m === 10 ? TODAY : new Date(2026, m + 1, 1).getTime(), dim = (new Date(2026, m + 1, 1) - s) / DAY, f = (e - s) / DAY / dim;
      const now = empty.map(t => ({ t, days: Math.max(0, (e - Math.max(s, t.i.since)) / DAY) })).filter(x => x.days > 0);
      const vac = Math.round(P * f * (.008 + r() * .014) + sum(now.map(x => x.t.i.rent / dim * x.days)));
      const repairs = sum(state.jobs.filter(j => j.b === bid && j.closed && j.closed >= s && j.closed < e).map(j => j.cost));
      const rent = P * f - vac, mgmt = rent * MGMT, out = fx * f + repairs + mgmt;
      return { label: m === 10 ? 'Nov 1–16' : label, f, potential: P * f, vac, rent, repairs, mgmt, fixed: fx * f, out, net: rent - out, empty: now.length };
    }));
  }
  const typicalRepairs = bid => sum(state.jobs.filter(j => j.b === bid && j.closed && daysAgo(j.closed) <= 365).map(j => j.cost)) / 12;
  const timeMonth = () => Math.round(num(R.hours, 0) * num(R.rate, 0));
  function statement(ids) {
    const per = { month: { span: 'November 1 to 16', ms: ids.map(id => [months(id)[10]]), yearFrac: 15.4 / 365 },
      year: { span: 'January 1 to November 16', ms: ids.map(id => months(id)), yearFrac: (TODAY - new Date(2026, 0, 1)) / DAY / 365 },
      full: { span: 'A month with every apartment rented', ms: ids.map(id => [{ f: 1, potential: potential(id), vac: 0, rent: potential(id), repairs: typicalRepairs(id), mgmt: potential(id) * MGMT }]), yearFrac: 1 / 12 } }[R.period];
    const f = sum(per.ms[0].map(m => m.f)), tot = k => sum(per.ms.flat().map(m => m[k])), lines = [];
    lines.push({ label: 'Rent if fully rented', how: `${ids.reduce((s, id) => s + unitsIn(id).length, 0)} apartments`, amount: tot('potential'), kind: 'income' });
    if (tot('vac') > 0) { const nowEmpty = ids.reduce((s, id) => s + turnovers(id).filter(t => t.status === 'vacant').length, 0);
      lines.push({ label: 'Empty apartments', how: R.period === 'year' ? `Turnover between tenants, and the ${nowEmpty} empty now` : `${nowEmpty} empty now`, amount: -tot('vac'), kind: 'loss' }); }
    const fixed = FIXED.map(([id, label]) => ({ label, how: FIXED_HOW[id], amount: -sum(ids.map(bid => fixedFor(bid).find(x => x.id === id).amt)) * f, kind: 'cost' }));
    const nJobs = R.period === 'full' ? null : state.jobs.filter(j => ids.includes(j.b) && j.closed && j.closed >= (R.period === 'month' ? MONTH_START : new Date(2026, 0, 1).getTime())).length;
    const tm = timeMonth(), costs = [...fixed, { label: 'Repairs', how: nJobs == null ? 'A usual month, from the last 12' : `${nJobs.toLocaleString('en-US')} work orders`, amount: -tot('repairs'), kind: 'cost' },
      { label: 'Management', how: `${MANAGER.org}, 4% of rent collected`, amount: -tot('mgmt'), kind: 'cost' }];
    if (tm > 0) costs.push({ label: 'Your time', how: `${num(R.hours, 0)} h a month at $${num(R.rate, 0)}${f > 1.05 ? `, ${f.toFixed(1)} months` : ''}`, amount: -tm * f, kind: 'cost' });
    const collected = tot('rent'), profit = collected + sum(costs.map(c => c.amount));
    return { span: per.span, lines, costs, collected, profit, time: tm * f, yearly: profit / per.yearFrac, invested: sum(ids.map(equity)) };
  }
  function waterfall(s) {
    const rows = [...s.lines, { label: 'Rent collected', amount: s.collected, kind: 'total' }, ...s.costs, { label: s.profit >= 0 ? 'Profit' : 'Loss', how: 'What the owner kept, after the mortgage', amount: s.profit, kind: 'total' }];
    let run = 0; const placed = rows.map(r => { if (r.kind === 'total') return { r, from: 0, to: r.amount }; const from = run; run += r.amount; return { r, from, to: run }; });
    const lo = Math.min(0, ...placed.map(x => Math.min(x.from, x.to))), hi = Math.max(...placed.map(x => Math.max(x.from, x.to))), X = v => (v - lo) / (hi - lo) * 100;
    return `<ol class="r-stmt">${placed.map(({ r, from, to }) => { const total = r.kind === 'total', w = Math.max(.6, Math.abs(X(to) - X(from)));
      const color = r.kind === 'income' ? 'var(--chart-neutral, var(--seq-2))' : r.kind === 'loss' ? 'var(--warning)' : total ? (r.amount >= 0 ? 'var(--brand-500)' : 'var(--danger)') : 'var(--edge)';
      return `<li class="${total ? 'total' : r.kind}"><div><div class="lab">${r.label}</div>${r.how ? `<div class="muted small">${r.how}</div>` : ''}</div>
        <div class="track" aria-hidden="true">${lo < 0 ? `<span class="zero" style="left:${X(0)}%"></span>` : ''}<span class="bar" style="left:${X(Math.min(from, to))}%;width:${w}%;background:${color}"></span></div>
        <div class="amt num">${r.kind === 'income' || total ? money(r.amount) : '−' + money(Math.abs(r.amount))}</div></li>`; }).join('')}</ol>`;
  }
  const SINCE = [['rent', 'Rent roll', .026, 'Renewals at the Rent Guidelines Board increase, new leases at market'], ['tax', 'Property tax', .059, 'New assessment'], ['ins', 'Insurance', .178, 'Renewed in July'],
    ['util', 'Heat, water and power', .064, 'Fuel oil and water rates'], ['payroll', 'Payroll', .04, 'Union contract step']];
  const field = (id, label, val, pre, post) => `<div class="r-field"><label for="${id}">${label}</label><div class="r-in">${pre || ''}<input class="input" type="text" inputmode="decimal" id="${id}" value="${attr(val)}">${post || ''}</div></div>`;
  function tabReturns() {
    const ids = scopeIds(), s = statement(ids), ret = s.yearly / s.invested, tm = timeMonth(), hours = num(R.hours, 0);
    const P = sum(ids.map(potential)), fx = sum(ids.map(id => sum(fixedFor(id).map(f => f.amt)))), rep = sum(ids.map(typicalRepairs));
    const units = ids.reduce((n, id) => n + unitsIn(id).length, 0), empty = ids.flatMap(id => turnovers(id).filter(t => t.status === 'vacant')), leaving = ids.flatMap(id => turnovers(id).filter(t => t.status === 'leaving'));
    const occ = 1 - empty.length / units, breakEvenOcc = (fx + rep + tm) / (P * (1 - MGMT));
    /* Is renting worth it? From a month with every apartment rented, after the owner's time. */
    const keep = P * (1 - MGMT) - fx - rep - tm, keepYear = keep * 12 / s.invested, breakEvenRent = (fx + rep + tm) / (units * (1 - MGMT)), avgAsk = P / units;
    const fixedPerApt = fx / units, earnBack = keep > 0 ? Math.ceil(fixedPerApt / (keep / units)) : null, cmp = num(R.compare, 0) / 100, gap = keepYear - cmp;
    const ms = MONTH_NAMES.map((_, m) => { const rows = ids.map(id => months(id)[m]); return { label: rows[0].label, rent: sum(rows.map(r => r.rent)), out: sum(rows.map(r => r.out)), net: sum(rows.map(r => r.net)), empty: sum(rows.map(r => r.empty)) }; });
    const nowAmt = { rent: P, ...Object.fromEntries(FIXED.map(([id]) => [id, sum(ids.map(bid => fixedFor(bid).find(x => x.id === id).amt))])) };
    const periodBtns = `<div class="seg" role="group" aria-label="Period">${[['month', 'This month'], ['year', 'This year'], ['full', 'Fully rented']].map(([k, l]) => `<button data-rr-period="${k}" aria-pressed="${R.period === k}">${l}</button>`).join('')}</div>`;
    return head('Returns', `${scopeLabel().replace(/^./, c => c.toUpperCase())} · ${units} apartments · sample figures except repairs, which are the work orders`, periodBtns) + `<div class="view-body">
      <div class="r-grid2"><section class="card"><div class="card-body"><div class="r-cardhead"><h2>Where the rent goes</h2><p class="muted small">${s.span}</p></div>${waterfall(s)}</div></section>
        <div class="r-col"><section class="card"><div class="card-body">
          <div class="muted small">${s.profit >= 0 ? 'Profit' : 'Loss'} · ${s.span}</div><div class="r-fig num">${money(s.profit)}</div>
          <div class="muted small">${money(s.collected)} rent − ${money(-sum(s.costs.filter(c => c.label !== 'Your time').map(c => c.amount)))} costs${s.time > 0 ? ` − ${money(s.time)} your time` : ''}</div>
          <div class="r-sep"><div class="muted small">Return, per year at this pace</div><div class="r-fig num">${(ret * 100).toFixed(1)}%</div>
          <div class="muted small">${money(s.yearly)} a year ÷ ${money(s.invested)} put in</div></div>
          <dl class="r-kv"><dt>Down payments at purchase</dt><dd class="num">${money(s.invested * .8)}</dd><dt>Capital work since</dt><dd class="num">${money(s.invested * .2)}</dd></dl>
          <p class="muted small" style="margin:10px 0 0">What the owner put in, across ${ids.length} building${ids.length === 1 ? '' : 's'} (sample).</p></div></section>
          <section class="card"><div class="card-body"><div class="r-cardhead"><h2>Your time</h2><p class="muted small">Counted as a cost</p></div>
            <div class="r-fields">${field('rr-hours', 'Hours a month', R.hours, '', ' h')}${field('rr-rate', 'Your hour is worth', R.rate, '$ ')}</div>
            <p class="muted small" style="margin:12px 0 0">${money(tm)} a month, ${money(tm * 12)} a year</p></div></section>
          <section class="card"><div class="card-body"><div class="r-cardhead"><h2>Empty now</h2><p class="muted small">${empty.length} of ${units} apartments · ${(occ * 100).toFixed(1)}% rented · costs are covered at ${(breakEvenOcc * 100).toFixed(0)}%</p></div>
          ${empty.length ? `<ul class="r-list">${empty.slice(0, 4).map(t => `<li><b>${place(t.unit)}</b><span class="muted">${B(t.bid).title} · ${Math.round((TODAY - t.i.since) / DAY)} days</span><span class="num">${money(t.i.rent)}</span></li>`).join('')}</ul>
          <button class="linkish small" data-tab="renting" style="margin-top:10px">Ways to rent them sooner →</button>` : '<p class="muted">Every apartment is rented.</p>'}</div></section></div></div>
      <section class="card"><div class="card-body"><div class="r-cardhead"><h2>Is renting worth it?</h2><p class="muted small">From a month with every apartment rented, after your time</p></div>
        <div class="r-worth">${[['You keep', money(keep), `a month, ${(keepYear * 100).toFixed(1)}% a year`],
          ['Rent that covers costs', money(breakEvenRent), `per apartment a month; you ask ${money(avgAsk)} on average`],
          ['An empty apartment costs', money(fixedPerApt), earnBack ? `a month in fixed costs; ${earnBack} rented month${earnBack === 1 ? '' : 's'} to earn back` : 'a month in fixed costs; never earned back'],
          ['Each hour you spend', hours > 0 ? money((keep + tm) / hours) : '–', 'earned, before your time']].map(([l, v, m]) => `<div><div class="muted small">${l}</div><div class="r-fig num">${v}</div><div class="muted small">${m}</div></div>`).join('')}</div>
        <div class="r-foot">${field('rr-compare', 'Compare with', R.compare, '', ' % a year elsewhere')}<p class="r-verdict">${st(gap >= 0 ? 'good' : 'warn', gap >= 0 ? 'Ahead' : 'Behind')} Fully rented, ${ids.length > 1 ? 'these buildings return' : `${B(ids[0]).title} returns`} ${(keepYear * 100).toFixed(1)}%, ${Math.abs(gap * 100).toFixed(1)} points ${gap >= 0 ? 'more' : 'less'} than ${(cmp * 100).toFixed(1)}%.
          ${leaving.length ? `<span class="muted">Each point of vacancy costs ${money(P * 12 * .01)} a year; ${leaving.length} more apartment${leaving.length === 1 ? ' is' : 's are'} about to empty.</span>` : ''}</p></div></div></section>
      <section class="card"><div class="card-body"><div class="r-cardhead"><h2>Month by month</h2><p class="muted small">2026, ${scopeLabel()}${tm ? ', before your time' : ''}</p></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Month</th><th class="r">Rent in</th><th class="r">Costs</th><th class="r">Profit</th></tr></thead><tbody>
        ${ms.map(m => `<tr><td>${m.label}${m.empty ? ` <span class="chip warn">${m.empty} empty</span>` : ''}</td><td class="r num">${money(m.rent)}</td><td class="r num muted">−${money(m.out)}</td><td class="r num" style="font-weight:600;${m.net < 0 ? 'color:var(--danger-ink)' : ''}">${money(m.net)}</td></tr>`).join('')}
        </tbody><tfoot><tr><td>Year so far</td><td class="r num">${money(sum(ms.map(m => m.rent)))}</td><td class="r num">−${money(sum(ms.map(m => m.out)))}</td><td class="r num">${money(sum(ms.map(m => m.net)))}</td></tr></tfoot></table></div></div></section>
      <section class="card"><div class="card-body"><div class="r-cardhead"><h2>Since last year</h2><p class="muted small">Rent ${signed(SINCE[0][2])}, insurance ${signed(SINCE[2][2])}</p></div>
        <dl class="r-kv wide">${SINCE.map(([id, l, c, why], i) => `<dt>${l}<span class="muted small"> · ${why}</span></dt><dd><span class="num muted">${money(nowAmt[id] / (1 + c))} to ${money(nowAmt[id])} a month</span> ${st(i === 0 ? 'good' : c > SINCE[0][2] ? 'warn' : 'neutral', signed(c))}</dd>`).join('')}</dl></div></section></div>`;
  }

  /* ================= building rules ================= */
  const ACCESS = { doorman: [() => 'Doorman holds the keys', 'Doorman'], lockbox: [() => 'Super has keys, lockbox for contractors', 'Lockbox'], super: [bid => `${RMS[bid]} lets everyone in`, 'Super lets in'], owner: [bid => `${owner(bid).contact} meets them`, 'Owner lets in'] };
  const RULES = { lucas: ['doorman', 3], w148: ['lockbox', 2], gc: ['super', 2], ham: ['lockbox', 2], e4: ['owner', 3], bed: ['super', 1], pine: ['lockbox', 2] };
  /* Co-ops where the owner holds the rented apartments as sponsor: the board approves bigger work (sample). */
  const BOARD = { e4: { cadence: 'second-tuesday', fileDays: 7, needs: ['kitchen', 'plumbing', 'bath'] }, pine: { cadence: 'first-monday', fileDays: 10, needs: ['kitchen', 'floors', 'bath'] } };
  const CADENCE = { 'second-tuesday': '2nd Tuesday', 'first-monday': '1st Monday', 'last-thursday': 'Last Thursday' };
  const rules = bid => { const [k, n] = RULES[bid] || ['lockbox', 2]; return { gettingIn: ACCESS[k][0](bid), short: ACCESS[k][1], noticeDays: n, board: BOARD[bid] }; };
  const isMeeting = (n, cadence) => { const d = new Date(at(n)), w = d.getDay(), date = d.getDate();
    if (cadence === 'second-tuesday') return w === 2 && date >= 8 && date <= 14;
    if (cadence === 'first-monday') return w === 1 && date <= 7;
    return w === 4 && new Date(at(n + 7)).getMonth() !== d.getMonth(); };
  const boardFor = (from, bd) => { for (let n = from; n < from + 400; n++) if (isMeeting(n, bd.cadence) && n - bd.fileDays >= from) return { meets: n, fileBy: n - bd.fileDays }; return { meets: from, fileBy: from }; };
  const nextMeeting = bd => { let n = 0; while (!isMeeting(n, bd.cadence) && n < 400) n++; return n; };
  const NEEDS = { kitchen: 'Kitchen', plumbing: 'Plumbing', bath: 'Bathroom', floors: 'Floors' };

  /* ================= turnovers ================= */
  const TCACHE = {};
  /* Apartments to get ready: empty now, or the tenant gave notice and the lease ends within 75 days. */
  function turnovers(bid) {
    if (TCACHE[bid]) return TCACHE[bid];
    const out = [];
    unitsIn(bid).forEach(u => { const i = unitInfo(bid, u); if (!i) return;
      if (i.vacant) out.push({ key: `${bid}|${u}`, bid, unit: u, i, status: 'vacant', emptyFrom: dayNo(i.since) });
      else if (i.leaseEnd - TODAY < 75 * DAY && seeded('notice' + bid + u)() < .45) out.push({ key: `${bid}|${u}`, bid, unit: u, i, status: 'leaving', emptyFrom: dayNo(i.leaseEnd) + 1 }); });
    return (TCACHE[bid] = out.sort((a, b) => a.emptyFrom - b.emptyFrom));
  }
  const findT = key => { const [bid] = key.split('|'); return turnovers(bid).find(t => t.key === key); };
  const workStart = t => Math.max(0, t.emptyFrom);
  const scale = t => 1 + t.i.beds * .25;
  /* [title, party, days, cost, who] — party: crew (building staff), vendor (contractor), owner, board, pm */
  const TPL = {
    board: t => ['Board approval', 'board', 14, 0, 'Managing agent'],
    ownerok: t => ['Owner sign-off', 'owner', 3, 0, owner(t.bid).contact],
    kitchen: t => ['Kitchen update', 'vendor', 10, 8500, 'Contractor'],
    bath: t => ['Bathroom refresh', 'vendor', 4, 3200, 'Kessler Plumbing'],
    plumbing: t => ['Plumbing fix', 'vendor', 1, 380, 'Kessler Plumbing'],
    fridge: t => ['Replace fridge', 'vendor', 1, 1100, 'Apex Appliance Repair'],
    floors: t => ['Refinish floors', 'vendor', 3, Math.round(1100 * scale(t) / 10) * 10, 'Floor crew'],
    paint: t => ['Paint', 'crew', 3, Math.round(700 * scale(t) / 10) * 10, null],
    lead: t => ['Lead-safe work and dust test', 'vendor', 2, 650, 'Certified lead crew'],
    clean: t => ['Deep clean', 'crew', 1, 250, null],
    photos: t => ['Listing photos', 'pm', 1, 300, MANAGER.name],
  };
  const CONDITIONS = [['Old kitchen, worn floors', ['kitchen', 'floors', 'paint', 'lead', 'clean', 'photos']], ['Slow drain, scuffed walls', ['plumbing', 'paint', 'lead', 'clean', 'photos']],
    ['Needs paint', ['paint', 'lead', 'clean', 'photos']], ['Floors and paint', ['floors', 'paint', 'lead', 'clean', 'photos']], ['Old fridge, tired bathroom', ['fridge', 'bath', 'paint', 'lead', 'clean', 'photos']]];
  const condition = t => { const r = seeded('cond' + t.key)(); return CONDITIONS[t.i.beds >= 2 && r < .35 ? 0 : 1 + Math.floor(r * 4) % 4]; };
  const needsOK = (t, tpl) => { const o = owner(t.bid), c = TPL[tpl](t)[3]; return o.gate && c >= o.threshold; };
  const needsBoard = (t, tpl) => !!rules(t.bid).board?.needs.includes(tpl);
  let seq = 0;
  const step = (tpl, start, after, mark) => ({ id: 's' + (++seq) + Date.now().toString(36).slice(-3), tpl, start, after, mark: mark || 'auto' });
  function suggested(t, from) {
    const ids = condition(t)[1], pre = [...(ids.some(id => needsBoard(t, id)) ? ['board'] : []), ...(ids.some(id => needsOK(t, id)) ? ['ownerok'] : [])];
    const out = [], s = from ?? workStart(t); [...pre, ...ids].forEach(id => out.push(step(id, s, out.length ? out[out.length - 1].id : null))); return out;
  }
  const newPlan = (t, steps) => ({ started: false, steps: steps || [] });
  function seedPlans() {
    const p = {}; let k = 0;
    BUILDINGS.forEach(b => turnovers(b.id).forEach(t => { const m = k++ % 5;
      if (m === 0 || m === 3) { const s = suggested(t, t.status === 'vacant' ? -2 : workStart(t)); s[0].mark = 'done'; p[t.key] = { started: true, steps: s }; }
      else if (m === 1 || m === 4 || BOARD[t.bid]) p[t.key] = newPlan(t, suggested(t));
      else p[t.key] = newPlan(t); }));
    return p;
  }
  R.plans = store.get('plans', null) || seedPlans();
  const planOf = t => R.plans[t.key] || (R.plans[t.key] = newPlan(t));
  function measure(t) {
    const plan = planOf(t), ru = rules(t.bid), byId = {}, s0 = workStart(t);
    const deadlines = [{ label: 'Ready to show', day: s0 + 21 }, { label: 'Move-in', day: s0 + 35 }];
    const placed = plan.steps.map(s => { const [title, party, days, cost, who] = TPL[s.tpl](t), prev = s.after ? byId[s.after] : null;
      const start = prev ? prev.e + 1 : s.start, p = { ...s, title, party, days, cost, who: who || crewName(t.bid), s: start, state: 'planned', over: 0,
        access: party === 'owner' || party === 'board' ? 'Online' : party === 'pm' ? ru.short : party === 'crew' ? 'Super lets in' : ru.short };
      if (s.tpl === 'board' && ru.board) { p.board = boardFor(start, ru.board); p.e = p.board.meets; } else p.e = start + Math.max(1, days) - 1;
      return (byId[s.id] = p); });
    const finish = placed.length ? Math.max(...placed.map(p => p.e)) : null;
    const checks = deadlines.map(d => ({ ...d, missed: finish != null && finish > d.day, spare: finish != null ? d.day - finish : 0 }));
    placed.forEach((p, i) => {
      if (p.s < t.emptyFrom && !['owner', 'pm', 'board'].includes(p.party)) { p.notice = p.s - ru.noticeDays; p.access = 'Tenant home'; }
      const earlier = placed.slice(0, i), blockedOK = needsOK(t, p.tpl) && !earlier.some(q => q.tpl === 'ownerok'), blockedBoard = needsBoard(t, p.tpl) && !earlier.some(q => q.tpl === 'board');
      const missed = checks.filter(c => c.missed && p.e > c.day).sort((a, b) => a.day - b.day)[0], prev = p.after ? byId[p.after] : null;
      if (p.mark === 'done' || (plan.started && p.e < 0)) p.state = 'done';
      else if (blockedOK || blockedBoard) { p.state = 'blocked'; p.blockedBy = blockedBoard ? 'board' : 'owner'; }
      else if (['ownerok', 'board'].includes(p.tpl) && p.s <= 0) p.state = 'waiting';
      else if (missed) { p.over = p.e - missed.day; p.state = prev && ['late', 'waiting'].includes(prev.state) ? 'waiting' : 'late'; }
      else if (plan.started) p.state = 'booked';
    });
    const warnings = [];
    checks.forEach(c => { if (c.missed) warnings.push(['bad', `Misses ${c.label} (${sd(c.day)}) by ${-c.spare} days`]); });
    placed.forEach(p => {
      if (p.state === 'blocked') warnings.push(['bad', p.blockedBy === 'board' ? `${p.title} needs board approval first` : `${p.title} costs ${money(p.cost)}: ${owner(t.bid).contact} signs off on ${money(owner(t.bid).threshold)} or more first`]);
      if (p.board && p.state !== 'done') warnings.push(['info', `File with the board by ${sd(p.board.fileBy)} for the ${sd(p.board.meets)} meeting`]);
      if (p.tpl === 'ownerok' && p.state !== 'done') warnings.push(['info', `${owner(t.bid).contact} signs off on the ${money(placed.filter(q => needsOK(t, q.tpl)).reduce((s, q) => s + q.cost, 0))} of work over their limit`]);
      if (p.tpl === 'lead' && p.state !== 'done') warnings.push(['info', `Built ${B(t.bid).built}: before a new tenant moves in, NYC requires lead-safe turnover work and a dust wipe test (Local Law 1)`]);
      if (p.notice != null && p.state !== 'done') warnings.push(['info', `Tell the tenant in ${place(t.unit)} by ${sd(p.notice)} for ${p.title.toLowerCase()}`]);
    });
    return { plan, placed, finish, checks, warnings, cost: sum(placed.map(p => p.cost)), met: checks.filter(c => !c.missed).length };
  }
  const planStatus = plan => plan.started ? 'started' : plan.steps.length ? 'draft' : 'none';
  const HEALTH = { none: ['neutral', 'Needs a plan'], risk: ['bad', 'At risk'], draft: ['info', 'Draft'], started: ['good', 'On track'] };
  const STEP_ST = { done: () => ['good', 'Done'], late: p => ['bad', `${p.over}d late`], waiting: () => ['warn', 'Waiting'], blocked: p => ['bad', p.blockedBy === 'board' ? 'Needs board OK' : 'Needs sign-off'], booked: () => ['info', 'Booked'], planned: () => ['neutral', 'Planned'] };
  const PARTS = [['On track', 'started', 'var(--success)'], ['At risk', 'risk', 'var(--danger)'], ['Draft', 'draft', 'var(--seq-2)'], ['No plan', 'none', 'var(--edge)']];
  function planRows() {
    return scopeIds().flatMap(turnovers).map(t => { const m = measure(t), status = planStatus(m.plan);
      return { t, m, status, health: status === 'none' ? 'none' : m.warnings.some(w => w[0] === 'bad') ? 'risk' : status }; });
  }
  const splitBar = parts => { const total = sum(parts.map(p => p[1])) || 1;
    return `<div class="r-split" aria-hidden="true">${parts.filter(p => p[1] > 0).map(p => `<span style="flex:${p[1] / total};background:${p[2]}"></span>`).join('')}</div>
      <div class="legend">${parts.map(p => `<span><i style="background:${p[2]}"></i>${p[0]} <b class="num">${p[1]}</b></span>`).join('')}</div>`; };
  const strip = items => `<div class="r-strip">${items.map(f => `<div><div class="muted small">${f.label}</div><div class="r-fig num">${f.value}</div>${f.hint ? `<div class="small">${f.tone ? st(f.tone, f.hint) : `<span class="muted">${f.hint}</span>`}</div>` : ''}${f.extra || ''}</div>`).join('')}</div>`;
  const inDays = n => n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 0 ? `${-n}d ago` : `in ${n} days`;
  const perDay = t => t.i.rent * 12 / 365;
  const dateLead = n => `<span class="r-lead date"><small>${wd(n)}</small>${sd(n).split(' ')[1]}</span>`;
  function planOverview() {
    const rows = planRows(), count = h => rows.filter(r => r.health === h).length, emptyNow = rows.filter(r => r.t.status === 'vacant'), planned = rows.filter(r => r.status !== 'none');
    const shown = rows.filter(r => R.planShow === 'all' || r.health === R.planShow), week = [], due = [];
    planned.forEach(r => r.m.placed.forEach(p => { if (p.state === 'done') return;
      if (p.s <= 6 && p.e >= 0) week.push({ r, p });
      if (p.board && p.board.fileBy <= 14) due.push({ r, day: p.board.fileBy, title: `File with the board · ${esc(r.t.unit)}`, meta: `${p.title}, meets ${sd(p.board.meets)}` });
      if (p.notice != null && p.notice <= 14) due.push({ r, day: p.notice, title: `Tell the tenant in ${place(r.t.unit)}`, meta: `${p.title}, starts ${sd(p.s)}` });
      if (p.tpl === 'ownerok') due.push({ r, day: p.e, title: `${owner(r.t.bid).contact} signs off`, meta: `${place(r.t.unit)} · ${money(r.m.cost)} plan` }); }));
    week.sort((a, b) => a.p.s - b.p.s); due.sort((a, b) => a.day - b.day);
    const bids = [...new Set(rows.map(r => r.t.bid))];
    return head('Plan', `${scopeIds().length} building${scopeIds().length === 1 ? '' : 's'} · ${rows.length} apartment${rows.length === 1 ? '' : 's'} to plan: empty now, or the tenant has given notice`) + `<div class="view-body">
      ${strip([{ label: 'To get ready', value: rows.length, hint: `${emptyNow.length} empty, ${rows.length - emptyNow.length} moving out`, extra: splitBar(PARTS.map(p => [p[0], count(p[1]), p[2]])) },
        { label: 'At risk', value: count('risk'), tone: count('risk') ? 'bad' : '', hint: count('risk') ? 'Missing a date or an approval' : 'None' },
        { label: 'Empty, per day', value: money(sum(emptyNow.map(r => perDay(r.t)))), tone: emptyNow.length ? 'warn' : '', hint: `${emptyNow.length} not earning` },
        { label: 'Work planned', value: money(sum(planned.map(r => r.m.cost))), hint: `${planned.length} plans` }])}
      ${buildingCards(rows)}
      <section class="card"><div class="card-body"><div class="r-cardhead r-headrow"><h2>Every apartment</h2>
        <div class="seg" role="group" aria-label="Show">${[['all', 'All', rows.length], ['risk', 'At risk', count('risk')], ['none', 'Needs a plan', count('none')], ['draft', 'Draft', count('draft')], ['started', 'On track', count('started')]]
          .map(([k, l, c]) => `<button data-rp-show="${k}" aria-pressed="${R.planShow === k}">${l} <span class="muted">${c}</span></button>`).join('')}</div></div>
        <ul class="r-rows">${bids.map(bid => { const mine = shown.filter(r => r.t.bid === bid); if (!mine.length) return '';
          return `<li class="r-band">${B(bid).title} <span class="r-count">${mine.length}</span></li>` + mine.map(r => { const h = HEALTH[r.health];
            return `<li><button class="r-row" data-rp-open="${attr(r.t.key)}"><span class="r-lead">${esc(r.t.unit)}</span><span class="r-main"><span class="r-title">${r.t.i.layout} · ${r.status === 'none' ? 'no plan yet' : `ready ${r.m.finish != null ? `${wd(r.m.finish)}, ${sd(r.m.finish)}` : '—'}`}</span>
              <span class="r-meta">${r.t.status === 'vacant' ? `Empty since ${sd(r.t.emptyFrom)}` : `Moving out ${sd(r.t.emptyFrom - 1)}`} · ${r.status === 'none' ? `${condition(r.t)[0].toLowerCase()} · ${money(perDay(r.t))} a day empty` : `Plan A${r.status === 'started' ? ', started' : ''} · ${money(r.m.cost)} work · ${r.m.met} of 2 dates met`}</span></span>${st(h[0], h[1])}</button></li>`; }).join(''); }).join('')
          || '<li class="muted" style="padding:14px 0">None right now.</li>'}</ul></div></section>
      <div class="r-grid2 even"><section class="card"><div class="card-body"><h2>This week</h2><ul class="r-rows">${week.length ? week.slice(0, 10).map(w => `<li class="r-row static">${dateLead(Math.max(0, w.p.s))}<span class="r-main"><span class="r-title">${w.p.title} · ${esc(w.r.t.unit)}</span><span class="r-meta">${B(w.r.t.bid).title} · ${w.p.who} · ${w.p.access}</span></span>${w.r.status === 'started' ? st('info', 'Booked') : st('neutral', 'Draft')}</li>`).join('')
          + (week.length > 10 ? `<li class="muted small" style="padding:10px 0">and ${week.length - 10} more this week; open a building to see them all.</li>` : '') : '<li class="muted" style="padding:12px 0">No work this week.</li>'}</ul></div></section>
        <section class="card"><div class="card-body"><h2>Due soon</h2><ul class="r-rows">${due.length ? due.map(d => `<li class="r-row static">${dateLead(d.day)}<span class="r-main"><span class="r-title">${d.title}</span><span class="r-meta">${B(d.r.t.bid).title} · ${d.meta}</span></span>${d.day < 0 ? st('bad', 'Missed') : st(d.day <= 3 ? 'warn' : 'neutral', inDays(d.day))}</li>`).join('') : '<li class="muted" style="padding:12px 0">Nothing due.</li>'}</ul></div></section></div>
      <p class="foot-note">Dates: ready to show three weeks after the apartment is empty, move-in five weeks after. Work over an owner’s sign-off limit waits for their OK, the same rule as approvals. In the co-ops, the board approves bigger work at its monthly meeting. Plans are saved in this browser; Reset demo data starts over.</p></div>`;
  }
  /* One card per building in view: how its turnovers stand, what the empty ones cost, and its rules. */
  const ORDER = { risk: 0, none: 1, draft: 2, started: 3 };
  const firstIn = (bid, rows) => rows.filter(r => r.t.bid === bid).sort((a, b) => ORDER[a.health] - ORDER[b.health] || a.t.emptyFrom - b.t.emptyFrom)[0];
  const ruleList = bid => { const o = owner(bid), ru = rules(bid);
    return `${ru.board ? `<dt>Board</dt><dd>Co-op; ${ru.board.needs.map(k => NEEDS[k]).join(', ').toLowerCase()} need it · meets ${CADENCE[ru.board.cadence]}, next ${sd(nextMeeting(ru.board))}</dd>` : ''}
      <dt>Owner signs off</dt><dd>${o.gate ? `${o.contact}, ${money(o.threshold)} or more` : `Not needed; ${MANAGER.name} approves`}</dd>
      <dt>Getting in</dt><dd>${ru.gettingIn}</dd><dt>Tenant notice</dt><dd>${ru.noticeDays} day${ru.noticeDays === 1 ? '' : 's'} ahead</dd>`; };
  function buildingCards(rows) {
    return `<h2 class="r-sechead">Buildings</h2><div class="r-bgrid">${scopeIds().map(bid => {
      const mine = rows.filter(r => r.t.bid === bid), n = h => mine.filter(r => r.health === h).length, b = B(bid);
      return `<section class="card"><div class="card-body"><div class="r-headrow"><div class="r-bname"><span class="r-lead">${icon('building', 'i14')}</span><div><h3>${b.title}</h3><div class="muted small">${b.address.split(',').slice(0, 2).join(',')} · ${b.units} apartments</div></div></div>
        ${mine.length ? `<button class="btn btn-sm" data-rp-building="${bid}">Open</button>` : ''}</div>
        ${mine.length ? splitBar(PARTS.map(p => [p[0], n(p[1]), p[2]])) : '<p class="muted small" style="margin:12px 0 0">Nothing to get ready: every apartment is rented and no tenant has given notice.</p>'}
        <dl class="r-kv"><dt>To get ready</dt><dd>${mine.length ? `${mine.filter(r => r.t.status === 'vacant').length} empty, ${mine.filter(r => r.t.status === 'leaving').length} moving out` : 'None'}</dd>
          <dt>Empty, per day</dt><dd class="num">${money(sum(mine.filter(r => r.t.status === 'vacant').map(r => perDay(r.t))))}</dd>${ruleList(bid)}</dl></div></section>`; }).join('')}</div>`;
  }
  const buildingSeg = cur => { const ids = scopeIds().filter(bid => turnovers(bid).length); return ids.length > 1 ? `<div class="seg r-bseg" role="group" aria-label="Building">${ids.map(bid => `<button data-rp-building="${bid}" aria-pressed="${bid === cur}">${B(bid).title} <span class="muted">${turnovers(bid).length}</span></button>`).join('')}</div>` : ''; };
  const CLOSERS = [['all', 'All'], ['crew', 'Building staff'], ['vendor', 'Contractors'], ['owner', 'Owner'], ['board', 'Board'], ['pm', 'Property manager']];
  const STEP_ICON = { board: 'file', ownerok: 'check', photos: 'sun', lead: 'shield' };
  function planDetail(t) {
    const m = measure(t), status = planStatus(m.plan), shown = m.placed.filter(p => R.closer === 'all' || p.party === R.closer), ru = rules(t.bid);
    const group = (label, list, bad) => list.length ? `<li class="r-band">${bad ? '<i class="r-dot bad"></i>' : ''}${label} <span class="r-count">${list.length}</span></li>` + list.map(p => {
      const prev = p.after ? m.placed.find(q => q.id === p.after) : null, s = STEP_ST[p.state](p);
      const extra = p.board && p.state !== 'done' ? `file by ${sd(p.board.fileBy)}` : p.notice != null && p.state !== 'done' ? `tenant notice by ${sd(p.notice)}` : prev && prev.state !== 'done' ? `after ${prev.title.toLowerCase()}` : p.access;
      const act = p.tpl === 'ownerok' && p.state !== 'done' ? (isOwner() ? `<button class="btn btn-sm btn-accent" data-rp-approve="${attr(t.key)}|${p.id}">Approve ${money(m.cost)} plan</button>` : `<button class="btn btn-sm" data-rp-askowner="${attr(t.key)}">Send to ${owner(t.bid).contact}</button>`)
        : p.tpl === 'board' && p.state !== 'done' ? `<button class="btn btn-sm" data-rp-approve="${attr(t.key)}|${p.id}">Board approved</button>` : '';
      return `<li class="r-row static"><span class="r-lead">${icon(STEP_ICON[p.tpl] || 'wrench', 'i14')}</span><span class="r-main"><span class="r-title">${p.title}${p.cost ? ` <span class="muted num">· ${money(p.cost)}</span>` : ''}</span><span class="r-meta">${p.who} · ${p.s === p.e ? sd(p.s) : `${sd(p.s)} to ${sd(p.e)}`} · ${extra}</span></span>${st(s[0], s[1])}${act}</li>`; }).join('') : '';
    const siblings = turnovers(t.bid);
    return `<div class="view-head"><div><button class="linkish small" data-rp-back>← All apartments</button><h1>${place(t.unit)} · ${B(t.bid).title}</h1>
      <p>${t.i.layout} · ${money(t.i.rent)} a month · ${condition(t)[0].toLowerCase()} · ${t.status === 'vacant' ? `empty since ${sd(t.emptyFrom)}, ${money(perDay(t))} a day` : `tenant moving out ${sd(t.emptyFrom - 1)}`}</p></div></div><div class="view-body">
      ${buildingSeg(t.bid)}
      <div class="r-pick"><section class="card"><div class="card-body" style="padding:10px 8px"><p class="muted small" style="margin:4px 10px 6px">To get ready in ${B(t.bid).title}</p>${siblings.map(x => { const s = planStatus(planOf(x)), h = s === 'started' ? ['good', 'Started'] : s === 'draft' ? ['info', 'Draft'] : ['neutral', 'No plan'];
        return `<button class="r-apt" data-rp-open="${attr(x.key)}" aria-current="${x.key === t.key}"><span class="r-lead">${esc(x.unit)}</span><span class="r-main"><span class="r-title">${x.i.layout} · ${money(x.i.rent)}</span><span class="r-meta">${x.status === 'vacant' ? `Empty since ${sd(x.emptyFrom)}` : `Tenant until ${sd(x.emptyFrom - 1)}`}</span>${st(h[0], h[1])}</span></button>`; }).join('')}</div></section>
      <div class="r-col">${strip([{ label: 'Ready', value: m.finish != null ? sd(m.finish) : '–', hint: m.finish != null ? `${wd(m.finish)}, ${inDays(m.finish)}` : 'Add steps' },
          { label: 'Work cost', value: money(m.cost), hint: `${m.plan.steps.length} steps` }, { label: 'Status', value: status === 'started' ? 'Started' : status === 'draft' ? 'Draft' : 'No plan', hint: status === 'none' ? 'Use the suggestion' : 'Plan A' },
          { label: 'Dates met', value: m.plan.steps.length ? `${m.met} of 2` : '–', tone: m.plan.steps.length ? (m.met < 2 ? 'bad' : 'good') : '', hint: m.plan.steps.length ? (m.met < 2 ? `${2 - m.met} missed` : 'All on time') : '' }])}
        ${m.plan.steps.length ? `<section class="card"><div class="card-body"><div class="r-cardhead r-headrow"><h2>Steps</h2><div class="r-labelled"><span class="muted small">Closing tasks</span><div class="seg" role="group" aria-label="Who closes it">${CLOSERS.filter(([k]) => k === 'all' || m.placed.some(p => p.party === k)).map(([k, l]) => `<button data-rp-closer="${k}" aria-pressed="${R.closer === k}">${l} <span class="muted">${k === 'all' ? m.placed.length : m.placed.filter(p => p.party === k).length}</span></button>`).join('')}</div></div></div>
          <ul class="r-rows">${group('Holding up a date', shown.filter(p => ['late', 'waiting', 'blocked'].includes(p.state)), true)}${group('Coming up', shown.filter(p => ['booked', 'planned'].includes(p.state)))}${group('Done', shown.filter(p => p.state === 'done'))}${shown.length ? '' : '<li class="muted" style="padding:12px 0">No steps for them.</li>'}</ul></div></section>`
        : `<section class="card"><div class="card-body"><p style="margin:0 0 12px">No steps yet. Lucas suggests: ${suggested(t).map(s => TPL[s.tpl](t)[0].toLowerCase()).join(', ')}.</p><button class="btn btn-sm" data-rp-suggest="${attr(t.key)}">Use suggested</button></div></section>`}
        <div class="r-grid2 even"><section class="card"><div class="card-body"><div class="r-cardhead"><h2>Access and approvals</h2><p class="muted small">Lucas follows these when booking</p></div><dl class="r-kv">
          <dt>Getting in</dt><dd>${ru.gettingIn}</dd><dt>Tenant notice</dt><dd>${ru.noticeDays} day${ru.noticeDays === 1 ? '' : 's'} ahead (NYC: at least 24 hours for repairs)</dd>
          ${ru.board ? `<dt>Building work</dt><dd>${ru.board.needs.map(k => NEEDS[k]).join(', ')} need the co-op board</dd><dt>Board meets</dt><dd>${CADENCE[ru.board.cadence]}, next ${sd(nextMeeting(ru.board))}; file ${ru.board.fileDays} days before</dd>` : ''}
          <dt>Owner signs off</dt><dd>${owner(t.bid).gate ? `${money(owner(t.bid).threshold)} or more` : `Not needed; ${MANAGER.name} approves`}</dd><dt>Lead-safe turnover</dt><dd>Built ${B(t.bid).built}, so required</dd></dl></div></section>
          <section class="card"><div class="card-body"><div class="r-cardhead"><h2>Before you start</h2><p class="muted small">${m.warnings.some(w => w[0] === 'bad') ? 'Fix or accept these' : 'Nothing in the way'}</p></div>
          ${m.warnings.length ? `<ul class="r-warn">${m.warnings.map(([tone, text]) => `<li>${st(tone, tone === 'bad' ? 'Fix' : 'Note')}<span>${esc(text)}</span></li>`).join('')}</ul>` : ''}
          ${status === 'started' ? `<div class="r-headrow">${st('good', 'Started')}<button class="btn btn-sm btn-ghost" data-rp-start="${attr(t.key)}|0">Back to draft</button></div>` : m.plan.steps.length ? `<button class="btn btn-accent" style="width:100%" data-rp-start="${attr(t.key)}|1">Start Plan A</button>` : ''}</div></section></div></div></div></div>`;
  }
  TABS.returns = tabReturns;
  TABS.plan = () => { const t = R.planKey && findT(R.planKey); return t && scopeIds().includes(t.bid) ? planDetail(t) : planOverview(); };

  /* ================= renting ================= */
  const QUESTIONS = ['Is a dog under 30 lb ok?', 'Can I see it this weekend?', 'Is the rent negotiable?', 'Is heat included?', 'When can I move in?', 'Is there laundry in the building?', 'Do you take guarantors?', 'Is a cat ok?'];
  const RCACHE = {};
  function leasing(t) {
    if (RCACHE[t.key]) return RCACHE[t.key];
    const r = seeded('lease' + t.key), daysEmpty = Math.max(1, Math.round((TODAY - t.i.since) / DAY)), listed = Math.max(1, daysEmpty - 3 - Math.floor(r() * 5)), from = sd(-listed);
    const broker = `${T_FIRST[Math.floor(r() * T_FIRST.length)]} ${['Lee', 'Park', 'Russo', 'Diaz', 'Cohen', 'Ahmed'][Math.floor(r() * 6)]}`;
    const channels = [['StreetEasy', `Listed ${from}`, true], ['Zillow', `Listed ${from}`, true], ['Your broker', `${broker}, ${2 + Math.floor(r() * 2)} showings a week`, true],
      ['Building website', 'On the building page', r() < .6], ['Instagram', 'Post and story', r() < .5], ['Facebook Marketplace', 'Not posted', false]].map(([c, how, on]) => ({ c, how, on, n: 0 }));
    const live = channels.filter(c => c.on), total = Math.max(3, Math.round(listed / 3 + r() * 5)); for (let k = 0; k < total; k++) live[Math.floor(r() * live.length)].n++;
    const qs = Array.from({ length: Math.min(5, total) }, (_, k) => { const c = live[Math.floor(r() * live.length)].c; return { who: `${T_FIRST[Math.floor(r() * T_FIRST.length)]} ${T_LAST[Math.floor(r() * T_LAST.length)]}.`, via: c === 'Your broker' ? 'Broker' : c, q: QUESTIONS[Math.floor(r() * QUESTIONS.length)], when: ['9:12 am', 'Yesterday', 'Sat', 'Fri', 'Thu'][k], status: k < 2 ? 'new' : k === 2 ? 'booked' : 'replied' }; });
    const pets = Math.max(1, Math.round(total * (.3 + r() * .2))), base = 30 + Math.floor(r() * 25);
    const shows = [['Today', '5:30 pm', `${broker}, broker with 2 renters`, 'booked'], ['Sat', '11:00 am', 'Open house · 4 signed up', 'booked'], ['Sun', '2:00 pm', `${qs[1]?.who ?? 'A renter'}, asked on ${qs[1]?.via ?? 'StreetEasy'}`, 'asked']].slice(0, 2 + (r() < .6 ? 1 : 0));
    return (RCACHE[t.key] = { daysEmpty, listed, channels, total, qs, pets, base, shows, showings: 2 + Math.floor(r() * 6), apps: r() < .3 ? 1 : 0 });
  }
  function options(t, L) {
    const ask = t.i.rent, cut = Math.round(ask * .045 / 25) * 25, n12 = (rent, days, free = 0) => Math.round(rent * (12 - days / 30.4 - free));
    return [
      { id: 'keep', label: 'Keep it as is', what: `Keep the rent at ${money(ask)} and the listing as it is.`, why: `${L.total} people have asked in ${L.listed} days${L.apps ? ', and 1 has applied' : ', but nobody has applied yet'}.`, changes: ['Nothing changes.'], weigh: [`Each extra week empty is about ${money(ask * 12 / 52)} of rent that doesn’t come back.`], undo: 'You can pick another option at any time.', days: L.base, n12: n12(ask, L.base) },
      { id: 'pets', label: 'Welcome pets', what: 'Accept a dog or a cat, with a pet rider in the lease.', why: `${L.pets} of the ${L.total} people who asked wanted to bring a pet.`, changes: ['The listing says pets are welcome.', 'The lease adds a pet rider.'], weigh: ['A pet can mean more wear on the floors.', 'NYC caps a security deposit at one month’s rent, so a pet can’t raise it.'], undo: 'You can switch back any time before a lease is signed.', days: Math.round(L.base * .45), n12: n12(ask, Math.round(L.base * .45)) },
      { id: 'price', label: `Ask ${money(ask - cut)}`, what: `Lower the asking rent by ${money(cut)} a month.`, why: `Similar ${t.i.layout.toLowerCase()}s nearby rented for ${money(ask - cut - 100)} to ${money(ask - cut + 100)}.`, changes: [`The listing shows ${money(ask - cut)} a month.`],
        weigh: t.i.stabilized ? ['This apartment is rent-stabilized, so a lower rent is a preferential rent. Under the 2019 rent law it stays the base for this tenant’s renewals.', `That is ${money(cut * 12)} less a year for as long as they stay.`] : ['The lease starts lower, and renewals usually build on it.', `That is ${money(cut * 12)} less a year for as long as the lease runs.`],
        undo: 'Before a lease is signed you can raise it again; after, it is set for the lease.', days: Math.round(L.base * .35), n12: n12(ask - cut, Math.round(L.base * .35)) },
      { id: 'free', label: 'First month free', what: 'Offer one month free on a 13-month lease.', why: `Renters respond to a move-in deal, and the rent on the lease stays ${money(ask)}.`, changes: ['The listing shows one month free.', `Over the lease it works out to about ${money(ask * 12 / 13)} a month.`], weigh: [`You give up ${money(ask)} once, at the start.`, `Renewals still start from ${money(ask)}.`], undo: 'You can take the offer down any time before a lease is signed.', days: Math.round(L.base * .25), n12: n12(ask, Math.round(L.base * .25), 1) },
    ];
  }
  const isLive = (t, c, i) => c.on || R.posted[t.key] || R.posted[`${t.key}#${i}`];
  function tabRenting() {
    const empty = scopeIds().flatMap(turnovers).filter(t => t.status === 'vacant').sort((a, b) => a.emptyFrom - b.emptyFrom);
    if (!empty.length) return head('Renting', `Every apartment in ${scopeLabel()} is rented.`) + '<div class="view-body"><p class="muted">Nothing to rent right now. Apartments show up here when they’re empty.</p></div>';
    const t = empty.find(x => x.key === R.rentKey) || empty[0], L = leasing(t), opts = options(t, L), base = opts[0];
    const pick = opts.find(o => o.id === (R.option[t.key] || R.listing[t.key] || 'pets')) || opts[1], inEffect = R.listing[t.key], isBase = pick.id === 'keep';
    const gain = pick.n12 - base.n12, b = x => `<b>${x}</b>`, ref = place(t.unit), m = measure(t), off = L.channels.filter((c, i) => !isLive(t, c, i)).length;
    const sentence = isBase ? `If you keep things as they are, we expect ${ref} to rent in about ${b(pick.days + ' days')}, and to collect about ${b(money(pick.n12))} in rent over the next 12 months.`
      : `We expect ${ref} to rent in about ${b(pick.days + ' days')}, ${base.days - pick.days} days sooner than waiting. Over the next 12 months that’s about ${b(money(pick.n12))} in rent, ${b(money(Math.abs(gain)) + (gain >= 0 ? ' more' : ' less'))} than keeping things as they are.`;
    const act = isBase ? '' : inEffect === pick.id ? `<span class="rst good">In the listing since today</span>`
      : isOwner() ? (R.asked[t.key] === pick.id ? `<span class="rst good">Sent to ${MANAGER.name}</span>` : `<button class="btn btn-accent" data-rt-ask="${attr(t.key)}|${pick.id}">Ask ${MANAGER.name.split(' ')[0]} to try this</button>`)
      : `<button class="btn btn-accent" data-rt-apply="${attr(t.key)}|${pick.id}">Change the listing</button>`;
    return head('Renting', `${empty.length} empty apartment${empty.length === 1 ? '' : 's'} in ${scopeLabel()} · ${money(sum(empty.map(x => x.i.rent)))} a month not coming in`,
      off ? `<button class="btn btn-accent" data-rt-postall="${attr(t.key)}">Post ${ref} everywhere</button>` : `<span class="rst good">${ref} is posted everywhere</span>`) + `<div class="view-body">
      <div class="r-pick"><section class="card"><div class="card-body" style="padding:10px 8px"><p class="muted small" style="margin:4px 10px 6px">Empty now, longest first</p>${empty.map(x => `<button class="r-apt" data-rt-pick="${attr(x.key)}" aria-current="${x.key === t.key}"><span class="r-lead">${esc(x.unit)}</span><span class="r-main"><span class="r-title">${x.i.layout} · ${money(x.i.rent)}</span><span class="r-meta">${scopeIds().length > 1 ? B(x.bid).title + ' · ' : ''}${Math.round((TODAY - x.i.since) / DAY)} days empty</span></span></button>`).join('')}</div></section>
      <div class="r-col">
        <div class="r-callout warn">${icon('alert', 'i14')}<span><b>${ref}, ${B(t.bid).title}: empty ${L.daysEmpty} days, ${money(perDay(t) * L.daysEmpty)} in lost rent.</b> ${t.i.layout}, ${t.i.stabilized ? 'rent-stabilized' : 'market rate'}, listed ${L.listed} days at ${money(t.i.rent)}.</span>
          <button class="linkish small" data-rp-open="${attr(t.key)}">${m.finish != null ? `Turnover plan: ready ${sd(m.finish)}` : 'No turnover plan yet'} →</button></div>
        ${strip([{ label: 'Each week', value: money(t.i.rent * 12 / 52), tone: 'warn', hint: 'Rent not coming in' }, { label: 'Inquiries', value: L.total, hint: `${L.qs.filter(q => q.status === 'new').length} new` }, { label: 'Showings', value: L.showings, hint: `${L.shows.length} this week` }, { label: 'Applications', value: L.apps, tone: L.apps ? 'good' : 'bad', hint: L.apps ? 'Being screened' : 'None yet' }])}
        <section class="card"><div class="card-body r-col"><div><h2>Ways to rent ${ref} sooner</h2><p class="muted small">Four options from the listing and the people who asked. ${isOwner() ? `You decide; ${MANAGER.name} makes the change.` : `The owner sees what you change in Activity.`}</p></div>
          <fieldset class="r-opts"><legend class="sr-only">Pick an option</legend>${opts.map(o => `<label class="r-opt"><input type="radio" name="rt-opt" value="${o.id}" data-rt-key="${attr(t.key)}" ${o.id === pick.id ? 'checked' : ''}>
            <span class="r-opt-t">${esc(o.label)}${inEffect === o.id ? ' <span class="chip ok">In listing</span>' : ''}</span><span class="muted small">${esc(o.what)}</span><span class="small num">Rented in about ${o.days} days</span></label>`).join('')}</fieldset>
          <div class="r-sayblock"><p class="r-say">${sentence}</p>
            <dl class="r-three"><div><dt>Why we suggest it</dt><dd>${esc(pick.why)}</dd></div><div><dt>What would change</dt><dd><ul>${pick.changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></dd></div><div><dt>Things to weigh</dt><dd><ul>${pick.weigh.map(w => `<li>${esc(w)}</li>`).join('')}</ul></dd></div></dl>
            <div class="r-foot"><p><b>${esc(pick.undo)}</b> <span class="muted">Nothing changes until ${isOwner() ? 'you say so' : 'you change it'}. Days and amounts are estimates from similar listings nearby and the people who asked.</span></p>${act}</div></div></div></section>
        <div class="r-grid2 even"><section class="card"><div class="card-body"><h2>Inquiries</h2><ul class="r-rows">${L.qs.map(q => `<li class="r-row static"><span class="r-lead round">${q.who.split(' ').map(w => w[0]).join('')}</span><span class="r-main"><span class="r-title">${q.status === 'new' ? '<i class="r-dot new" aria-label="New"></i>' : ''}${esc(q.q)}</span><span class="r-meta">${q.who} · ${q.via} · ${q.when}</span></span>${st(q.status === 'new' ? 'info' : q.status === 'booked' ? 'good' : 'neutral', q.status === 'new' ? 'New' : q.status === 'booked' ? 'Booked' : 'Replied')}</li>`).join('')}</ul></div></section>
          <div class="r-col"><section class="card"><div class="card-body"><h2>Showings</h2><ul class="r-rows">${L.shows.map((s, i) => { const ok = s[3] === 'booked' || R.confirmed[`${t.key}#${i}`];
            return `<li class="r-row static"><span class="r-lead"><small>${s[0]}</small></span><span class="r-main"><span class="r-title">${s[1]}</span><span class="r-meta">${esc(s[2])}</span></span>${ok ? st('good', 'Booked') : st('warn', 'Asked')}${ok ? '' : `<button class="btn btn-sm" data-rt-confirm="${attr(t.key)}#${i}">Confirm</button>`}</li>`; }).join('')}</ul></div></section>
          <section class="card"><div class="card-body"><h2>Where it’s listed</h2><ul class="r-rows">${L.channels.map((c, i) => { const live = isLive(t, c, i);
            return `<li class="r-row static"><span class="r-lead">${icon('search', 'i14')}</span><span class="r-main"><span class="r-title">${c.c}</span><span class="r-meta">${live ? `${c.on ? c.how : 'Posted today'} · ${c.n} inquir${c.n === 1 ? 'y' : 'ies'}` : 'Not posted'}</span></span>${live ? st('good', 'Live') : st('neutral', 'Off')}${live ? '' : `<button class="btn btn-sm" data-rt-post="${attr(t.key)}#${i}">Post</button>`}</li>`; }).join('')}</ul></div></section></div></div>
      </div></div></div>`;
  }
  TABS.renting = tabRenting;

  /* ================= repairs ================= */
  /* Open work orders in the apartments being turned over: in an empty apartment they hold up rent. */
  const overBy = j => Math.round(((TODAY - j.created) / HOUR - targetH(j)) / 24);
  function tabRepairs() {
    const ts = scopeIds().flatMap(turnovers), byKey = Object.fromEntries(ts.map(t => [t.key, t]));
    const open = state.jobs.filter(j => !j.closed && byKey[`${j.b}|${j.unit}`]).sort((a, b) => overBy(b) - overBy(a));
    const blocking = open.filter(j => byKey[`${j.b}|${j.unit}`].status === 'vacant'), moving = open.filter(j => byKey[`${j.b}|${j.unit}`].status === 'leaving');
    const paid = sum(state.jobs.filter(j => j.closed && byKey[`${j.b}|${j.unit}`] && daysAgo(j.closed) <= 365).map(j => j.cost));
    const lateBlocking = blocking.filter(isLate);
    const row = j => { const t = byKey[`${j.b}|${j.unit}`], late = isLate(j);
      return `<li class="r-row static"><span class="r-lead">${esc(j.unit)}</span><span class="r-main"><span class="r-title">${esc(j.title)}</span><span class="r-meta">${whoName(j.who)} · ${catName(j.cat)} · ${B(j.b).title} · ${t.status === 'vacant' ? 'empty apartment' : `moving out ${sd(t.emptyFrom - 1)}`}</span></span>
        ${late ? st('bad', `${Math.max(1, overBy(j))}d over`) : st('info', `Open ${fmtAge(daysAgo(j.created))}`)}<button class="btn btn-sm" data-unit-open="${j.b}|${attr(j.unit)}">${icon('in', 'i14')} Open</button></li>`; };
    const band = (label, list, tone) => `<li class="r-band">${tone ? `<i class="r-dot ${tone}"></i>` : ''}${label} <span class="r-count">${list.length}</span></li>` + (list.map(row).join('') || '<li class="muted small" style="padding:8px 0">None.</li>');
    return head('Repairs', `Open work in the ${ts.length} apartment${ts.length === 1 ? '' : 's'} being turned over in ${scopeLabel()}`) + `<div class="view-body">
      ${lateBlocking.length ? `<div class="r-callout bad">${icon('alert', 'i14')}<span><b>${lateBlocking.length} late repair${lateBlocking.length > 1 ? 's are' : ' is'} holding up rent</b> in ${[...new Set(lateBlocking.map(j => place(j.unit)))].join(', ')}.</span><button class="linkish small" data-tab="plan">See plan →</button></div>` : ''}
      ${strip([{ label: 'Open in these apartments', value: open.length, hint: `${blocking.length} empty, ${moving.length} moving out` }, { label: 'Blocking rent', value: blocking.length, tone: blocking.length ? 'bad' : '', hint: blocking.length ? `${lateBlocking.length} late` : 'None' },
        { label: 'Empty apartments waiting', value: new Set(blocking.map(j => `${j.b}|${j.unit}`)).size, hint: 'on a repair' }, { label: 'Paid in these apartments', value: money(paid), hint: 'Last 12 months' }])}
      <div class="r-grid2"><section class="card"><div class="card-body"><h2>Open repairs</h2><ul class="r-rows">${band('In empty apartments: holding up rent', blocking, 'bad')}${band('In apartments moving out', moving)}</ul></div></section>
        <section class="card"><div class="card-body"><div class="r-cardhead"><h2>Who pays at move-out</h2><p class="muted small">NYC rules for the security deposit</p></div><dl class="r-kv">
          <dt>Normal wear and tear</dt><dd>${st('info', 'Owner')}</dd><dt>Damage beyond normal wear</dt><dd>${st('neutral', 'From the deposit')}</dd><dt>Pipes, windows, heat</dt><dd>${st('info', 'Owner')}</dd>
          <dt>Appliances that came with it</dt><dd>${st('info', 'Owner')}</dd><dt>Itemized deductions</dt><dd>Within 14 days of move-out</dd><dt>Deposit</dt><dd>No more than one month’s rent</dd></dl></div></section></div></div>`;
  }
  TABS.repairs = tabRepairs;

  /* ================= actions ================= */
  const refocus = id => { const el = document.getElementById(id); if (el) { el.focus(); const n = el.value.length; el.setSelectionRange(n, n); } };
  document.addEventListener('click', e => {
    const tabBtn = e.target.closest('[data-tab="plan"]'); if (tabBtn && !tabBtn.dataset.rpOpen) R.planKey = null;
    const el = e.target.closest('[data-rr-period],[data-rp-show],[data-rp-open],[data-rp-back],[data-rp-closer],[data-rp-building],[data-rp-suggest],[data-rp-start],[data-rp-approve],[data-rp-askowner],[data-rt-pick],[data-rt-ask],[data-rt-apply],[data-rt-post],[data-rt-postall],[data-rt-confirm]');
    if (!el) return; const d = el.dataset;
    if (d.rrPeriod) R.period = d.rrPeriod;
    if (d.rpShow) R.planShow = d.rpShow;
    if (d.rpOpen) { R.planKey = d.rpOpen; R.closer = 'all'; state.tab = 'plan'; }
    if ('rpBack' in d) R.planKey = null;
    if (d.rpCloser) R.closer = d.rpCloser;
    if (d.rpBuilding) { const r = firstIn(d.rpBuilding, planRows()); if (r) { R.planKey = r.t.key; R.closer = 'all'; } }
    if (d.rpSuggest) { const t = findT(d.rpSuggest); R.plans[t.key] = newPlan(t, suggested(t)); save(); state.toast = 'Suggested plan added as Plan A, a draft. Check the dates, then start it.'; }
    if (d.rpStart) { const i = d.rpStart.lastIndexOf('|'), t = findT(d.rpStart.slice(0, i)), on = d.rpStart.slice(i + 1) === '1'; planOf(t).started = on; save();
      if (on) { addActivity(t.bid, 'key', 'info', actor(t.bid), `Started Plan A for ${place(t.unit)}, ready ${sd(measure(t).finish)}.`); state.toast = 'Plan A started. The crew and contractors are booked.'; } }
    if (d.rpApprove) { const i = d.rpApprove.lastIndexOf('|'), t = findT(d.rpApprove.slice(0, i)), s = planOf(t).steps.find(x => x.id === d.rpApprove.slice(i + 1)); s.mark = 'done'; save();
      if (s.tpl === 'board') { addActivity(t.bid, 'ok', 'ok', actor(t.bid), `Recorded the co-op board’s approval for ${place(t.unit)}.`); state.toast = 'Board approval recorded. The work can be booked.'; }
      else { addActivity(t.bid, 'ok', 'ok', owner(t.bid).name, `Signed off on the ${money(measure(t).cost)} turnover plan for ${place(t.unit)}.`); state.toast = `Signed off. ${MANAGER.name} can book the work.`; } }
    if (d.rpAskowner) { const t = findT(d.rpAskowner); state.toast = `Sent to ${owner(t.bid).contact} to sign off.`; addActivity(t.bid, 'ask', 'warn', MANAGER.name, `Asked for sign-off on Plan A for ${place(t.unit)}.`); }
    if (d.rtPick) R.rentKey = d.rtPick;
    if (d.rtAsk) { const i = d.rtAsk.lastIndexOf('|'), t = findT(d.rtAsk.slice(0, i)), o = options(t, leasing(t)).find(x => x.id === d.rtAsk.slice(i + 1)); R.asked[t.key] = o.id;
      state.threads.unshift({ id: 't' + Date.now().toString(36), b: t.bid, ref: `Renting ${place(t.unit)}`, msgs: [{ from: 'owner', text: `Can we try “${o.label.toLowerCase()}” for ${place(t.unit)}? It’s been empty ${leasing(t).daysEmpty} days.`, when: 'Today, just now' }], seenByOwner: 1 });
      addActivity(t.bid, 'chat', 'info', owner(t.bid).name, `Asked to try “${o.label.toLowerCase()}” for ${place(t.unit)}.`); persist(); state.toast = `Sent to ${MANAGER.name}. The reply shows under Questions.`; }
    if (d.rtApply) { const i = d.rtApply.lastIndexOf('|'), t = findT(d.rtApply.slice(0, i)), o = options(t, leasing(t)).find(x => x.id === d.rtApply.slice(i + 1)); R.listing[t.key] = o.id; save();
      addActivity(t.bid, 'key', 'info', MANAGER.name, `Changed the listing for ${place(t.unit)}: ${o.label.toLowerCase()}.`); persist(); state.toast = `Listing updated for ${place(t.unit)}. The owner sees it in Activity.`; }
    if (d.rtPost) { R.posted[d.rtPost] = true; const [k, i] = d.rtPost.split('#'), t = findT(k); state.toast = `Posted ${place(t.unit)} to ${leasing(t).channels[+i].c}.`; }
    if (d.rtPostall) { const t = findT(d.rtPostall); R.posted[t.key] = true; addActivity(t.bid, 'key', 'info', actor(t.bid), `Posted ${place(t.unit)} everywhere it wasn’t listed.`); state.toast = `${place(t.unit)} is now posted everywhere.`; }
    if (d.rtConfirm) { R.confirmed[d.rtConfirm] = true; state.toast = 'Showing confirmed. The renter gets a text.'; }
    render();
    if (d.rpOpen || d.rpBuilding || 'rpBack' in d) $('.window').scrollIntoView({ block: 'start' });
  });
  document.addEventListener('change', e => { if (e.target.name === 'rt-opt') { R.option[e.target.dataset.rtKey] = e.target.value; render(); $(`input[name="rt-opt"][value="${e.target.value}"]`)?.focus({ preventScroll: true }); } });
  document.addEventListener('input', e => { const k = { 'rr-hours': 'hours', 'rr-rate': 'rate', 'rr-compare': 'compare' }[e.target.id]; if (!k) return; R[k] = e.target.value; render(); refocus(e.target.id); });

  /* ================= links ================= */
  /* The page lives in the address as a plain name, so a view can be linked to and shared:
     #plan, #plan-lucas-2K, #renting-gc-6A, #building-lucas, #money, #setup (Settings: claude.ai keeps #settings for itself).
     Only letters, digits and hyphens, which is all a shared claude.ai link carries. */
  const HASH0 = location.hash; let routed = false;
  const NAME_OUT = { settings: 'setup' }, NAME_IN = { setup: 'settings' };
  const safe = s => /^[A-Za-z0-9-]+$/.test(s);
  window.syncHash = () => { if (!routed) return;
    const arg = state.tab === 'building' ? state.building : state.tab === 'plan' ? R.planKey : state.tab === 'renting' ? R.rentKey : null;
    const a = arg ? arg.replace('|', '-') : null;
    const h = state.tab ? `#${NAME_OUT[state.tab] || state.tab}${a && safe(a) ? '-' + a : ''}` : '';
    if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search); };
  const readHash = h => { const parts = h.slice(1).split('-'), tab = NAME_IN[parts[0]] || parts[0], rest = parts.slice(1);
    if (!tab) { state.tab = null; return; }
    if (tab === 'building' && rest.length && BUILDINGS.some(b => b.id === rest.join('-'))) { state.tab = 'building'; state.building = rest.join('-'); state.btab = 'overview'; return; }
    if (!TABS[tab]) return; state.tab = tab;
    const key = rest.length >= 2 ? `${rest[0]}|${rest.slice(1).join('-')}` : null;
    if (tab === 'plan') R.planKey = key; if (tab === 'renting') R.rentKey = key; };
  addEventListener('DOMContentLoaded', () => { routed = true; if (HASH0) { readHash(HASH0); render(); } else window.syncHash(); });
  addEventListener('hashchange', () => { readHash(location.hash); render(); });
})();
