/* Home round 3: six calmer layouts. ?home=1..6 picks one, ?hour=HH fakes the clock. */
const Q3 = new URLSearchParams(location.search);
const HOME_V = +Q3.get('home') || 1;

function homeData() {
  const name = isOwner() ? OWNERS_SEED[OWNER_SEAT].contact.split(' ')[0] : MANAGER.name.split(' ')[0];
  const hour = Q3.has('hour') ? +Q3.get('hour') : new Date().getHours();
  const greet = hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const part = hour < 12 && hour >= 5 ? 'this morning' : hour < 17 && hour >= 5 ? 'this afternoon' : 'tonight';
  const ids = scopeIds();
  const bs = ids.map(id => { const x = bStats(id, 30), b = B(id); return { id, b, x, used: x.mtd / state.budgets[id], look: needsLook(id) }; })
    .sort((a, c) => (c.look - a.look) || (c.x.overdue - a.x.overdue) || c.b.units - a.b.units);
  const look = bs.filter(r => r.look), names = look.map(r => r.b.title);
  const list = names.length <= 2 ? names.join(' and ') : names.length === 3 ? `${names[0]}, ${names[1]} and ${names[2]}` : `${names.length} buildings`;
  const status = !look.length ? `All ${ids.length} of your buildings are on track ${part}.`
    : `${ids.length - look.length} of your ${ids.length} buildings are on track ${part}. ${list} could use a look.`;
  const sd = speedData(), inbox = inboxItems(), crit = priorityItems().filter(x => x.tier === 1);
  const closed24 = state.jobs.filter(j => inScope(j) && j.closed && daysAgo(j.closed) <= 1).length;
  const late = bs.reduce((a, r) => a + r.x.overdue, 0);
  const items = [];
  if (inbox.appr.length) items.push(['check', `${inbox.appr.length} approval${inbox.appr.length > 1 ? 's are' : ' is'} ready for you`, inbox.appr.slice(0, 3).map(a => `<div class="ft-row"><span>${a.title}</span><b>${money(approvalAmount(a))}</b></div>`).join(''), 'approvals', 'Review']);
  if (inbox.em.length) items.push(['alert', `${inbox.em.length} emergency repair to acknowledge`, inbox.em.map(e => `<div class="ft-row"><span>${e.title}</span><b>${money(e.amount)}</b></div>`).join(''), 'approvals', 'Acknowledge']);
  if (inbox.certs.length) items.push(['file', `${inbox.certs.length} certification${inbox.certs.length > 1 ? 's' : ''} due this week`, '<div class="ft-row"><span>The repairs are done. Only the filing is left.</span></div>', 'certs', 'Open filings']);
  if (inbox.qs.length) items.push(['chat', isOwner() ? `${inbox.qs.length} new repl${inbox.qs.length > 1 ? 'ies' : 'y'} from ${MANAGER.name}` : `${inbox.qs.length} question${inbox.qs.length > 1 ? 's' : ''} from owners`, inbox.qs.slice(0, 2).map(t => `<div class="ft-row"><span>${esc(t.ref)}</span></div>`).join(''), 'questions', isOwner() ? 'Read' : 'Reply']);
  if (crit.length) items.push(['shield', `${crit.length} urgent item${crit.length > 1 ? 's' : ''} in hand`, crit.slice(0, 3).map(x => `<div class="ft-row"><span>${x.kind === 'hpd' ? x.v.title : 'Heat complaint (311)'}, ${B(x.b).title}${x.job ? ' · being handled' : ''}</span></div>`).join(''), 'priority', 'Follow along']);
  const mins = inbox.appr.length * 3 + inbox.em.length * 1 + inbox.certs.length * 2 + inbox.qs.length * 2;
  return { name, greet, ids, bs, look, status, sd, items, mins, closed24, late, units: ids.reduce((a, id) => a + B(id).units, 0) };
}

const dateLine = () => `<span class="home-date">${icon('sun', 'i14')} ${new Date(TODAY).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>`;
const greetBlock = (d, extra = '') => `<div class="home-greet">${dateLine()}<h1>${d.greet}, ${d.name}.</h1><p>${d.status}</p>${extra}</div>`;
const quietStats = d => `<p class="h3-stats"><span><b>${d.closed24}</b> repairs closed since yesterday</span><span><b>${d.sd.open.length}</b> open, ${d.late} running late</span><span>Typical fix <b>${d.sd.med.toFixed(1)} days</b></span></p>`;
function forYou(d, bare = false) {
  const { items, mins } = d;
  const inner = `<h2>For you today</h2><p class="muted">${items.length ? `${items.length} thing${items.length > 1 ? 's' : ''}${mins ? `, about ${Math.max(5, Math.round(mins / 5) * 5)} minutes` : ''}` : 'You’re all caught up.'}</p>
    ${items.map(([ic, t, det, tab, cta]) => `<div class="ft-item"><span class="ico brand">${icon(ic)}</span><div><b>${t}</b><div class="ft-detail">${det}</div><button class="linkish small ft-cta" data-tab="${tab}">${cta} →</button></div></div>`).join('')}
    <p class="okline" style="margin-top:12px">${icon('ok', 'i12')} ${items.length ? 'Everything else is running normally.' : 'We’ll let you know when something comes in.'}</p>`;
  return bare ? `<section class="fortoday h3-bare">${inner}</section>` : `<aside class="card fortoday"><div class="card-body">${inner}</div></aside>`;
}
const subHead = (d, label = 'Your buildings') => `<div class="home-sub"><h2>${label}</h2><span class="muted">${d.ids.length} · ${d.units} apartments</span><button class="linkish small" data-tab="buildings" style="margin-left:auto">All buildings →</button></div>`;
const dot = r => `<i class="h3-dot ${r.look ? 'look' : ''}" aria-hidden="true"></i>`;
const lateTxt = r => r.x.overdue ? `${r.x.overdue} late` : 'On track';
const bar = r => `<span class="h3-bar ${r.used > 1 ? 'over' : ''}" aria-hidden="true"><span style="width:${Math.min(r.used, 1) * 100}%"></span><i style="left:${PACE * 100}%"></i></span>`;
const budgetTxt = r => `<span class="${r.used > 1 ? 'h3-over' : 'muted'}">${pct(r.used)} of budget</span>`;

const LAYOUTS = {
  /* 1 · Quiet list: one card, one row per building */
  1: d => `<div class="home h3">${greetBlock(d)}${quietStats(d)}
    <div class="home-split"><section>${subHead(d)}
      <div class="card h3-list">${d.bs.map(r => `<button class="h3-row" data-building="${r.id}">${dot(r)}<span class="h3-name">${r.b.title}<small>${r.b.units} apts</small></span>
        <span class="h3-num"><b>${r.x.open}</b> open</span><span class="h3-num ${r.x.overdue ? '' : 'muted'}">${lateTxt(r)}</span><span class="h3-budget">${bar(r)}${budgetTxt(r)}</span></button>`).join('')}</div>
    </section>${forYou(d)}</div></div>`,

  /* 2 · Small tiles: four across, one headline each */
  2: d => `<div class="home h3">${greetBlock(d)}${quietStats(d)}
    <div class="home-split"><section>${subHead(d)}
      <div class="h3-tiles">${d.bs.map(r => `<button class="h3-tile ${r.look ? 'look' : ''}" data-building="${r.id}"><span class="h3-tname">${r.b.title}</span>
        <span class="h3-thead">${r.x.overdue ? `<b>${r.x.overdue}</b> late` : `${icon('ok', 'i12')} On track`}</span>
        <span class="h3-tfoot">${r.x.open} open · ${pct(r.used)} budget</span></button>`).join('')}</div>
    </section>${forYou(d)}</div></div>`,

  /* 3 · Look first: only flagged buildings get a card, the rest fold into one line */
  3: d => { const ok = d.bs.filter(r => !r.look);
    return `<div class="home h3">${greetBlock(d)}${quietStats(d)}
    <div class="home-split"><section>
      ${d.look.length ? `<div class="home-sub"><h2>Could use a look</h2><button class="linkish small" data-tab="buildings" style="margin-left:auto">All buildings →</button></div>
      <div class="h3-look">${d.bs.filter(r => r.look).map(r => `<button class="h3-lcard" data-building="${r.id}"><span class="h3-name">${r.b.title}<small>${r.b.units} apts</small></span>
        <span class="h3-why">${r.x.overdue} repair${r.x.overdue > 1 ? 's' : ''} past target · ${r.x.open} open</span>${bar(r)}<span class="h3-lfoot">${budgetTxt(r)}<span class="muted">${r.x.closed ? pct(r.x.onTime) : '—'} on time</span></span></button>`).join('')}</div>` : ''}
      ${ok.length ? `<div class="h3-okrow">${icon('ok', 'i14')}<div><b>${ok.length} on track</b><span>${ok.map(r => `<button class="linkish" data-building="${r.id}">${r.b.title}</button>`).join('<span class="sep">·</span>')}</span></div></div>` : ''}
    </section>${forYou(d)}</div></div>`; },

  /* 4 · Letter: one column, today's list is the page, buildings are a strip at the end */
  4: d => `<div class="home h3 h3-letter">${greetBlock(d)}${quietStats(d)}
    ${forYou(d, true)}
    <section><div class="home-sub"><h2>Your buildings</h2><button class="linkish small" data-tab="buildings" style="margin-left:auto">All buildings →</button></div>
      <div class="h3-pills">${d.bs.map(r => `<button class="h3-pill" data-building="${r.id}">${dot(r)}${r.b.title}<span class="muted">${lateTxt(r)}</span></button>`).join('')}</div></section></div>`,

  /* 5 · Small table: same columns for every building, no boxes */
  5: d => `<div class="home h3">${greetBlock(d)}
    <div class="home-split"><section>${subHead(d)}
      <table class="h3-table"><thead><tr><th>Building</th><th>Open</th><th>Late</th><th>On time</th><th>November budget</th></tr></thead><tbody>
      ${d.bs.map(r => `<tr><td><button class="h3-tlink" data-building="${r.id}">${dot(r)}<b>${r.b.title}</b></button></td><td>${r.x.open}</td><td class="${r.x.overdue ? '' : 'muted'}">${r.x.overdue || '—'}</td><td>${r.x.closed ? pct(r.x.onTime) : '—'}</td><td><span class="h3-budget">${bar(r)}${budgetTxt(r)}</span></td></tr>`).join('')}
      </tbody></table>
      <p class="h3-foot muted">${d.closed24} repairs closed since yesterday · typical fix ${d.sd.med.toFixed(1)} days · past-target counts use each priority's target.</p>
    </section>${forYou(d)}</div></div>`,

  /* 6 · Today first: the list leads on the left, a slim building rail on the right */
  6: d => `<div class="home h3">${greetBlock(d)}
    <div class="h3-six">${forYou(d, true)}
      <aside class="h3-rail"><div class="home-sub"><h2>Buildings</h2><button class="linkish small" data-tab="buildings" style="margin-left:auto">All →</button></div>
        ${d.bs.map(r => `<button class="h3-rrow" data-building="${r.id}">${dot(r)}<span>${r.b.title}</span><span class="${r.x.overdue ? '' : 'muted'}">${lateTxt(r)}</span></button>`).join('')}
        <div class="h3-rstats"><div><b>${d.closed24}</b><span>closed since yesterday</span></div><div><b>${d.sd.open.length}</b><span>open</span></div><div><b>${d.sd.med.toFixed(1)}d</b><span>typical fix</span></div></div>
      </aside></div></div>`,
};

function home() {
  const pref = isOwner() ? state.owners[OWNER_SEAT].landing : state.pmLanding;
  if (pref === 'blank') return `<div class="blank" role="region" aria-label="Start page. Choose a section from the menu."></div>`;
  return LAYOUTS[HOME_V](homeData());
}
render();
