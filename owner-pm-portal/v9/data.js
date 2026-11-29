/* Lucas portal v4 · sample data (v3 model plus building descriptors and staff).
   Built on v2's model: one generated year of work orders drives every tab.
   v3 adds HPD deadline fields (served, correct-by, certify-by), cure groups,
   per-building facts for filings, systems for capital hot spots, quote options,
   and timestamps for 311 timing. Everything here is sample data. Benchmarks
   (6.8 days, $235–$250 per job, 12% of rent) and NYC rules come from the
   research brief and the v2 feedback report. */

const DAY = 864e5, HOUR = 3600e3;
const TODAY = new Date('2026-11-16T09:30:00').getTime();
const START = TODAY - 364 * DAY;
const MONTH_START = new Date('2026-11-01T00:00:00').getTime();
const D = s => new Date(s + 'T09:00:00').getTime();

const MANAGER = { name: 'Priya Nair', org: 'S.W. Management' };
const OWNERS_SEED = {
  hartwell: { name: 'Hartwell Residential', contact: 'Elena Hartwell', gate: true, threshold: 5000, tabs: null, landing: 'attention' },
  okafor: { name: 'Ruth Okafor', contact: 'Ruth Okafor', gate: false, threshold: 2500, tabs: null, landing: 'attention' },
  concourse: { name: 'Concourse Holdings LLC', contact: 'David Stein', gate: false, threshold: 10000, tabs: null, landing: 'attention' },
  mercer: { name: 'Ilan Mercer', contact: 'Ilan Mercer', gate: true, threshold: 5000, tabs: null, landing: 'attention' },
};
const OWNER_SEAT = 'hartwell';
const RM_LIMIT_DEFAULT = 1000;

/* sqft, built and boilers drive which filings apply. BBL/BIN are placeholders until real records are loaded. */
const BUILDINGS = [
  { id: 'lucas', name: 'LUCAS · 301 W 45th St', short: '301 W 45th St', units: 176, owner: 'hartwell', budgetMult: 1.1, rent: 2910, perUnit: 79, stage: 1, floors: 18, letters: 'ABCDEFGHJK', crew: ['mp', 'lr'], sqft: 168000, built: 1928, boilers: 2, boilerInspected: '2026-10-22', erp: 0, rentRoll: { amount: 512160, entered: 'Oct 2, 2026', by: 'Elena Hartwell' } },
  { id: 'w148', name: '612 W 148th St', short: '612 W 148th St', units: 48, owner: 'okafor', budgetMult: 1.0, rent: 1650, perUnit: 85, stage: 1.2, floors: 12, letters: 'ABCD', crew: ['jk'], sqft: 41000, built: 1926, boilers: 1, boilerInspected: null, erp: 1840, rentRoll: null },
  { id: 'gc', name: '1830 Grand Concourse', short: '1830 Grand Concourse', units: 62, owner: 'concourse', budgetMult: 0.75, rent: 1420, perUnit: 88, stage: 1.5, floors: 8, letters: 'ABCDEFGH', crew: ['sb', 'hn'], sqft: 54000, built: 1931, boilers: 1, boilerInspected: '2026-11-09', erp: 0, rentRoll: { amount: 88040, entered: 'Sep 30, 2026', by: 'Priya Nair' } },
  { id: 'ham', name: '45 Hamilton Terrace', short: '45 Hamilton Terrace', units: 24, owner: 'okafor', budgetMult: 1.2, rent: 1580, perUnit: 74, stage: 1.1, floors: 6, letters: 'ABCD', crew: ['jk'], sqft: 19500, built: 1910, boilers: 1, boilerInspected: '2026-03-14', erp: 0, rentRoll: null },
  { id: 'e4', name: '318 E 4th St', short: '318 E 4th St', units: 20, owner: 'mercer', budgetMult: 1.1, rent: 2240, perUnit: 76, stage: 0.9, floors: 5, letters: 'ABCD', crew: ['ok'], sqft: 14200, built: 1900, boilers: 1, boilerInspected: '2026-02-02', erp: 0, rentRoll: { amount: 44800, entered: 'Aug 14, 2026', by: 'Ilan Mercer' } },
  { id: 'bed', name: '2104 Bedford Ave', short: '2104 Bedford Ave', units: 36, owner: 'hartwell', budgetMult: 0.8, rent: 1980, perUnit: 84, stage: 0.9, floors: 6, letters: 'ABCDEF', crew: ['ok'], sqft: 31000, built: 1928, boilers: 1, boilerInspected: '2026-11-04', erp: 0, rentRoll: null },
  { id: 'pine', name: '77 Pinehurst Ave', short: '77 Pinehurst Ave', units: 30, owner: 'mercer', budgetMult: 1.1, rent: 1760, perUnit: 72, stage: 1.1, floors: 6, letters: 'ABCDE', crew: ['sb'], sqft: 26500, built: 1935, boilers: 1, boilerInspected: '2026-01-20', erp: 0, rentRoll: null },
];

const PEOPLE = {
  mp: { name: 'Mike Petrov', role: 'Senior handyman', initials: 'MP' },
  lr: { name: 'Luis Romero', role: 'Handyman', initials: 'LR' },
  jk: { name: 'Jamal King', role: 'Super', initials: 'JK' },
  sb: { name: 'Sam Brooks', role: 'Super', initials: 'SB' },
  hn: { name: 'Hana Novak', role: 'Handyman', initials: 'HN' },
  ok: { name: 'Omar Khan', role: 'Super', initials: 'OK' },
  ab: { name: 'Ana Baptiste', role: 'Concierge', initials: 'AB' },
};
/* Building descriptors for the building cards and building pages. */
const BUILDING_INFO = {
  lucas: { title: 'LUCAS', address: '301 W 45th St, Hell’s Kitchen, New York, NY', elevator: true, stabilized: 'mixed', frontDesk: true, staff: [['Dana Whitfield', 'Resident manager'], ['ab']] },
  w148: { title: '612 W 148th', address: '612 W 148th St, Hamilton Heights, New York, NY', elevator: true, stabilized: true, frontDesk: false, staff: [['Marcus Lee', 'Resident manager']] },
  gc: { title: '1830 Grand Concourse', address: '1830 Grand Concourse, Mount Hope, Bronx, NY', elevator: true, stabilized: true, frontDesk: false, staff: [['Grace Ortiz', 'Resident manager']] },
  ham: { title: '45 Hamilton Terrace', address: '45 Hamilton Terrace, Hamilton Heights, New York, NY', elevator: false, stabilized: true, frontDesk: false, staff: [['Marcus Lee', 'Resident manager']] },
  e4: { title: '318 E 4th', address: '318 E 4th St, East Village, New York, NY', elevator: false, stabilized: true, frontDesk: false, staff: [] },
  bed: { title: '2104 Bedford', address: '2104 Bedford Ave, Flatbush, Brooklyn, NY', elevator: false, stabilized: true, frontDesk: false, staff: [['Tomas Reyes', 'Resident manager']] },
  pine: { title: '77 Pinehurst', address: '77 Pinehurst Ave, Hudson Heights, New York, NY', elevator: true, stabilized: true, frontDesk: false, staff: [] },
};
BUILDINGS.forEach(b => Object.assign(b, BUILDING_INFO[b.id]));
const RMS = { lucas: 'Dana Whitfield', w148: 'Marcus Lee', gc: 'Grace Ortiz', ham: 'Marcus Lee', e4: 'Omar Khan', bed: 'Tomas Reyes', pine: 'Sam Brooks' };

const VENDORS_SEED = [
  { id: 'kp', name: 'Kessler Plumbing', trade: 'Plumbing', contact: 'Ray Kessler', phone: '(212) 555-0141', email: 'office@kesslerplumbing.example', rate: '$135/hr · $95 trip', coi: '2027-03-31', base: 380 },
  { id: 'bp', name: 'Boro Pest Control', trade: 'Pests', contact: 'Dee Alvarez', phone: '(718) 555-0198', email: 'dispatch@boropest.example', rate: '$165 per visit', coi: '2026-12-10', base: 165 },
  { id: 'cb', name: 'Citywide Boiler Co.', trade: 'Heat & hot water', contact: 'Frank Ostrowski', phone: '(212) 555-0122', email: 'service@citywideboiler.example', rate: '$180/hr · emergency 1.5×', coi: '2027-06-30', base: 560 },
  { id: 're', name: "Ray's Electric", trade: 'Electrical', contact: 'Ray Tan', phone: '(646) 555-0177', email: 'ray@rayselectric.example', rate: '$125/hr', coi: '2027-01-15', base: 270 },
  { id: 'me', name: 'Midtown Elevator Co.', trade: 'Elevators', contact: 'Service desk', phone: '(212) 555-0109', email: 'service@midtownelevator.example', rate: 'Contract · $1,450/mo + parts', coi: '2027-02-28', base: 620 },
  { id: 'hg', name: 'Hudson Lock & Glass', trade: 'Doors & locks', contact: 'Lina Park', phone: '(917) 555-0163', email: 'jobs@hudsonlock.example', rate: '$110/hr', coi: '2026-11-10', base: 190 },
  { id: 'ax', name: 'Apex Appliance Repair', trade: 'Appliances', contact: 'Tony Ruiz', phone: '(718) 555-0150', email: 'tony@apexappliance.example', rate: '$95 diagnostic', coi: '2027-04-30', base: 240 },
  { id: 'gm', name: 'Greenline Mold Remediation', trade: 'Mold', contact: 'Ana Costa', phone: '(347) 555-0119', email: 'ana@greenline.example', rate: '$450 per room', coi: '2027-05-31', base: 520 },
];

/* Priority targets are the house standard. HPD class drives priority on new work orders. */
const PRIORITIES = [
  { id: 'heat', name: 'Heat', targetH: 12 }, { id: 'emergency', name: 'Emergency', targetH: 24 },
  { id: 'urgent', name: 'Urgent', targetH: 7 * 24 }, { id: 'routine', name: 'Routine', targetH: 14 * 24 },
];
/* HPD correction periods (from date of service). Heat has no time to correct. */
const CURE = {
  heat: { cls: 'C', label: 'Heat · correct immediately', days: 0, prio: 'heat' },
  c24: { cls: 'C', label: 'Class C · 24 hours', days: 1, prio: 'emergency' },
  c21: { cls: 'C', label: 'Class C · 21 days (lead, window guards, mold, pests)', days: 21, prio: 'urgent' },
  c14: { cls: 'C', label: 'Class C · 14 days (self-closing doors)', days: 14, prio: 'urgent' },
  b30: { cls: 'B', label: 'Class B · 30 days', days: 30, prio: 'urgent' },
  a90: { cls: 'A', label: 'Class A · 90 days', days: 90, prio: 'routine' },
};

const CATS = [
  { id: 'heat', name: 'Heat & hot water', vendor: ['cb', .3], crewCost: 60, assign: 1.2, wait: 5.5, work: 3, budget: 260 },
  { id: 'plumb', name: 'Plumbing', vendor: ['kp', .3], crewCost: 70, assign: 3, wait: 30, work: 8, budget: 190 },
  { id: 'appl', name: 'Appliances', vendor: ['ax', .3], crewCost: 120, assign: 8, wait: 64, work: 18, budget: 160 },
  { id: 'elec', name: 'Electrical', vendor: ['re', .35], crewCost: 45, assign: 4, wait: 26, work: 5, budget: 130 },
  { id: 'common', name: 'Common areas', vendor: ['me', .12], crewCost: 40, assign: 2, wait: 18, work: 4, budget: 90 },
  { id: 'pest', name: 'Pests', vendor: ['bp', .9], crewCost: 30, assign: 5, wait: 92, work: 2, budget: 160 },
  { id: 'doors', name: 'Doors, windows & locks', vendor: ['hg', .25], crewCost: 35, assign: 6, wait: 20, work: 3, budget: 70 },
  { id: 'mold', name: 'Mold', vendor: ['gm', .4], crewCost: 60, assign: 4, wait: 40, work: 6, budget: 300 },
  { id: 'paint', name: 'Paint & plaster', vendor: [null, 0], crewCost: 70, assign: 6, wait: 48, work: 6, budget: 110 },
];
const TITLES = {
  heat: [['No heat since last night', 'heat'], ['Radiator cold in back bedroom', 'heat'], ['No hot water on my line', 'heat'], ['Radiator hissing and banging', 'urgent']],
  plumb: [['Leak under bathroom sink', 'urgent'], ['Water dripping from the ceiling', 'emergency'], ['Toilet running nonstop', 'routine'], ['Kitchen sink draining slowly', 'routine']],
  appl: [['Fridge not cooling', 'urgent'], ['Stove burner won’t light', 'routine'], ['Dishwasher leaking onto floor', 'urgent']],
  elec: [['Outlet sparks when plugged in', 'emergency'], ['Hallway light out', 'urgent'], ['Breaker keeps tripping', 'urgent']],
  common: [['Stair door propped open again', 'urgent'], ['Parcels stacked into the walkway', 'routine'], ['Lobby door not latching', 'urgent'], ['Basement light out', 'routine'], ['Roof drain clogged', 'urgent']],
  pest: [['Mice in the kitchen', 'urgent'], ['Roaches in the kitchen', 'urgent'], ['Bedbugs reported in bedroom', 'emergency']],
  doors: [['Apartment door lock sticking', 'routine'], ['Window won’t close fully', 'routine'], ['Self-closing door not latching', 'urgent']],
  mold: [['Mold in the bathroom', 'urgent'], ['Mold on bedroom wall', 'urgent']],
  paint: [['Peeling paint', 'routine'], ['Ceiling plaster cracking', 'routine']],
};
const COMMON_SPOTS = ['Lobby', 'Stair A', 'Stair B', 'Basement', 'Roof', 'Package room'];
const SPOT_FOR = { 'Stair door propped open again': ['Stair A', 'Stair B'], 'Parcels stacked into the walkway': ['Package room'], 'Lobby door not latching': ['Lobby'], 'Basement light out': ['Basement'], 'Roof drain clogged': ['Roof'] };
const OPS_ONLY = /Parcels|propped open|light out/; // operations, not repairs: left out of hot spots

function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
function lognorm(r, sigma) { const u = Math.max(1e-9, r()), v = r(); return Math.exp(sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) - sigma * sigma / 2); }
function unitsOf(b) { const out = []; for (let f = 2; f <= b.floors + 1 && out.length < b.units; f++) for (const l of b.letters) { if (out.length < b.units) out.push(f + l); } return out; }

/* Recurring problems, so hot spots and systems have real stories. [unit, cat, count, title, who] */
const PROBLEMS = {
  lucas: [['8C', 'plumb', 1, 'Leak from ceiling', 'kp'], ['9C', 'plumb', 2, 'Leak from ceiling'], ['10C', 'plumb', 2, 'Leak from ceiling'], ['11C', 'plumb', 1, 'Leak from ceiling', 'kp'],
    ['6B', 'pest', 4, 'Mice in the kitchen'], ['11G', 'heat', 3, 'No heat since last night'], ['14A', 'appl', 3, 'Fridge not cooling'],
    ['Elevator 2', 'common', 4, 'Elevator 2 door won’t close', 'me'], ['Basement', 'heat', 3, 'Boiler service call', 'cb']],
  w148: [['6B', 'pest', 4, 'Mice in the kitchen']], gc: [['Basement', 'heat', 5, 'Boiler short-cycling', 'cb']],
  ham: [['4A', 'pest', 3, 'Roaches in the kitchen']], e4: [['3B', 'plumb', 3, 'Leak under bathroom sink']],
  bed: [['3A', 'plumb', 2, 'Leak into bathroom ceiling', 'kp'], ['2A', 'plumb', 1, 'Leak into bathroom ceiling', 'kp']], pine: [['2C', 'doors', 3, 'Window won’t close fully']],
};

const JOBS = (() => {
  const jobs = []; let n = 1000;
  BUILDINGS.forEach((b, bi) => {
    const r = rng(7001 + bi * 131), pick = a => a[Math.floor(r() * a.length)], units = unitsOf(b);
    const make = (day, cat, unit, title, prio, who) => {
      const c = CATS.find(x => x.id === cat);
      if (!who) who = c.vendor[0] && r() < c.vendor[1] ? c.vendor[0] : pick(b.crew);
      const vendor = !PEOPLE[who];
      const rush = prio === 'heat' || prio === 'emergency' ? .12 : 1; // emergencies jump the schedule
      const a = c.assign * lognorm(r, .6) * (rush < 1 ? .3 : 1), w = c.wait * (vendor ? 1.5 : .75) * b.stage * lognorm(r, .7) * rush, k = c.work * lognorm(r, .5);
      const created = START + day * DAY + Math.floor(r() * 12) * HOUR;
      const done = created + (a + w + k) * HOUR;
      const cost = vendor ? VENDORS_SEED.find(v => v.id === who).base * lognorm(r, .5) : c.crewCost * lognorm(r, .6);
      const job = { id: 'WO-' + (n++), b: b.id, unit, cat, title, prio, who, created, stages: [a, w, k], closed: done <= TODAY ? done : null, cost: Math.round(cost / 5) * 5 };
      if (vendor) job.invoice = `${VENDORS_SEED.find(v => v.id === who).name.split(' ')[0].replace(/[^A-Za-z]/g, '')}-${2000 + n}.pdf`;
      jobs.push(job); return job;
    };
    const perYear = Math.round(b.units * 0.86 * 12);
    for (let i = 0; i < perYear; i++) {
      const day = Math.floor(r() * 365), m = new Date(START + day * DAY).getMonth(), heating = m >= 9 || m <= 3;
      const weights = { heat: heating ? .2 : .05, plumb: .24, appl: .11, elec: .08, common: .09, pest: .09, doors: .09, mold: .03, paint: .05 };
      let x = r() * Object.values(weights).reduce((s, v) => s + v, 0), cat = 'paint';
      for (const [k, v] of Object.entries(weights)) { if ((x -= v) <= 0) { cat = k; break; } }
      const [title, prio] = pick(TITLES[cat]);
      make(day, cat, cat === 'common' ? pick(SPOT_FOR[title] || COMMON_SPOTS) : pick(units), title, (prio === 'heat' && !heating) ? 'urgent' : prio);
    }
    (PROBLEMS[b.id] || []).forEach(([unit, cat, count, title, who], pi) => {
      for (let i = 0; i < count; i++) make(364 - 85 + Math.floor((i + pi * .3) * 80 / Math.max(count, 2)) % 80 + Math.floor(r() * 4), cat, unit, title, cat === 'heat' ? 'heat' : 'urgent', who);
    });
    const mine = jobs.filter(j => j.b === b.id), total = mine.reduce((s, j) => s + j.cost, 0), target = b.perUnit * b.units * 12;
    mine.forEach(j => { j.cost = Math.max(5, Math.round(j.cost * target / total / 5) * 5); });
  });
  return jobs.sort((a, b) => b.created - a.created);
})();

/* Jobs stuck open: [b, unit, cat, title, prio, who, age in days] */
const STUCK = [
  ['lucas', '7B', 'doors', 'Window sash won’t close fully', 'routine', 'mp', 41], ['lucas', '8D', 'plumb', 'No cold water at bathroom sink', 'emergency', 'kp', 1.95],
  ['lucas', '10C', 'plumb', 'Water-damaged ceiling, bathroom', 'urgent', 'lr', 26], ['lucas', '6B', 'pest', 'Mice in kitchen', 'urgent', 'bp', 13],
  ['lucas', '15J', 'elec', 'Broken intercom handset', 'urgent', 're', 11], ['lucas', '11A', 'paint', 'Defective plaster, bedroom ceiling', 'urgent', 'mp', 6],
  ['gc', 'Entire building', 'heat', 'No heat, whole building', 'heat', 'cb', 0.1], ['gc', '2J', 'pest', 'Mice in the kitchen', 'urgent', 'bp', 20], ['gc', 'Lobby', 'elec', 'Intercom dead', 'urgent', 're', 11],
  ['bed', '3A', 'mold', 'Mold, bathroom ceiling', 'emergency', 'gm', 13], ['w148', '6B', 'pest', 'Mice in kitchen', 'urgent', 'bp', 13],
  ['pine', '2C', 'doors', 'Window won’t close fully', 'routine', 'sb', 9], ['ham', '4A', 'pest', 'Roaches in the kitchen', 'urgent', 'bp', 5], ['e4', '3B', 'plumb', 'Leak under bathroom sink', 'urgent', 'ok', 3],
];
STUCK.forEach(([b, unit, cat, title, prio, who, ageD], i) => {
  JOBS.unshift({ id: 'WO-' + (9100 + i), b, unit, cat, title, prio, who, created: TODAY - ageD * DAY, stages: [2, ageD * 24 - 2, 0], closed: null, cost: 0, stuck: true });
});
/* Repairs finished but not yet certified to HPD. */
[['lucas', '4C', 'plumb', 'Leak from ceiling, HPD violation', 'kp', '2026-10-24', '2026-11-11', 640], ['gc', '2B', 'paint', 'Lead paint, peeling', 'hn', '2026-10-28', '2026-11-06', 380], ['bed', '1B', 'elec', 'Smoke detector missing', 'ok', '2026-11-03', '2026-11-09', 45], ['lucas', '9B', 'plumb', 'Leaking radiator valve', 'kp', '2026-10-06', '2026-10-15', 520]]
  .forEach(([b, unit, cat, title, who, c, d, cost], i) => JOBS.unshift({ id: 'WO-' + (9150 + i), b, unit, cat, title, prio: 'urgent', who, created: D(c), stages: [3, (D(d) - D(c)) / HOUR - 9, 6], closed: D(d), cost, invoice: PEOPLE[who] ? undefined : `Kessler-${4500 + i}.pdf` }));
const WO_OF = (b, unit, title) => JOBS.find(j => j.b === b && j.unit === unit && j.title === title)?.id || null;

/* ---------- HPD violations. Correct-by and certify-by come from the HPD record (sample values here). ---------- */
function viol(id, b, cure, title, where, cat, issued, opts = {}) {
  const c = CURE[cure], served = cure === 'heat' ? D(issued) : D(issued) + 5 * DAY;
  const correctBy = served + c.days * DAY;
  return { id, b, cure, cls: c.cls, heat: cure === 'heat', title, where, cat, issued: D(issued), served, correctBy, certifyBy: opts.certifyBy ? D(opts.certifyBy) : correctBy + 14 * DAY,
    wo: opts.wo ?? null, status: opts.status ?? 'open', reinspect: /lead|mold/i.test(title) || cat === 'mold', asOf: 'Nov 15, 2026',
    certifiedOn: opts.certifiedOn ? D(opts.certifiedOn) : null, conf: opts.conf ?? null, attach: opts.attach ?? null };
}
const VIOLATIONS = [
  viol('v1', 'lucas', 'c24', 'No cold water at bathroom sink', '8D', 'plumb', '2026-11-10', { wo: WO_OF('lucas', '8D', 'No cold water at bathroom sink') }),
  viol('v2', 'lucas', 'c14', 'Self-closing door does not latch', 'Stair B', 'doors', '2026-11-03'),
  viol('v3', 'lucas', 'c21', 'Mice', '6B', 'pest', '2026-11-03', { wo: WO_OF('lucas', '6B', 'Mice in kitchen') }),
  viol('v4', 'lucas', 'b30', 'Broken intercom handset', '15J', 'elec', '2026-11-05', { wo: WO_OF('lucas', '15J', 'Broken intercom handset') }),
  viol('v5', 'lucas', 'b30', 'Defective plaster, bedroom ceiling', '11A', 'paint', '2026-11-10', { wo: WO_OF('lucas', '11A', 'Defective plaster, bedroom ceiling') }),
  viol('v6', 'lucas', 'b30', 'Water-damaged ceiling, bathroom', '10C', 'plumb', '2026-11-12', { wo: WO_OF('lucas', '10C', 'Water-damaged ceiling, bathroom') }),
  viol('v7', 'lucas', 'a90', 'Peeling paint, bathroom', '3C', 'paint', '2026-09-03'),
  viol('v8', 'lucas', 'a90', 'Door chain missing', '10D', 'doors', '2026-11-04'),
  viol('v9', 'lucas', 'b30', 'Leak from ceiling', '4C', 'plumb', '2026-10-20', { wo: WO_OF('lucas', '4C', 'Leak from ceiling, HPD violation'), status: 'corrected', certifyBy: '2026-12-03' }),
  viol('v10', 'gc', 'heat', 'Inadequate heat', 'Entire building', 'heat', '2026-11-16', { wo: WO_OF('gc', 'Entire building', 'No heat, whole building') }),
  viol('v11', 'gc', 'c21', 'Window guard missing', '5E', 'doors', '2026-10-31'),
  viol('v12', 'gc', 'c21', 'Mice', '2J', 'pest', '2026-10-29', { wo: WO_OF('gc', '2J', 'Mice in the kitchen') }),
  viol('v13', 'gc', 'b30', 'Broken intercom', 'Lobby', 'elec', '2026-11-05', { wo: WO_OF('gc', 'Lobby', 'Intercom dead') }),
  viol('v14', 'gc', 'c21', 'Lead paint, peeling', '2B', 'paint', '2026-10-20', { wo: WO_OF('gc', '2B', 'Lead paint, peeling'), status: 'corrected', certifyBy: '2026-11-25' }),
  viol('v15', 'bed', 'c21', 'Mold, bathroom ceiling', '3A', 'mold', '2026-11-03', { wo: WO_OF('bed', '3A', 'Mold, bathroom ceiling') }),
  viol('v16', 'bed', 'b30', 'Window sash defective', '2C', 'doors', '2026-11-01'),
  viol('v17', 'bed', 'b30', 'Smoke detector missing', '1B', 'elec', '2026-10-30', { wo: WO_OF('bed', '1B', 'Smoke detector missing'), status: 'corrected', certifyBy: '2026-11-28' }),
  viol('v18', 'w148', 'c21', 'Mice', '6B', 'pest', '2026-11-03', { wo: WO_OF('w148', '6B', 'Mice in kitchen') }),
  viol('v19', 'w148', 'a90', 'Door chain missing', '10D', 'doors', '2026-11-04'),
  viol('v20', 'ham', 'c21', 'Roaches', '4A', 'pest', '2026-11-08', { wo: WO_OF('ham', '4A', 'Roaches in the kitchen') }),
  viol('v21', 'pine', 'a90', 'Window does not close', '2C', 'doors', '2026-10-20', { wo: WO_OF('pine', '2C', 'Window won’t close fully') }),
  viol('v22', 'e4', 'a90', 'Peeling paint, hallway', '3rd floor hall', 'paint', '2026-10-07'),
  /* Already filed, so owners have a finished certification record to open (sample). */
  viol('v23', 'lucas', 'b30', 'Leaking radiator valve', '9B', 'plumb', '2026-09-28', { wo: WO_OF('lucas', '9B', 'Leaking radiator valve'), status: 'certified', certifyBy: '2026-11-16', certifiedOn: '2026-11-04', conf: 'CC-2611-04417', attach: { invoice: true, photos: true } }),
];

/* ---------- 311 complaints (HPD complaint records carry the apartment). filed = timestamp ---------- */
const C311 = [
  { id: 'q1', b: 'lucas', type: 'HEAT/HOT WATER', where: 'Entire building', cat: 'heat', filed: D('2026-11-09') - 7 * HOUR + 14 * 60e3, note: 'Filed overnight' },
  { id: 'q2', b: 'lucas', type: 'WATER LEAK', where: '12D', cat: 'plumb', filed: D('2026-11-12') + 10 * HOUR + 40 * 60e3, note: 'Tenant has never used the lobby QR code' },
  { id: 'q3', b: 'lucas', type: 'DOOR/WINDOW', where: '16H', cat: 'doors', filed: D('2026-11-13') + 2 * HOUR },
  { id: 'q4', b: 'lucas', type: 'PLUMBING', where: '8D', cat: 'plumb', filed: TODAY - 2.2 * DAY },
  { id: 'q5', b: 'lucas', type: 'UNSANITARY CONDITION', where: '6B', cat: 'pest', filed: D('2026-11-08') + 9 * HOUR },
  { id: 'q6', b: 'lucas', type: 'PAINT/PLASTER', where: '11A', cat: 'paint', filed: D('2026-11-12') - HOUR },
  { id: 'q7', b: 'gc', type: 'HEAT/HOT WATER', where: 'Entire building', cat: 'heat', filed: TODAY - 2.7 * HOUR },
  { id: 'q8', b: 'gc', type: 'HEAT/HOT WATER', where: '4F', cat: 'heat', filed: D('2026-11-12') + 13 * HOUR, note: 'Second heat complaint this week' },
  { id: 'q9', b: 'gc', type: 'UNSANITARY CONDITION', where: '2J', cat: 'pest', filed: D('2026-10-25') + 4 * HOUR },
  { id: 'q10', b: 'w148', type: 'WATER LEAK', where: '2D', cat: 'plumb', filed: D('2026-11-12') + 10 * HOUR, note: 'Tenant has never filed in Lucas' },
  { id: 'q11', b: 'bed', type: 'PAINT/PLASTER', where: '3A', cat: 'mold', filed: D('2026-11-02') },
  { id: 'q12', b: 'ham', type: 'UNSANITARY CONDITION', where: '4A', cat: 'pest', filed: D('2026-11-06') + 7 * HOUR },
  { id: 'q13', b: 'ham', type: 'UNSANITARY CONDITION', where: '4A', cat: 'pest', filed: D('2026-11-07') + 7 * HOUR, dupOf: 'q12' },
];

/* ---------- Systems: capital items that span units ---------- */
const SYSTEMS = [
  { id: 's1', b: 'lucas', name: 'C line riser, floors 6–12', label: 'the C line riser', match: /leak from ceiling|water-damaged/i, units: ['6C', '7C', '8C', '9C', '10C', '11C', '12C'], cat: 'plumb', approval: 'a1' },
  { id: 's2', b: 'lucas', name: 'Elevator 2', label: 'Elevator 2', match: /elevator/i, units: ['Elevator 2'], cat: 'common', approval: 'a6' },
  { id: 's3', b: 'lucas', name: 'Boiler', label: 'the boiler', match: /boiler/i, units: ['Basement'], cat: 'heat', approval: 'a2' },
  { id: 's4', b: 'gc', name: 'Boiler', label: 'the boiler', match: /boiler/i, units: ['Basement'], cat: 'heat', approval: 'a3' },
  { id: 's5', b: 'bed', name: 'A line bathroom stack', label: 'the A line bathroom stack', match: /leak into bathroom|mold/i, units: ['2A', '3A', '4A'], cat: 'plumb', approval: 'a4' },
];

/* ---------- Approvals: quotes above the resident manager's limit. Options = competing quotes. ---------- */
const APPROVALS = [
  { id: 'a1', b: 'lucas', system: 's1', title: 'Replace C line riser, floors 6–12', by: 'Dana Whitfield', requested: TODAY - 1.7 * DAY, status: 'pending',
    options: [{ vendor: 'kp', amount: 14500, file: 'Kessler-quote-riser.pdf', note: 'Full riser, 10-day job' }, { vendor: 'xx', vendorName: 'Metro Pipe Works', amount: 17200, file: 'MetroPipe-quote-118.pdf', note: 'Includes ceiling restoration' }],
    recommend: 0, pmNote: 'Kessler is lower and has done the last five patches on this line, so they know it.' },
  { id: 'a2', b: 'lucas', system: 's3', title: 'Boiler burner tune-up and new nozzle', by: 'Dana Whitfield', requested: TODAY - 2.4 * DAY, status: 'pending',
    options: [{ vendor: 'cb', amount: 1350, file: 'Citywide-est-0932.pdf', note: 'Next-day visit' }], recommend: 0 },
  { id: 'a3', b: 'gc', system: 's4', title: 'Rebuild boiler stack', by: 'Grace Ortiz', requested: TODAY - 0.3 * DAY, status: 'pending',
    options: [{ vendor: 'cb', amount: 3800, file: 'Citywide-est-0950.pdf', note: '' }], recommend: 0 },
  { id: 'a4', b: 'bed', system: 's5', title: 'Open wall and replace shower body, 3A', by: 'Tomas Reyes', requested: TODAY - 3.6 * DAY, status: 'pending',
    options: [{ vendor: 'kp', amount: 6200, file: 'Kessler-quote-3A.pdf', note: 'Mold remediation by Greenline included' }, { vendor: 'xx', vendorName: 'Brooklyn Bath Co.', amount: 7400, file: 'BBC-quote-77.pdf', note: '' }],
    recommend: 0, pmNote: 'Recommend Kessler. The Class C mold violation has a 21-day cure; this has to start this week.' },
  { id: 'a5', b: 'e4', title: 'Replace lobby entry door and closer', by: 'Omar Khan', requested: TODAY - 4.2 * DAY, status: 'pending',
    options: [{ vendor: 'hg', amount: 2900, file: 'Hudson-quote-118.pdf', note: '' }], recommend: 0 },
  { id: 'a6', b: 'lucas', system: 's2', title: 'Elevator 2 modernization, design and permit', by: 'Dana Whitfield', requested: TODAY - 6 * DAY, status: 'pending',
    options: [{ vendor: 'me', amount: 68000, file: 'Midtown-modernization.pdf', note: 'Controller and door operator' }], recommend: 0, pmNote: 'Recommend getting a second quote before deciding; nothing is unsafe today.' },
];
/* Emergency work done first and reported after, as most management agreements allow. */
const EMERGENCIES = [
  { id: 'e1', b: 'lucas', title: 'Boiler relay replaced overnight, heat restored by 4 am', vendor: 'cb', amount: 1850, when: TODAY - 1.1 * DAY, by: 'Dana Whitfield', ack: false },
  { id: 'e2', b: 'gc', title: 'Burst pipe isolated and repaired, 6th floor', vendor: 'kp', amount: 2400, when: TODAY - 5 * DAY, by: 'Grace Ortiz', ack: true },
];
/* Approved by resident managers under their limit, shown read-only to the PM. Two Hudson quotes on one door look split. */
const RM_APPROVED = [
  { b: 'lucas', title: 'Lobby door closer replaced', vendor: 'hg', amount: 900, when: TODAY - 9 * DAY, by: 'Dana Whitfield' },
  { b: 'lucas', title: 'Lobby door hinges and frame repair', vendor: 'hg', amount: 850, when: TODAY - 4 * DAY, by: 'Dana Whitfield' },
  { b: 'lucas', title: 'Two radiator valves, 11G and 11H', vendor: 'cb', amount: 640, when: TODAY - 3 * DAY, by: 'Dana Whitfield' },
  { b: 'gc', title: 'Intercom handset replacements (3)', vendor: 're', amount: 420, when: TODAY - 6 * DAY, by: 'Grace Ortiz' },
];
const HISTORY_SEED = [
  { b: 'lucas', title: 'LED retrofit, hallway lighting floors 1–4', amount: 2200, decision: 'approved', by: 'Priya Nair', when: 'Oct 28' },
  { b: 'lucas', title: 'Lobby repaint', amount: 3900, decision: 'declined', by: 'Hartwell Residential', when: 'Oct 20', note: 'Wait until spring.' },
];

/* ---------- Owner questions and activity ---------- */
const THREADS_SEED = [
  { id: 't1', b: 'lucas', ref: 'Elevator 2 · 4 repairs in 90 days', msgs: [
    { from: 'owner', text: 'Is this the same door problem as September? Should we be thinking about modernization?', when: 'Nov 11, 4:02 pm' },
    { from: 'pm', text: 'Same door, fourth call in 90 days. Midtown quoted $68,000 to modernize; it’s in Approvals. I’d get a second quote first.', when: 'Nov 12, 9:15 am' }] },
  { id: 't2', b: 'bed', ref: 'Heat & hot water spend · last 30 days', msgs: [{ from: 'owner', text: 'Heat spend looks high for Bedford this month. Anything we should know?', when: 'Nov 15, 8:40 pm' }] },
];
const ACTIVITY_SEED = [
  { b: 'lucas', t: TODAY - 0.01 * DAY, ico: 'in', tone: 'brand', who: 'kp', what: 'Checked in at 8D for the no-cold-water repair (HPD Class C).' },
  { b: 'gc', t: TODAY - 0.09 * DAY, ico: 'alert', tone: 'danger', who: 'HPD', what: 'Issued a heat violation for the whole building. Citywide Boiler is on the way.' },
  { b: 'lucas', t: TODAY - 1.1 * DAY, ico: 'alert', tone: 'warn', who: 'Dana Whitfield', what: 'Emergency boiler relay replacement overnight, $1,850. Heat back by 4 am. Waiting for owner acknowledgment.' },
  { b: 'lucas', t: TODAY - 1.7 * DAY, ico: 'ask', tone: 'warn', who: 'Dana Whitfield', what: 'Requested approval for the C line riser replacement, two quotes attached.' },
  { b: 'lucas', t: TODAY - 5 * DAY, ico: 'ok', tone: 'ok', who: 'mp', what: 'Closed 4 work orders: 2 leaks, 1 lock, 1 light.' },
  { b: 'bed', t: TODAY - 7 * DAY, ico: 'ok', tone: 'ok', who: 'ok', what: 'Replaced the smoke detector in 1B. HPD violation corrected, certification pending.' },
];
