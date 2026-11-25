# Lucas portal v3

v3 is v2 with the changes from *Lucas portal v2 research feedback* (`research/v2-research-feedback-report.md`) applied. It does not replace v2: the parts of v2 that worked stay, and the feedback is built on top of them.

Open `index.html`. The header switch moves between the **Owner portal** and the **PM portal**. `owner.html` and `pm.html` open one portal each and share the same saved demo data, so an owner's approval or question shows up in the PM portal. Use **Reset demo data** (sidebar footer) to start over. All buildings, people, vendors, work orders, violations and dollar figures are sample data.

## Kept from v2

- **One tab per feature.** Now grouped under Operations, Money, Compliance, Communication and Settings.
- **One shared job record behind every tab.** v3 extends it to Spend by building, which v2 had hard-coded.
- **Unit search** with full unit history.
- **Vendors**: add a vendor, see 12-month spend, invoices, committed spend and insurance (COI) status.
- **311 / HPD priority queue** tied to work orders, with Sync now and Create work order.
- **Approval routing**: resident manager, then property manager, then an owner who opted in.
- **Building filter** and the Owner / PM switch.
- **Correct NYC figures**: the Class C penalty range, "heat: correct immediately", and the Emergency Repair Program lien.

## Changed in v3, from the feedback report

### Must-fix

- **Real HPD clocks.** Each violation has served, correct-by and certify-by dates, and deadlines count from service (*Clock starts Nov 17*).
  - The class groups are 24 hours, 21 days (lead, window guards, mold, pests), 14 days (self-closing doors), B 30 days, A 90 days, and heat (immediate).
  - Heat is Critical whether it comes in as a violation or a 311 complaint.
  - Items within a tier sort by their actual due time.
- **Create work order** sets category and priority from the HPD class. Mold and Paint & plaster are now categories.
- **Certification of correction.**
  - *Mark certified* sets the expected close date, about 70 days after HPD receives the certification.
  - Lead and mold are flagged as needing an HPD reinspection to close.
- **Honest copy.**
  - Spend by building is computed from closed jobs.
  - Invoices appear only on vendor jobs; in-house jobs say so.
  - DOB is labeled as not connected.
  - The fake receipt is gone.
  - Rent roll shows who entered it and when, and the owner or PM can enter it.
- **Filings per building.**
  - Local Law 97 appears only above 25,000 sq ft.
  - The boiler report is due 14 days after inspection.
  - Window guard and lead notice dates are Jan 1–16, Feb 15 and Mar 1.
  - Also listed: gas detectors and Local Law 55.
- **Penalties** are framed as court-imposed ranges. The heat range and the $250 settlement show when a heat violation is open.
- **Research notes** are visible to the PM only. The "Who signs" rule is always on screen.

### Should-fix

- **Repair speed & backlog**, the brief's top-scored analytic, is restored:
  - median days, a monthly trend against the 6.8-day benchmark, an aging bar and emergencies fixed within 24h
  - for the PM, backlog by priority and age with an assignee filter
- **Needs attention start page.** It replaces the blank landing by default; PM and owners can switch back to blank under Owners & limits.
- **Separate owner and PM views.**
  - Owners never see staff names ("In-house crew") or the dispatch backlog.
  - The PM chooses which sections each owner sees.
- **Approvals as a workflow:**
  - competing quotes side by side, with the PM's recommendation
  - a note required to decline, and "Ask for another quote"
  - 24h and 72h reminder flags
  - the emergency path (done first, owner acknowledges)
  - a read-only list of resident-manager approvals, with a split-quote flag
  - Approve is blocked when the chosen vendor's COI has expired
- **Activity** and **Questions** are back. Owners can **Ask** on jobs, line items, violations and complaints.
- **Hot spots** use the brief's definition (3+ of the same category in 90 days), with **system** rows (risers, boilers, elevators) linked to their quotes. Routine operations are left out.
- **311 matching by timing.**
  - *Lucas request came first* (the tenant escalated).
  - *Went to the city first.*
  - *No Lucas request at all.*
  - Duplicates are counted once.
- **Vendors**: reopen rate (target under 10%). **Money**: cost per job vs. budget, with the $235–$250 band.
- **12% of rent** is a neutral reference line, not an alert. 6.8 days is labeled a network benchmark.
- **Accessibility**:
  - charts carry text summaries
  - tooltips open on keyboard focus
  - every tab has an h1
  - search is debounced and announces its result count
