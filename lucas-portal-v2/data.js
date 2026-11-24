/* Lucas portal v2 · sample data.
   One generated year of work orders drives every tab, so vendor spend, unit
   history, category spend, repeat hot spots and stage times all agree.
   Buildings, people, vendors, violations and dollar figures are invented.
   Benchmarks (6.8 days, 12% of rent, HPD penalty ranges and cure windows)
   come from the research brief. */

const DAY = 864e5;
const TODAY = new Date('2026-11-16T09:30:00').getTime();
const START = TODAY - 364 * DAY;

const MANAGER = { name: 'Priya Nair', org: 'S.W. Management' };
const OWNERS = {
  hartwell: { name: 'Hartwell Residential', contact: 'Elena Hartwell', gate: true, threshold: 5000 },
  okafor: { name: 'Ruth Okafor', contact: 'Ruth Okafor', gate: false, threshold: 2500 },
  concourse: { name: 'Concourse Holdings LLC', contact: 'David Stein', gate: false, threshold: 10000 },
  mercer: { name: 'Ilan Mercer', contact: 'Ilan Mercer', gate: true, threshold: 2500 },
};
const OWNER_SEAT = 'hartwell';
const PM_LIMIT_FROM = 1000; // above the resident manager's limit, requests reach the portal

const BUILDINGS = [
  { id: 'lucas', name: 'LUCAS · 301 W 45th St', short: '301 W 45th St', units: 176, owner: 'hartwell', budget: 16000, mtd: 9120, rent: 2910, perUnit: 79, stage: 1, floors: 18, letters: 'ABCDEFGHJK', crew: ['mp', 'lr'], bbl: '1-01035-00XX' },
  { id: 'w148', name: '612 W 148th St', short: '612 W 148th St', units: 48, owner: 'okafor', budget: 4000, mtd: 2410, rent: 1650, perUnit: 85, stage: 1.2, floors: 12, letters: 'ABCD', crew: ['jk'] },
  { id: 'gc', name: '1830 Grand Concourse', short: '1830 Grand Concourse', units: 62, owner: 'concourse', budget: 5200, mtd: 4920, rent: 1420, perUnit: 88, stage: 1.5, floors: 8, letters: 'ABCDEFGH', crew: ['sb', 'hn'] },
  { id: 'ham', name: '45 Hamilton Terrace', short: '45 Hamilton Terrace', units: 24, owner: 'okafor', budget: 2000, mtd: 880, rent: 1580, perUnit: 74, stage: 1.1, floors: 6, letters: 'ABCD', crew: ['jk'] },
  { id: 'e4', name: '318 E 4th St', short: '318 E 4th St', units: 20, owner: 'mercer', budget: 1700, mtd: 640, rent: 2240, perUnit: 76, stage: 0.9, floors: 5, letters: 'ABCD', crew: ['ok'] },
  { id: 'bed', name: '2104 Bedford Ave', short: '2104 Bedford Ave', units: 36, owner: 'hartwell', budget: 3600, mtd: 2950, rent: 1980, perUnit: 84, stage: 0.9, floors: 6, letters: 'ABCDEF', crew: ['ok'] },
  { id: 'pine', name: '77 Pinehurst Ave', short: '77 Pinehurst Ave', units: 30, owner: 'mercer', budget: 2400, mtd: 1100, rent: 1760, perUnit: 72, stage: 1.1, floors: 6, letters: 'ABCDE', crew: ['sb'] },
];

const PEOPLE = {
  mp: { name: 'Mike Petrov', role: 'Senior handyman', type: 'staff', initials: 'MP' },
  lr: { name: 'Luis Romero', role: 'Handyman', type: 'staff', initials: 'LR' },
  jk: { name: 'Jamal King', role: 'Super', type: 'staff', initials: 'JK' },
  sb: { name: 'Sam Brooks', role: 'Super', type: 'staff', initials: 'SB' },
  hn: { name: 'Hana Novak', role: 'Handyman', type: 'staff', initials: 'HN' },
  ok: { name: 'Omar Khan', role: 'Super', type: 'staff', initials: 'OK' },
};

/* Outside vendors. The portal can add more. */
const VENDORS_SEED = [
  { id: 'kp', name: 'Kessler Plumbing', trade: 'Plumbing', contact: 'Ray Kessler', phone: '(212) 555-0141', email: 'office@kesslerplumbing.example', rate: '$135/hr · $95 trip', coi: '2027-03-31', base: 380 },
  { id: 'bp', name: 'Boro Pest Control', trade: 'Pests', contact: 'Dee Alvarez', phone: '(718) 555-0198', email: 'dispatch@boropest.example', rate: '$165 per visit', coi: '2026-12-10', base: 165 },
  { id: 'cb', name: 'Citywide Boiler Co.', trade: 'Heat & hot water', contact: 'Frank Ostrowski', phone: '(212) 555-0122', email: 'service@citywideboiler.example', rate: '$180/hr · emergency 1.5×', coi: '2027-06-30', base: 560 },
  { id: 're', name: "Ray's Electric", trade: 'Electrical', contact: 'Ray Tan', phone: '(646) 555-0177', email: 'ray@rayselectric.example', rate: '$125/hr', coi: '2027-01-15', base: 270 },
  { id: 'me', name: 'Midtown Elevator Co.', trade: 'Elevators', contact: 'Service desk', phone: '(212) 555-0109', email: 'service@midtownelevator.example', rate: 'Contract · $1,450/mo + parts', coi: '2027-02-28', base: 620 },
  { id: 'hg', name: 'Hudson Lock & Glass', trade: 'Doors & locks', contact: 'Lina Park', phone: '(917) 555-0163', email: 'jobs@hudsonlock.example', rate: '$110/hr', coi: '2026-11-30', base: 190 },
  { id: 'ax', name: 'Apex Appliance Repair', trade: 'Appliances', contact: 'Tony Ruiz', phone: '(718) 555-0150', email: 'tony@apexappliance.example', rate: '$95 diagnostic', coi: '2027-04-30', base: 240 },
];

const CATS = [
  { id: 'heat', name: 'Heat & hot water', vendor: ['cb', .3], crewCost: 60, assign: 1.2, wait: 5.5, work: 3 },
  { id: 'plumb', name: 'Plumbing', vendor: ['kp', .3], crewCost: 70, assign: 3, wait: 30, work: 8 },
  { id: 'appl', name: 'Appliances', vendor: ['ax', .3], crewCost: 120, assign: 8, wait: 64, work: 18 },
  { id: 'elec', name: 'Electrical', vendor: ['re', .35], crewCost: 45, assign: 4, wait: 26, work: 5 },
  { id: 'common', name: 'Common areas', vendor: ['me', .12], crewCost: 40, assign: 2, wait: 18, work: 4 },
  { id: 'pest', name: 'Pests', vendor: ['bp', .9], crewCost: 30, assign: 5, wait: 92, work: 2 },
  { id: 'doors', name: 'Doors & locks', vendor: ['hg', .25], crewCost: 35, assign: 6, wait: 20, work: 3 },
];
const TITLES = {
  heat: [['No heat since last night', 'heat'], ['Radiator cold in back bedroom', 'heat'], ['No hot water on my line', 'heat'], ['Radiator hissing and banging', 'urgent']],
  plumb: [['Leak under bathroom sink', 'urgent'], ['Water dripping from the ceiling', 'emergency'], ['Toilet running nonstop', 'routine'], ['Kitchen sink draining slowly', 'routine']],
  appl: [['Fridge not cooling', 'urgent'], ['Stove burner won’t light', 'routine'], ['Dishwasher leaking onto floor', 'urgent']],
  elec: [['Outlet sparks when plugged in', 'emergency'], ['Hallway light out', 'urgent'], ['Breaker keeps tripping', 'urgent']],
  common: [['Stair door propped open again', 'urgent'], ['Parcels stacked into the walkway', 'routine'], ['Lobby door not latching', 'urgent'], ['Basement light out', 'routine'], ['Roof drain clogged', 'urgent']],
  pest: [['Mice in the kitchen', 'urgent'], ['Roaches, again', 'urgent'], ['Bedbugs reported in bedroom', 'emergency']],
  doors: [['Apartment door lock sticking', 'routine'], ['Window won’t close fully', 'routine'], ['Self-closing door not latching', 'urgent']],
};
const COMMON_SPOTS = ['Lobby', 'Stair A', 'Stair B', 'Basement', 'Roof', 'Package room'];
const SPOT_FOR = { 'Stair door propped open again': ['Stair A', 'Stair B'], 'Parcels stacked into the walkway': ['Package room'], 'Lobby door not latching': ['Lobby'], 'Basement light out': ['Basement'], 'Roof drain clogged': ['Roof'] };
const OPS_ONLY = /Parcels|propped open/; // operations, not repairs: left out of hot spots

function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
function lognorm(r, sigma) { const u = Math.max(1e-9, r()), v = r(); return Math.exp(sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) - sigma * sigma / 2); }
function unitsOf(b) { const out = []; for (let f = 2; f <= b.floors + 1 && out.length < b.units; f++) for (const l of b.letters) { if (out.length < b.units) out.push(f + l); } return out; }

/* Repeat problems seeded so hot spots and unit histories have real stories. [unit, cat, count, title, who] */
const PROBLEMS = {
  lucas: [['10C', 'plumb', 3, 'Leak from ceiling'], ['6B', 'pest', 4, 'Mice in the kitchen'], ['11G', 'heat', 3, 'No heat in bedroom'], ['14A', 'appl', 3, 'Fridge not cooling'],
    ['Elevator 2', 'common', 4, 'Elevator 2 door won’t close', 'me'], ['Basement', 'heat', 3, 'Boiler service call', 'cb']],
  w148: [['6B', 'pest', 4, 'Mice in the kitchen']], gc: [['Basement', 'heat', 5, 'Boiler short-cycling', 'cb']],
  ham: [['4A', 'pest', 3, 'Roaches, again']], e4: [['3B', 'plumb', 3, 'Leak under bathroom sink']],
  bed: [['3A', 'plumb', 3, 'Leak into bathroom ceiling', 'kp']], pine: [['2C', 'doors', 3, 'Window won’t close fully']],
};

const JOBS = (() => {
  const jobs = []; let n = 1000;
  BUILDINGS.forEach((b, bi) => {
    const r = rng(7001 + bi * 131), pick = a => a[Math.floor(r() * a.length)], units = unitsOf(b);
    const make = (day, cat, unit, title, prio, who) => {
      const c = CATS.find(x => x.id === cat);
      if (!who) who = r() < c.vendor[1] ? c.vendor[0] : pick(b.crew);
      const vendor = !PEOPLE[who];
      const a = c.assign * lognorm(r, .6), w = c.wait * (vendor ? 1.5 : .75) * b.stage * lognorm(r, .7), k = c.work * lognorm(r, .5);
      const created = START + day * DAY + Math.floor(r() * 12) * 3600e3;
      const done = created + (a + w + k) * 3600e3;
      const cost = vendor ? VENDORS_SEED.find(v => v.id === who).base * lognorm(r, .5) : c.crewCost * lognorm(r, .6);
      const job = { id: 'WO-' + (n++), b: b.id, unit, cat, title, prio, who, created, stages: [a, w, k], closed: done <= TODAY ? done : null, cost: Math.round(cost / 5) * 5 };
      if (vendor) job.invoice = `${VENDORS_SEED.find(v => v.id === who).name.split(' ')[0].replace(/[^A-Za-z]/g, '')}-${2000 + n}.pdf`;
      jobs.push(job); return job;
    };
    const perYear = Math.round(b.units * 0.86 * 12);
    for (let i = 0; i < perYear; i++) {
      const day = Math.floor(r() * 365), m = new Date(START + day * DAY).getMonth(), heating = m >= 9 || m <= 3;
      const weights = { heat: heating ? .22 : .05, plumb: .26, appl: .12, elec: .09, common: .1, pest: .1, doors: .1 };
      let x = r() * Object.values(weights).reduce((s, v) => s + v, 0), cat = 'doors';
      for (const [k, v] of Object.entries(weights)) { if ((x -= v) <= 0) { cat = k; break; } }
      const [title, prio] = pick(TITLES[cat]);
      make(day, cat, cat === 'common' ? pick(SPOT_FOR[title] || COMMON_SPOTS) : pick(units), title, (prio === 'heat' && !heating) ? 'urgent' : prio);
    }
    (PROBLEMS[b.id] || []).forEach(([unit, cat, count, title, who]) => {
      for (let i = 0; i < count; i++) make(364 - 85 + Math.floor(i * 80 / count) + Math.floor(r() * 6), cat, unit, title, cat === 'heat' ? 'heat' : 'urgent', who);
    });
    // Scale costs so a building's 12-month spend matches its per-unit average.
    const mine = jobs.filter(j => j.b === b.id), total = mine.reduce((s, j) => s + j.cost, 0), target = b.perUnit * b.units * 12;
    mine.forEach(j => { j.cost = Math.max(5, Math.round(j.cost * target / total / 5) * 5); });
  });
  return jobs.sort((a, b) => b.created - a.created);
})();

/* A few jobs stuck open, the kind that turn into violations and complaints. */
const STUCK = [
  ['lucas', '7B', 'doors', 'Window sash won’t close fully', 'routine', 'mp', 41], ['lucas', '8D', 'plumb', 'No cold water at bathroom sink', 'emergency', 'kp', 1.95],
  ['lucas', '10C', 'plumb', 'Water-damaged ceiling, bathroom', 'urgent', 'lr', 26], ['lucas', '6B', 'pest', 'Mice in kitchen', 'urgent', 'bp', 13],
  ['lucas', '15J', 'elec', 'Broken intercom handset', 'urgent', 're', 11], ['lucas', '11A', 'doors', 'Defective plaster, bedroom ceiling', 'urgent', 'mp', 6],
  ['gc', 'Entire building', 'heat', 'No heat, whole building', 'heat', 'cb', 0.1], ['gc', '2J', 'pest', 'Mice in the kitchen', 'urgent', 'bp', 20], ['gc', 'Lobby', 'elec', 'Intercom dead', 'urgent', 're', 11],
  ['bed', '3A', 'plumb', 'Mold, bathroom ceiling', 'emergency', 'kp', 13], ['w148', '6B', 'pest', 'Mice in kitchen', 'urgent', 'bp', 13],
  ['pine', '2C', 'doors', 'Window won’t close fully', 'routine', 'sb', 9], ['ham', '4A', 'pest', 'Roaches, again', 'urgent', 'bp', 5], ['e4', '3B', 'plumb', 'Leak under bathroom sink', 'urgent', 'ok', 3],
];
STUCK.forEach(([b, unit, cat, title, prio, who, ageD], i) => {
  JOBS.unshift({ id: 'WO-' + (9100 + i), b, unit, cat, title, prio, who, created: TODAY - ageD * DAY, stages: [2, ageD * 24 - 2, 0], closed: null, cost: 0, stuck: true });
});
const WO_OF = (b, unit, title) => JOBS.find(j => j.b === b && j.unit === unit && j.title === title && !j.closed)?.id || null;

/* ---------- HPD violations (NYC Open Data, by BBL) ---------- */
const VIOLATIONS = [
  { b: 'lucas', cls: 'C', title: 'No cold water at bathroom sink', where: '8D', dueH: 18, issued: 'Nov 14', wo: WO_OF('lucas', '8D', 'No cold water at bathroom sink') },
  { b: 'lucas', cls: 'B', title: 'Self-closing door does not latch', where: 'Stair B', dueH: 12 * 24, issued: 'Oct 28', wo: null },
  { b: 'lucas', cls: 'B', title: 'Mice in kitchen', where: '6B', dueH: 17 * 24, issued: 'Nov 3', wo: WO_OF('lucas', '6B', 'Mice in kitchen') },
  { b: 'lucas', cls: 'B', title: 'Broken intercom handset', where: '15J', dueH: 19 * 24, issued: 'Nov 5', wo: WO_OF('lucas', '15J', 'Broken intercom handset') },
  { b: 'lucas', cls: 'B', title: 'Defective plaster, bedroom ceiling', where: '11A', dueH: 24 * 24, issued: 'Nov 10', wo: WO_OF('lucas', '11A', 'Defective plaster, bedroom ceiling') },
  { b: 'lucas', cls: 'B', title: 'Water-damaged ceiling, bathroom', where: '10C', dueH: 26 * 24, issued: 'Nov 12', wo: WO_OF('lucas', '10C', 'Water-damaged ceiling, bathroom') },
  { b: 'lucas', cls: 'A', title: 'Peeling paint, bathroom', where: '3C', dueH: 16 * 24, issued: 'Sep 3', wo: null },
  { b: 'lucas', cls: 'A', title: 'Door chain missing', where: '10D', dueH: 78 * 24, issued: 'Nov 4', wo: null },
  { b: 'gc', cls: 'C', title: 'Inadequate heat', where: 'Entire building', dueH: 0, issued: 'Today 7:30 am', heat: true, wo: WO_OF('gc', 'Entire building', 'No heat, whole building') },
  { b: 'gc', cls: 'C', title: 'Window guard missing', where: '5E', dueH: 5 * 24 + 4, issued: 'Oct 31', rule: '21-day cure', wo: null },
  { b: 'gc', cls: 'B', title: 'Broken intercom', where: 'Lobby', dueH: 19 * 24, issued: 'Nov 5', wo: WO_OF('gc', 'Lobby', 'Intercom dead') },
  { b: 'gc', cls: 'B', title: 'Mice in kitchen', where: '2J', dueH: 9 * 24, issued: 'Oct 29', wo: WO_OF('gc', '2J', 'Mice in the kitchen') },
  { b: 'bed', cls: 'C', title: 'Mold, bathroom ceiling', where: '3A', dueH: 8 * 24, issued: 'Nov 3', rule: '21-day cure', wo: WO_OF('bed', '3A', 'Mold, bathroom ceiling') },
  { b: 'bed', cls: 'B', title: 'Window sash defective', where: '2C', dueH: 15 * 24, issued: 'Nov 1', wo: null },
  { b: 'w148', cls: 'B', title: 'Mice in kitchen', where: '6B', dueH: 17 * 24, issued: 'Nov 3', wo: WO_OF('w148', '6B', 'Mice in kitchen') },
  { b: 'w148', cls: 'A', title: 'Door chain missing', where: '10D', dueH: 78 * 24, issued: 'Nov 4', wo: null },
  { b: 'ham', cls: 'B', title: 'Roaches', where: '4A', dueH: 21 * 24, issued: 'Nov 8', wo: WO_OF('ham', '4A', 'Roaches, again') },
  { b: 'pine', cls: 'A', title: 'Window does not close', where: '2C', dueH: 60 * 24, issued: 'Oct 20', wo: WO_OF('pine', '2C', 'Window won’t close fully') },
  { b: 'e4', cls: 'A', title: 'Peeling paint, hallway', where: '3rd floor hall', dueH: 41 * 24, issued: 'Oct 7', wo: null },
];
const FILINGS = [['Annual bedbug report', 'Dec 31'], ['Boiler inspection report (DOB)', 'Dec 31'], ['Window guard and lead paint notices to tenants', 'Jan 15'], ['Local Law 97 emissions report (LUCAS)', 'May 1']];

/* ---------- 311 complaints, last 30 days ---------- */
const C311 = [
  { b: 'lucas', type: 'HEAT/HOT WATER', where: 'Entire building', when: 'Sun, Nov 9 · 2:14 am', ageD: 7, wo: null, note: 'Filed overnight; no Lucas request that night' },
  { b: 'lucas', type: 'WATER LEAK', where: '12D', when: 'Wed, Nov 12 · 7:40 pm', ageD: 4, wo: null, note: 'Tenant has never used the lobby QR code' },
  { b: 'lucas', type: 'DOOR/WINDOW', where: '16H', when: 'Fri, Nov 13 · 11:05 am', ageD: 3, wo: null, note: 'Request filed the next day' },
  { b: 'lucas', type: 'PLUMBING', where: '8D', when: 'Sat, Nov 14 · 9:02 am', ageD: 2, wo: WO_OF('lucas', '8D', 'No cold water at bathroom sink') },
  { b: 'lucas', type: 'UNSANITARY CONDITION', where: '6B', when: 'Mon, Nov 2 · 6:30 pm', ageD: 14, wo: WO_OF('lucas', '6B', 'Mice in kitchen') },
  { b: 'lucas', type: 'PAINT/PLASTER', where: '11A', when: 'Tue, Nov 10 · 8:15 am', ageD: 6, wo: WO_OF('lucas', '11A', 'Defective plaster, bedroom ceiling') },
  { b: 'gc', type: 'HEAT/HOT WATER', where: 'Entire building', when: 'Mon, Nov 16 · 6:50 am', ageD: 0.1, wo: WO_OF('gc', 'Entire building', 'No heat, whole building') },
  { b: 'gc', type: 'HEAT/HOT WATER', where: '4F', when: 'Thu, Nov 12 · 10:20 pm', ageD: 4, wo: null, note: 'Second heat complaint this week' },
  { b: 'gc', type: 'UNSANITARY CONDITION', where: '2J', when: 'Sun, Oct 25 · 1:10 pm', ageD: 22, wo: WO_OF('gc', '2J', 'Mice in the kitchen') },
  { b: 'w148', type: 'WATER LEAK', where: '2D', when: 'Wed, Nov 12 · 7:40 pm', ageD: 4, wo: null, note: 'Tenant has never filed in Lucas' },
  { b: 'bed', type: 'PAINT/PLASTER', where: '3A', when: 'Mon, Nov 2 · 9:40 am', ageD: 14, wo: WO_OF('bed', '3A', 'Mold, bathroom ceiling') },
  { b: 'ham', type: 'UNSANITARY CONDITION', where: '4A', when: 'Fri, Nov 6 · 4:00 pm', ageD: 10, wo: WO_OF('ham', '4A', 'Roaches, again') },
];

/* ---------- Large spends waiting for sign-off ---------- */
const APPROVALS = [
  { id: 'a1', b: 'lucas', vendor: 'kp', title: 'Replace C line riser, floors 6–12', amount: 14500, by: 'Dana Whitfield', when: 'Sun, Nov 15', file: 'Kessler-quote-riser.pdf', status: 'pending',
    why: 'Five leaks on this line in 90 days. Each leak risks the ceiling below and a Class B violation.' },
  { id: 'a2', b: 'lucas', vendor: 'cb', title: 'Boiler burner tune-up and new nozzle', amount: 1350, by: 'Dana Whitfield', when: 'Sat, Nov 14', file: 'Citywide-est-0932.pdf', status: 'pending',
    why: 'Third boiler call this season. A cold snap is forecast; heat violations have no cure period.' },
  { id: 'a3', b: 'gc', vendor: 'cb', title: 'Rebuild boiler stack', amount: 3800, by: 'Grace Ortiz', when: 'Mon, Nov 16', file: 'Citywide-est-0950.pdf', status: 'pending',
    why: 'Five heat calls in 90 days and a heat violation this morning.' },
  { id: 'a4', b: 'bed', vendor: 'kp', title: 'Open wall and replace shower body, 3A', amount: 6200, by: 'Tomas Reyes', when: 'Fri, Nov 13', file: 'Kessler-quote-3A.pdf', status: 'pending',
    why: 'Third leak into the same ceiling, now a Class C mold violation with 8 days to cure.' },
  { id: 'a5', b: 'e4', vendor: 'hg', title: 'Replace lobby entry door and closer', amount: 2900, by: 'Omar Khan', when: 'Thu, Nov 12', file: 'Hudson-quote-118.pdf', status: 'pending',
    why: 'Door doesn’t latch; the building is open to the street overnight.' },
  { id: 'a6', b: 'lucas', vendor: 'me', title: 'Elevator 2 modernization, design and permit', amount: 68000, by: 'Dana Whitfield', when: 'Tue, Nov 10', file: 'Midtown-modernization.pdf', status: 'pending',
    why: 'Four door failures in 90 days, $3,100 in repairs. The controller is original to the car.' },
];
