/* Sample data for the tenant retention prototype. LUCAS, 301 W 45th St, 176 units.
   Tenants, rents, dates and work orders are invented. The link between
   maintenance and renewal comes from the research brief (Buildium: renters
   satisfied with maintenance are 57% more likely to plan to renew). */

const TODAY = new Date('2026-11-16');
const BUILDING = { name: 'LUCAS', address: '301 W 45th St', units: 176, owner: 'Hartwell Residential', pm: 'Priya Nair', rm: 'Dana Whitfield' };

/* Turnover cost per unit = vacant days × daily rent + make-ready + leasing fee.
   Editable in the prototype; these are placeholders, not research figures. */
const ASSUMPTIONS_DEFAULT = { vacantDays: 30, makeReady: 3500, leasingMonths: 1 };

/* Signals come only from work-order history. Nothing new is asked of tenants.
   repeat: same category 3+ times in the tenancy. open: unresolved today. */
const UNITS = [
  { unit: '11G', tenant: 'Priyanka S.', rent: 3010, leaseEnd: '2026-12-31', since: '2022-01',
    repeat: [{ cat: 'Heat', n: 3 }], open: [{ title: 'No heat since last night', wo: 'WO-4132', days: 1.1, overBy: '14h', hpd: null }], reopened: 1, c311: 0,
    events: [['2026-01-12', 'Heat', 'No heat in bedroom', 2], ['2026-02-03', 'Heat', 'Radiator cold', 3], ['2026-10-29', 'Heat', 'Radiator banging', 1], ['2026-11-15', 'Heat', 'No heat since last night', null]] },
  { unit: '10C', tenant: 'Andre P.', rent: 3050, leaseEnd: '2026-12-31', since: '2023-01',
    repeat: [{ cat: 'Plumbing', n: 3 }], open: [{ title: 'Water-damaged ceiling, bathroom', wo: 'WO-4072', days: 26, overBy: '19d', hpd: 'B' }], reopened: 1, c311: 0,
    events: [['2026-03-08', 'Plumbing', 'Leak from ceiling', 4], ['2026-07-21', 'Plumbing', 'Leak from ceiling again', 6], ['2026-10-21', 'Plumbing', 'Water-damaged ceiling', null]] },
  { unit: '6B', tenant: 'Lena K.', rent: 2780, leaseEnd: '2027-01-15', since: '2021-02',
    repeat: [{ cat: 'Pests', n: 4 }], open: [{ title: 'Mice in kitchen', wo: 'WO-4096', days: 13, overBy: '6d', hpd: 'B' }], reopened: 2, c311: 1,
    events: [['2026-04-02', 'Pests', 'Mice', 5], ['2026-06-18', 'Pests', 'Mice again', 7], ['2026-09-09', 'Pests', 'Mice', 4], ['2026-11-03', 'Pests', 'Mice in kitchen', null]] },
  { unit: '15J', tenant: 'Nora F.', rent: 3600, leaseEnd: '2027-01-31', since: '2024-02',
    repeat: [], open: [{ title: 'Broken intercom handset', wo: 'WO-4103', days: 11, overBy: '4d', hpd: 'B' }], reopened: 0, c311: 0,
    events: [['2026-05-14', 'Doors & locks', 'Lock sticking', 1], ['2026-11-05', 'Electrical', 'Intercom handset broken', null]] },
  { unit: '16H', tenant: 'Jordan B.', rent: 2890, leaseEnd: '2027-01-31', since: '2025-02',
    repeat: [], open: [], reopened: 0, c311: 1,
    events: [['2026-08-02', 'Doors & locks', 'Window won’t close', 2], ['2026-11-14', 'Doors & locks', 'Window won’t close (after 311 complaint)', 1]] },
  { unit: '12D', tenant: 'Sam T.', rent: 2950, leaseEnd: '2027-02-28', since: '2024-03',
    repeat: [], open: [{ title: 'Leak under kitchen sink', wo: 'WO-4148', days: 3, overBy: null, hpd: null }], reopened: 0, c311: 1,
    events: [['2026-11-12', 'Plumbing', 'Leak (filed with 311 first)', null]] },
  { unit: '7B', tenant: 'Rosa M.', rent: 2640, leaseEnd: '2027-03-31', since: '2020-04',
    repeat: [], open: [{ title: 'Window sash won’t close fully', wo: 'WO-4157', days: 41, overBy: '27d', hpd: null }], reopened: 1, c311: 0,
    events: [['2026-02-10', 'Doors & locks', 'Window sash', 3], ['2026-10-06', 'Doors & locks', 'Window sash won’t close fully', null]] },
  { unit: '8D', tenant: 'Kwame O.', rent: 3300, leaseEnd: '2027-04-30', since: '2023-05',
    repeat: [{ cat: 'Plumbing', n: 3 }], open: [{ title: 'No cold water at bathroom sink', wo: 'WO-4138', days: 2, overBy: '23h', hpd: 'C' }], reopened: 0, c311: 0,
    events: [['2026-01-20', 'Plumbing', 'Low water pressure', 2], ['2026-06-04', 'Plumbing', 'Sink leak', 1], ['2026-11-14', 'Plumbing', 'No cold water', null]] },
  { unit: '14A', tenant: 'Hui L.', rent: 3420, leaseEnd: '2026-12-15', since: '2024-12',
    repeat: [{ cat: 'Appliances', n: 3 }], open: [], reopened: 1, c311: 0,
    events: [['2026-05-02', 'Appliances', 'Fridge not cooling', 6], ['2026-08-15', 'Appliances', 'Fridge not cooling', 4], ['2026-10-30', 'Appliances', 'Fridge, compressor replaced', 3]] },
  { unit: '3C', tenant: 'Elijah W.', rent: 2520, leaseEnd: '2027-05-31', since: '2019-06',
    repeat: [], open: [{ title: 'Peeling paint, bathroom', wo: 'WO-4012', days: 74, overBy: '60d', hpd: 'A' }], reopened: 0, c311: 0,
    events: [['2026-09-03', 'Common areas', 'Peeling paint, bathroom', null]] },
];

/* The last 12 months of lease expirations at LUCAS. */
const HISTORY = {
  leasesUp: 61,
  groups: [
    { key: 'clean', label: 'No issues', up: 40, renewed: 38 },
    { key: 'fixed', label: 'Issue fixed before lease end', up: 14, renewed: 13 },
    { key: 'open', label: 'Issue still open at lease end', up: 7, renewed: 3 },
  ],
};

/* The 13 at-risk tenants who renewed after their issue was fixed. */
const RETAINED = [
  ['9C', 3150, 'Leak ×3 · riser section replaced', '2026-10-31'], ['5F', 2880, 'No heat ×3 · boiler controls fixed', '2026-09-30'],
  ['13F', 3240, 'Radiator ×3 · valve replaced', '2026-08-31'], ['4C', 2760, 'Leak · ceiling repaired, HPD certified', '2026-11-11'],
  ['2B', 2410, 'Lead paint · abated, HPD certified', '2026-07-31'], ['11A', 3080, 'Plaster ceiling · rebuilt', '2026-06-30'],
  ['6D', 2690, 'No heat ×3 · radiator replaced', '2026-04-30'], ['14G', 3310, 'Lock ×3 · cylinder replaced', '2026-03-31'],
  ['8A', 2850, 'Mice ×3 · entry points sealed', '2026-02-28'], ['12J', 3190, 'Stove ×3 · range replaced', '2026-01-31'],
  ['16B', 2970, 'Dishwasher ×3 · replaced', '2025-12-31'], ['10A', 3060, 'Fridge ×3 · compressor replaced', '2026-09-30'],
  ['17C', 3480, 'Elevator outages · door operator rebuilt', '2026-10-31'],
];
const MOVED_OUT = [
  ['4H', 2700, 'Roaches ×4, still open at lease end', 'maintenance'], ['13C', 3020, 'Leak still open at lease end', 'maintenance'],
  ['9A', 2980, 'Moved for a job', 'other'], ['15C', 3350, 'Bought a home', 'other'], ['5A', 2580, 'Bathroom leak open 30+ days at lease end', 'maintenance'],
  ['18D', 3700, 'Left the city', 'other'], ['12B', 2900, 'Unresolved heat complaints', 'maintenance'],
];

/* ---------- Concept D: savings deep dive ---------- */
/* What each fix cost and how long it took, for the 13 kept tenants. */
const FIX = {
  '9C': [1840, 21], '5F': [1350, 6], '13F': [280, 3], '4C': [640, 12], '2B': [1900, 34], '11A': [760, 18], '6D': [520, 5],
  '14G': [210, 4], '8A': [380, 26], '12J': [890, 9], '16B': [740, 7], '10A': [420, 7], '17C': [2400, 16],
};
/* For tenants who left over maintenance: how long the issue sat open and what the fix would have cost. */
const LOST_FIX = { '4H': [47, 420, 'Seal entry points and treat B line'], '13C': [38, 640, 'Open ceiling, replace riser coupling'], '5A': [33, 690, 'Re-grout and replace shower valve'], '12B': [21, 520, 'Replace radiator and bleed riser'] };

/* The 21 tenancies that had a repeat or unresolved issue, cut two ways. Sample data. */
const RENEWAL_CUTS = {
  outcome: [
    { label: 'No issues', up: 40, renewed: 38, tone: 'good', units: [] },
    { label: 'Issue fixed before lease end', up: 14, renewed: 13, tone: 'mid', units: ['9C', '5F', '13F', '4C', '2B', '11A', '6D', '14G', '8A', '12J', '16B', '10A', '17C'] },
    { label: 'Issue still open at lease end', up: 7, renewed: 3, tone: 'bad', units: ['4H', '13C', '5A', '12B'] },
  ],
  speed: [
    { label: 'Fixed within a week', up: 6, renewed: 6, tone: 'good', units: ['5F', '13F', '6D', '14G', '16B', '10A'] },
    { label: 'Fixed in 8–30 days', up: 7, renewed: 6, tone: 'mid', units: ['9C', '4C', '11A', '8A', '12J', '17C'] },
    { label: 'Over 30 days, or still open', up: 8, renewed: 4, tone: 'bad', units: ['2B', '4H', '13C', '5A', '12B'] },
  ],
  type: [
    { label: 'Appliances', up: 3, renewed: 3, tone: 'good', units: ['12J', '16B', '10A'] },
    { label: 'Other (locks, lead, elevator)', up: 3, renewed: 3, tone: 'good', units: ['14G', '2B', '17C'] },
    { label: 'Heat', up: 5, renewed: 4, tone: 'mid', units: ['5F', '13F', '6D', '12B'] },
    { label: 'Plumbing', up: 6, renewed: 4, tone: 'mid', units: ['9C', '4C', '11A', '13C', '5A'] },
    { label: 'Pests', up: 4, renewed: 2, tone: 'bad', units: ['8A', '4H'] },
  ],
};
