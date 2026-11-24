/* Sample data. S.W. Management's portfolio with LUCAS (301 W 45th St, 176 units,
   run by Couwed) plus three sample buildings. People, work orders, violations
   and dollar figures are invented. Benchmarks (6.8 days, $235–$250 per job, 12%
   of rent, HPD penalty ranges and cure windows) come from the research brief. */

const MANAGER = { name: 'Priya Nair', org: 'S.W. Management', role: 'Property manager' };

const OWNERS = {
  hartwell: { name: 'Hartwell Residential', contact: 'Elena Hartwell', gate: true, threshold: 5000, report: 'monthly' },
  okafor: { name: 'Ruth Okafor', contact: 'Ruth Okafor', gate: false, threshold: 2500, report: 'monthly' },
  concourse: { name: 'Concourse Holdings LLC', contact: 'David Stein', gate: false, threshold: 10000, report: 'off' },
};
const OWNER_SEAT = 'hartwell'; // the owner this prototype signs in as

const BUILDINGS = [
  { id: 'lucas', name: 'LUCAS', address: '301 W 45th St', units: 176, owner: 'hartwell', rm: 'Dana Whitfield', budget: 16000, mtd: 9120, rent: 2910 },
  { id: 'bed', name: '2104 Bedford', address: '2104 Bedford Ave', units: 36, owner: 'hartwell', rm: 'Tomas Reyes', budget: 3600, mtd: 2950, rent: 1980 },
  { id: 'w148', name: '612 W 148th', address: '612 W 148th St', units: 48, owner: 'okafor', rm: 'Marcus Lee', budget: 4000, mtd: 2410, rent: 1650 },
  { id: 'gc', name: '1830 Grand Concourse', address: '1830 Grand Concourse', units: 62, owner: 'concourse', rm: 'Grace Ortiz', budget: 5200, mtd: 4920, rent: 1420 },
];

const PEOPLE = {
  mp: { name: 'Mike Petrov', role: 'Senior handyman', type: 'staff', initials: 'MP', b: 'lucas' },
  lr: { name: 'Luis Romero', role: 'Handyman', type: 'staff', initials: 'LR', b: 'lucas' },
  ab: { name: 'Ana Baptiste', role: 'Concierge', type: 'staff', initials: 'AB', b: 'lucas' },
  ok: { name: 'Omar Khan', role: 'Super', type: 'staff', initials: 'OK', b: 'bed' },
  jk: { name: 'Jamal King', role: 'Super', type: 'staff', initials: 'JK', b: 'w148' },
  sb: { name: 'Sam Brooks', role: 'Super', type: 'staff', initials: 'SB', b: 'gc' },
  hn: { name: 'Hana Novak', role: 'Handyman', type: 'staff', initials: 'HN', b: 'gc' },
  kp: { name: 'Kessler Plumbing', role: 'Vendor · Plumbing', type: 'vendor', initials: 'KP' },
  bp: { name: 'Boro Pest Control', role: 'Vendor · Pests', type: 'vendor', initials: 'BP' },
  cb: { name: 'Citywide Boiler Co.', role: 'Vendor · Heat', type: 'vendor', initials: 'CB' },
  re: { name: "Ray's Electric", role: 'Vendor · Electrical', type: 'vendor', initials: 'RE' },
  me: { name: 'Midtown Elevator Co.', role: 'Vendor · Elevators', type: 'vendor', initials: 'ME' },
};
const CREWS = { lucas: ['mp', 'lr'], bed: ['ok'], w148: ['jk'], gc: ['sb', 'hn'] };
const VENDORS = ['kp', 'bp', 'cb', 're', 'me'];

/* Priority mapped to HPD class. Target is the house standard; the HPD class
   says which legal cure window the priority stands in for. */
const PRIORITIES = [
  { id: 'heat', name: 'Heat', hpd: 'Heat · correct immediately', targetH: 12 },
  { id: 'emergency', name: 'Emergency', hpd: 'Class C · 24 hours', targetH: 24 },
  { id: 'urgent', name: 'Urgent', hpd: 'Class B · 30 days', targetH: 7 * 24 },
  { id: 'routine', name: 'Routine', hpd: 'Class A · 90 days', targetH: 14 * 24 },
];

const CATEGORY_NAMES = ['Heat & hot water', 'Plumbing', 'Appliances', 'Electrical', 'Common areas', 'Pests', 'Doors & locks'];
const TITLES = {
  heat: [['No heat since last night', 'heat'], ['Radiator cold in back bedroom', 'heat'], ['Still no hot water on my line', 'heat'], ['Radiator hissing and banging', 'urgent']],
  plumb: [['Leak under bathroom sink', 'urgent'], ['Water dripping from the ceiling', 'emergency'], ['Toilet running nonstop', 'routine'], ['Kitchen sink draining slowly', 'routine']],
  pest: [['Mice in the kitchen', 'urgent'], ['Roaches, third time this summer', 'urgent'], ['Bedbugs reported in bedroom', 'emergency']],
  elec: [['Outlet sparks when plugged in', 'emergency'], ['Hallway light out', 'urgent'], ['Breaker keeps tripping', 'urgent']],
  appl: [['Fridge not cooling', 'urgent'], ['Stove burner won’t light', 'routine'], ['Dishwasher leaking onto floor', 'urgent']],
  common: [['Stair door propped open again', 'urgent'], ['Parcels stacked into the walkway', 'routine'], ['Inner vestibule door dragging', 'routine']],
  doors: [['Self-closing door not latching', 'urgent'], ['Apartment door lock sticking', 'routine'], ['Window won’t close fully', 'routine']],
};
const CAT_VENDOR = { heat: 'cb', plumb: 'kp', pest: 'bp', elec: 're' };
const COMMON_SPOTS = ['Lobby', 'Stair A', 'Stair B', 'Basement', 'Package room', 'Roof'];

function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* ---------- Open work orders, every building ---------- */
function makeWos(b, seed, ages, firstId) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)];
  const floors = Math.max(5, Math.round(b.units / 10)), letters = 'ABCDEFGHJK'.slice(0, Math.min(10, Math.ceil(b.units / floors)));
  return ages.map((ageD, i) => {
    const cat = pick(Object.keys(TITLES));
    let [title, prio] = pick(TITLES[cat]);
    if ((prio === 'heat' || prio === 'emergency') && ageD > 1.6) prio = 'urgent';
    const unit = cat === 'common' ? pick(COMMON_SPOTS) : (2 + Math.floor(r() * (floors - 1))) + letters[Math.floor(r() * letters.length)];
    const unassigned = r() < (ageD < 1 ? 0.4 : 0.04);
    const assignee = unassigned ? null : (CAT_VENDOR[cat] && r() < 0.35 ? CAT_VENDOR[cat] : pick(CREWS[b.id]));
    return { id: 'WO-' + (firstId + i), b: b.id, unit, title, category: cat, priority: prio, assignee, ageH: ageD * 24, scheduled: !unassigned && r() < 0.65, flagged: false };
  });
}
function genAges(n, seed, spread) {
  const r = rng(seed); return Array.from({ length: n }, () => +(Math.pow(r(), 2.4) * spread + 0.05).toFixed(2)).sort((a, b) => a - b);
}
const LUCAS_AGES = [0.05, 0.1, 0.2, 0.3, 0.35, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.3, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.5, 2.7, 2.8, 2.9,
  3.2, 3.6, 4.0, 4.5, 5.0, 5.5, 6.2, 6.8, 9, 11, 14, 19, 26, 41];

const OPEN_WOS = [
  ...makeWos(BUILDINGS[0], 301045, LUCAS_AGES, 4120).map((w, i, all) =>
    i === 18 ? { ...w, unit: '8D', title: 'No cold water at bathroom sink', category: 'plumb', priority: 'emergency', assignee: 'kp', ageH: 1.95 * 24, scheduled: true }
    : i === all.length - 1 ? { ...w, unit: '7B', title: 'Window sash won’t close fully', category: 'doors', priority: 'routine' } : w),
  ...makeWos(BUILDINGS[1], 2104, genAges(8, 21, 16), 7310),
  ...makeWos(BUILDINGS[2], 612, genAges(11, 61, 28), 5520),
  ...makeWos(BUILDINGS[3], 1830, genAges(16, 18, 34), 6640),
];
/* Flags raised by resident managers in the day-to-day portal. */
[['WO-4135', 'Citywide can’t come until Thursday. Can you push them or approve another vendor?'],
 ['WO-6654', 'Third visit for mice in 2J. Boro Pest isn’t fixing it; tenant is threatening 311.']].forEach(([id, n]) => {
  const w = OPEN_WOS.find(x => x.id === id); if (w) { w.flagged = true; w.flagNote = n; }
});

/* ---------- Per-building reporting (last 30 days) ---------- */
const STAGE_BASE = [['Heat & hot water', 1.2, 5.5, 3.0], ['Plumbing', 3, 30, 8], ['Pests', 5, 92, 2], ['Electrical', 4, 26, 5], ['Appliances', 8, 64, 18], ['Common areas', 2, 18, 4], ['Doors & locks', 6, 20, 3]];
const COST_BASE = [['Heat & hot water', 286, 260], ['Plumbing', 172, 190], ['Pests', 98, 110], ['Electrical', 112, 130], ['Appliances', 141, 120], ['Common areas', 69, 90], ['Doors & locks', 35, 50]];
const SPEND_SHARE = [0.318, 0.27, 0.13, 0.088, 0.081, 0.077, 0.036];
const AVG_SHARE = [0.246, 0.285, 0.127, 0.109, 0.115, 0.07, 0.048];

const REPORT = {
  lucas: {
    speed: { median: 2.4, prior3: 3.1, months: [3.9, 3.4, 3.1, 3.3, 2.8, 2.4], received: 152, completed: 147, emergencies: 31, in24: 29,
      miss: 'Both misses were Elevator 2 waiting on a door-operator part, 31 and 40 hours.' },
    spend: { total: 15280, perUnitAvg: 79,
      topJobs: [
        { wo: 'WO-4061', title: 'Elevator 2 door operator rebuilt', where: 'Elevator 2', who: 'me', amt: 2400, file: 'Midtown-EL-2207.pdf' },
        { wo: 'WO-4038', title: 'Boiler low-water cutoff replaced', where: 'Basement', who: 'cb', amt: 1050, file: 'INV-22817.pdf' },
        { wo: 'WO-4072', title: 'Riser leak behind wall, C line floors 9–10', where: 'Apt 9C, 10C', who: 'kp', amt: 640, file: 'Kessler-4471.pdf' },
        { wo: 'WO-4090', title: 'Refrigerator compressor replaced', where: 'Apt 14A', who: 'mp', amt: 420, file: 'Parts-receipt.jpg' },
        { wo: 'WO-4044', title: 'Exterminator, B and D lines', where: 'Apt 6B + 7 units', who: 'bp', amt: 380, file: 'BoroPest-1193.pdf' },
      ] },
    repeats: [
      { id: 'r1', what: 'Elevator 2', detail: 'Door won’t close · 4 calls in 90 days', count: 4, cost: 3100, quote: 68000, quoteFrom: 'Midtown Elevator Co.', fix: 'Modernize Elevator 2' },
      { id: 'r2', what: 'C line risers, floors 6–12', detail: 'Plumbing · leaks in 5 apartments', count: 5, cost: 1840, quote: 14500, quoteFrom: 'Kessler Plumbing', fix: 'Replace C line riser', approval: 'a1' },
      { id: 'r3', what: 'Boiler', detail: 'Heat · 3 service calls', count: 3, cost: 2310, quote: null, fix: 'Burner tune-up booked Nov 20' },
      { id: 'r4', what: 'Apt 6B', detail: 'Pests · mice, 4 visits', count: 4, cost: 760, quote: null, fix: 'Now an HPD Class B violation' },
    ],
    c311: { total: 18, matched: 15, unmatched: [
      { type: 'HEAT/HOT WATER', where: 'Entire building', when: 'Sun, Nov 9 · 2:14 am', note: 'Filed overnight; no Lucas request that night' },
      { type: 'WATER LEAK', where: 'Apt 12D', when: 'Wed, Nov 12 · 7:40 pm', note: 'Tenant has never used the lobby QR code' },
      { type: 'DOOR/WINDOW', where: 'Apt 16H', when: 'Fri, Nov 13 · 11:05 am', note: 'Request filed the next day' },
    ] },
    stageFactor: 1, costFactor: 1,
  },
  bed: {
    speed: { median: 2.9, prior3: 3.3, months: [3.8, 3.6, 3.2, 3.4, 3.1, 2.9], received: 31, completed: 30, emergencies: 6, in24: 6, miss: 'No misses this month.' },
    spend: { total: 2920, perUnitAvg: 84, topJobs: [
      { wo: 'WO-7288', title: 'Mold remediation, bathroom ceiling', where: 'Apt 3A', who: 'kp', amt: 980, file: 'Kessler-4502.pdf' },
      { wo: 'WO-7279', title: 'Boiler aquastat replaced', where: 'Basement', who: 'cb', amt: 610, file: 'INV-22790.pdf' },
      { wo: 'WO-7291', title: 'Window sash cords restrung', where: 'Apt 2C, 4C', who: 'ok', amt: 190, file: 'Parts-receipt.jpg' },
    ] },
    repeats: [
      { id: 'r5', what: 'Apt 3A bathroom', detail: 'Mold and leak · 3 visits', count: 3, cost: 1310, quote: 6200, quoteFrom: 'Kessler Plumbing', fix: 'Open wall, replace shower body', approval: 'a5' },
      { id: 'r6', what: 'C line windows', detail: 'Sash won’t close · 3 apartments', count: 3, cost: 420, quote: null, fix: 'Super is restringing' },
    ],
    c311: { total: 4, matched: 4, unmatched: [] },
    stageFactor: 0.9, costFactor: 1.08,
  },
  w148: {
    speed: { median: 3.6, prior3: 3.9, months: [4.4, 4.1, 3.8, 4.0, 3.7, 3.6], received: 38, completed: 35, emergencies: 8, in24: 7, miss: 'One miss: heat call on a holiday, 29 hours.' },
    spend: { total: 4420, perUnitAvg: 85, topJobs: [
      { wo: 'WO-5501', title: 'Roof drain cleared and re-flashed', where: 'Roof', who: 'jk', amt: 880, file: 'Parts-receipt.jpg' },
      { wo: 'WO-5488', title: 'Exterminator, lines B and D', where: 'Apt 6B + 5 units', who: 'bp', amt: 380, file: 'BoroPest-1201.pdf' },
    ] },
    repeats: [{ id: 'r7', what: 'Apt 6B', detail: 'Pests · mice, 4 visits', count: 4, cost: 760, quote: null, fix: 'Sealing entry points' }],
    c311: { total: 7, matched: 5, unmatched: [{ type: 'WATER LEAK', where: 'Apt 2D', when: 'Wed, Nov 12 · 7:40 pm', note: 'Tenant has never filed in Lucas' }, { type: 'HEAT/HOT WATER', where: 'Entire building', when: 'Sun, Nov 9 · 2:14 am', note: 'Filed overnight' }] },
    stageFactor: 1.2, costFactor: 1.05,
  },
  gc: {
    speed: { median: 5.2, prior3: 4.6, months: [4.2, 4.4, 4.9, 4.6, 4.8, 5.2], received: 49, completed: 41, emergencies: 11, in24: 8, miss: 'Three heat misses waiting on Citywide Boiler.' },
    spend: { total: 6450, perUnitAvg: 88, topJobs: [
      { wo: 'WO-6611', title: 'Boiler stack inspection and patch', where: 'Basement', who: 'cb', amt: 1450, file: 'INV-22811.pdf' },
      { wo: 'WO-6620', title: 'Intercom main board replaced', where: 'Lobby', who: 're', amt: 720, file: 'RaysElectric-332.pdf' },
    ] },
    repeats: [{ id: 'r8', what: 'Boiler', detail: 'Heat · 5 service calls', count: 5, cost: 3900, quote: 3800, quoteFrom: 'Citywide Boiler Co.', fix: 'Rebuild boiler stack' }],
    c311: { total: 14, matched: 8, unmatched: [{ type: 'HEAT/HOT WATER', where: 'Entire building', when: 'Mon, Nov 16 · 6:50 am', note: 'Filed before the heat request' }] },
    stageFactor: 1.5, costFactor: 1.12,
  },
};

/* ---------- Violations (NYC Open Data join) ---------- */
const VIOLATIONS = [
  { b: 'lucas', cls: 'C', title: 'No cold water at bathroom sink', where: 'Apt 8D', dueH: 18, issued: 'Nov 14', wo: 'WO-4138', woStatus: 'In progress · Kessler Plumbing' },
  { b: 'lucas', cls: 'B', title: 'Self-closing door does not latch', where: 'Stair B, 4th floor', dueH: 12 * 24, issued: 'Oct 28', wo: null },
  { b: 'lucas', cls: 'B', title: 'Mice in kitchen', where: 'Apt 6B', dueH: 17 * 24, issued: 'Nov 3', wo: 'WO-4096', woStatus: 'Booked Nov 18' },
  { b: 'lucas', cls: 'B', title: 'Broken intercom handset', where: 'Apt 15J', dueH: 19 * 24, issued: 'Nov 5', wo: 'WO-4103', woStatus: 'Waiting on part' },
  { b: 'lucas', cls: 'B', title: 'Defective plaster, bedroom ceiling', where: 'Apt 11A', dueH: 24 * 24, issued: 'Nov 10', wo: 'WO-4113', woStatus: 'Booked Nov 19' },
  { b: 'lucas', cls: 'B', title: 'Water-damaged ceiling, bathroom', where: 'Apt 10C', dueH: 26 * 24, issued: 'Nov 12', wo: 'WO-4072', woStatus: 'Booked Nov 20' },
  { b: 'lucas', cls: 'A', title: 'Peeling paint, bathroom', where: 'Apt 3C', dueH: 16 * 24, issued: 'Sep 3', wo: 'WO-4012', woStatus: 'Assigned' },
  { b: 'lucas', cls: 'A', title: 'Door chain missing', where: 'Apt 10D', dueH: 78 * 24, issued: 'Nov 4', wo: null },
  { b: 'lucas', cls: 'A', title: 'Public hall needs painting', where: '2nd floor hall', dueH: 83 * 24, issued: 'Nov 9', wo: null },
  { b: 'bed', cls: 'C', title: 'Mold, bathroom ceiling', where: 'Apt 3A', dueH: 8 * 24, issued: 'Nov 3', wo: 'WO-7288', woStatus: 'Booked Nov 18', rule: '21-day cure' },
  { b: 'bed', cls: 'B', title: 'Window sash defective', where: 'Apt 2C', dueH: 15 * 24, issued: 'Nov 1', wo: null },
  { b: 'bed', cls: 'A', title: 'Peeling paint, hallway', where: '3rd floor hall', dueH: 50 * 24, issued: 'Oct 7', wo: null },
  { b: 'w148', cls: 'B', title: 'Mice in kitchen', where: 'Apt 6B', dueH: 17 * 24, issued: 'Nov 3', wo: 'WO-5512', woStatus: 'Booked Nov 18' },
  { b: 'w148', cls: 'B', title: 'Self-closing door does not latch', where: 'Stair B', dueH: 12 * 24, issued: 'Oct 28', wo: null },
  { b: 'w148', cls: 'A', title: 'Door chain missing', where: 'Apt 10D', dueH: 78 * 24, issued: 'Nov 4', wo: null },
  { b: 'gc', cls: 'C', title: 'Inadequate heat', where: 'Entire building', dueH: 0, issued: 'Today 7:30 am', wo: 'WO-6652', woStatus: 'Citywide Boiler en route', heat: true },
  { b: 'gc', cls: 'C', title: 'Window guard missing', where: 'Apt 5E', dueH: 5 * 24 + 4, issued: 'Oct 31', wo: null, rule: '21-day cure' },
  { b: 'gc', cls: 'B', title: 'Broken intercom', where: 'Lobby', dueH: 19 * 24, issued: 'Nov 5', wo: 'WO-6620', woStatus: 'Waiting on part' },
  { b: 'gc', cls: 'A', title: 'Peeling paint, hallway', where: '3rd floor hall', dueH: 41 * 24, issued: 'Oct 7', wo: null },
];
const CERTS = [
  { id: 'c1', b: 'gc', title: 'Certify correction: lead paint, Apt 2B', dueH: 3 * 24 + 6, status: 'Repair closed Nov 6 · photos attached' },
  { id: 'c2', b: 'lucas', title: 'Certify correction: leak, Apt 4C', dueH: 9 * 24, status: 'Repair closed Nov 11 · photos attached' },
  { id: 'c3', b: 'bed', title: 'Certify correction: smoke detector, Apt 1B', dueH: 5 * 24, status: 'Repair closed Nov 9 · photos attached' },
];
const FILINGS = [
  { title: 'Annual bedbug report', due: 'Dec 31', scope: 'All buildings' },
  { title: 'Boiler inspection reports (DOB)', due: 'Dec 31', scope: 'All buildings' },
  { title: 'Window guard and lead paint notices to tenants', due: 'Jan 15', scope: 'All buildings' },
  { title: 'Local Law 97 emissions report', due: 'May 1', scope: 'LUCAS' },
];

/* Vendors by name; each building's in-house crew is one row. [who, jobs, median days, reopen, avg cost] */
const WHO_PERF = [['crew', 0, 1.0, 0.05, 64], ['kp', 21, 2.9, 0.14, 412], ['bp', 17, 4.4, 0.18, 165], ['cb', 15, 0.8, 0.07, 640], ['re', 9, 2.4, 0, 288], ['me', 5, 1.9, 0.4, 610]];
const STAGE_MEDIANS = [[2.9, 3.6], [19, 22], [4.5, 4.8]];

/* ---------- Approvals: amount decides who signs ---------- */
const RM_LIMIT_DEFAULT = 1000;
const APPROVALS = [
  { id: 'a1', b: 'lucas', title: 'Replace C line riser, floors 6–12', vendor: 'kp', amount: 14500, by: 'Dana Whitfield', when: 'Sun, Nov 15', file: 'Kessler-quote-riser.pdf',
    why: 'Five leaks on this line in 90 days, $1,840 in patches. Each leak risks the ceiling below and a Class B violation.', status: 'pending', pmNote: 'Recommend. Two quotes on file; Kessler is the lower.' },
  { id: 'a2', b: 'lucas', title: 'Boiler burner tune-up and new nozzle', vendor: 'cb', amount: 1350, by: 'Dana Whitfield', when: 'Sat, Nov 14', file: 'Citywide-est-0932.pdf',
    why: 'Third heat call this season. Cold snap forecast next week; heat violations have no cure period.', status: 'pending' },
  { id: 'a4', b: 'gc', title: 'Rebuild boiler stack', vendor: 'cb', amount: 3800, by: 'Grace Ortiz', when: 'Mon, Nov 16', file: 'Citywide-est-0950.pdf',
    why: 'Five heat calls in 90 days and an open heat violation this morning.', status: 'pending' },
  { id: 'a5', b: 'bed', title: 'Open wall and replace shower body, Apt 3A', vendor: 'kp', amount: 6200, by: 'Tomas Reyes', when: 'Fri, Nov 13', file: 'Kessler-quote-3A.pdf',
    why: 'Third leak into the same ceiling, now a Class C mold violation with 8 days to cure.', status: 'pending', pmNote: 'Recommend. The violation clock makes this urgent.' },
];
const APPROVAL_HISTORY = [
  { b: 'lucas', title: 'LED retrofit, hallway lighting floors 1–4', amount: 2200, decision: 'approved', by: 'Priya Nair', when: 'Oct 28' },
  { b: 'lucas', title: 'Lobby repaint', amount: 3900, decision: 'declined', by: 'Hartwell Residential', when: 'Oct 20', note: 'Wait until spring' },
];

/* ---------- Owner questions ---------- */
const THREADS = [
  { id: 't1', b: 'lucas', ref: 'WO-4061 · Elevator 2 door operator rebuilt · $2,400', when: 'Nov 11',
    msgs: [
      { from: 'owner', text: 'Is this the same door problem as September? Should we be thinking about modernization?', when: 'Nov 11, 4:02 pm' },
      { from: 'pm', text: 'Same door, fourth call in 90 days. Midtown quoted $68,000 to modernize. It’s on your capital list under repeat hot spots; I can get two more quotes.', when: 'Nov 12, 9:15 am' },
    ] },
  { id: 't2', b: 'bed', ref: 'Heat & hot water spend · last 30 days', when: 'Nov 15',
    msgs: [{ from: 'owner', text: 'Heat spend looks high for Bedford this month. Anything we should know?', when: 'Nov 15, 8:40 pm' }] },
];

/* ---------- Activity ---------- */
const ACTIVITY = [
  { b: 'lucas', day: 'Today', ico: 'in', tone: 'brand', who: 'Kessler Plumbing', what: 'Checked in at Apt 8D for <span class="mono">WO-4138</span>, no cold water at the bathroom sink.', when: '9:12 am' },
  { b: 'gc', day: 'Today', ico: 'alert', tone: 'danger', who: 'HPD', what: 'Issued a heat violation for the whole building. Citywide Boiler is en route on <span class="mono">WO-6652</span>.', when: '7:30 am' },
  { b: 'lucas', day: 'Today', ico: 'ok', tone: 'ok', who: 'Ana Baptiste · Concierge', what: 'Reviewed <span class="mono">WO-4137</span> with the tenant in 9C. Radiator is quiet.', when: '8:55 am' },
  { b: 'lucas', day: 'Sun, Nov 15', ico: 'ask', tone: 'warn', who: 'Dana Whitfield · Resident manager', what: 'Requested approval for the C line riser replacement, $14,500.', when: '4:05 pm' },
  { b: 'bed', day: 'Sun, Nov 15', ico: 'ok', tone: 'ok', who: 'Omar Khan · Super', what: 'Closed 3 work orders: 2 window sashes, 1 lock.', when: '2:10 pm' },
  { b: 'lucas', day: 'Sat, Nov 14', ico: 'alert', tone: 'danger', who: 'HPD', what: 'Issued a Class C violation for Apt 8D. Lucas matched it to <span class="mono">WO-4138</span>, reported by the tenant 2 hours earlier.', when: '1:20 pm' },
  { b: 'lucas', day: 'Sat, Nov 14', ico: 'file', tone: 'info', who: 'Citywide Boiler Co.', what: 'Attached invoice for the low-water cutoff, $1,050.', when: '11:02 am' },
  { b: 'bed', day: 'Fri, Nov 13', ico: 'ask', tone: 'warn', who: 'Tomas Reyes · Resident manager', what: 'Requested approval to open the wall in 3A, $6,200.', when: '5:30 pm' },
];
