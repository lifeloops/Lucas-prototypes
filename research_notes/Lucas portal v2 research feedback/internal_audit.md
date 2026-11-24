# Internal audit: Lucas portal v2 prototype vs. the research brief and the user's v2 spec

Scope: local files only. No web research.

Sources:
- Brief: `/root/.claude/uploads/216eb84f-1234-56e9-8afc-e8c9a2d0eac5/a5514588-lucas-portal-analytics.md` ("Lucas Owner & PM Portal Analytics — Research Analysis", Nov 13, 2026), cited as **[Brief §section L#]**.
- Spec: `/root/.claude/uploads/216eb84f-1234-56e9-8afc-e8c9a2d0eac5/fd045512-Analytics_Research.pdf` (3 pages: feature list plus screenshot mocks), cited as **[Spec p#]**.
- v2: `/home/user/dither-8bit-experiments-/lucas-portal-v2/` (`app.js` 559 lines, `data.js` 190, `index.html` 49, `README.md` 23, `styles.css` 601), cited as **[v2 file L#]**. One commit: `af0fbac Add Lucas portal v2: one tab per feature, blank landing`.
- v1: `/home/user/dither-8bit-experiments-/lucas-portal-prototype/` (`app.js` 755 lines, `README.md` 47), cited as **[v1 file L#]**.
- Computed figures: I re-ran v2's own formulas over `data.js` in Node, with a script at `/tmp/claude-0/-home-user-dither-8bit-experiments-/216eb84f-1234-56e9-8afc-e8c9a2d0eac5/scratchpad/audit.js`. These are cited as **[computed]**. The data generator is deterministic (seeded `rng`, [v2 data.js L74, L90]), so the figures reproduce.

---

## 1. Coverage: is each of the brief's recommended analytics (owner 1–5, PM 1–5) and the two V1 owner workflow features present in v2?

### Takeaway
v2 fully or mostly implements 6 of the 12 items: owner spend, violations, hot spots and 311, PM speed by stage, and large-repair approvals. Four are partial: PM compliance calendar, staff and vendor performance, cost per work order vs. budget, and spend-by-building pacing. Three are missing: **the brief's top-scored owner analytic, "Repair speed and open backlog" (12/12)**, the PM "Backlog and aging by priority" (11/12), and the owner activity feed. The two missing analytics are also absent from the user's spec, so v2 followed the spec over the brief.

### Cited Findings

**Owner portal (brief ranks 1–5)**

| Rank (score) | Brief definition | v2 status | Where / evidence |
| --- | --- | --- | --- |
| 1. Repair speed and open backlog (12/12) | Median days request→completion this month vs. last 3 months; open requests by age (<3, 3–7, 8–30, >30 days); emergencies closed within 24h; "one number with its trend… plus a short aging bar" [Brief §Owner 1 L258–270] | **Missing** | No tab in `tabsDef()` [v2 app.js L93–107]. No request→completion median, monthly trend, aging buckets or emergency-24h metric exists anywhere. The only traces are a per-unit "Median days to fix" with "building target: under 6.8" in `unitDetail()` [v2 app.js L164] and stage medians vs. prior 90 days in `tabTime()` [v2 app.js L323–324]. The data could power it: 46 open jobs aged [17, 7, 11, 1] across the brief's buckets, and 129 of 255 emergency/heat jobs closed within 24h in the last 90 days [computed]. |
| 2. Maintenance spend (10/12) | Spend per unit per month; by category vs. 12-month avg; share of rent (once owner enters rent roll); five biggest jobs with invoices; 12% as unverified reference line [Brief §Owner 2 L272–284] | **Present** (with caveats in §5) | `moneyData()`/`tabMoney()` [v2 app.js L333–357]; 12% line in `rentMeter()` [v2 app.js L420–424]. |
| 3. Violation and compliance exposure (10/12) | HPD A/B/C **and DOB/ECB** by BBL; days to cure; penalty range; ERP charges; next filings; "three counters… with the oldest open item" [Brief §Owner 3 L286–297] | **Present but different** | `tabViolations()` [v2 app.js L360–381]. Has counters, cure countdowns, a single Class C penalty range, ERP charges and filings. **No DOB/ECB data** in `VIOLATIONS` [v2 data.js L137–157], though the subtitle says "Open HPD and DOB violations" [v2 app.js L365]. **No "oldest open item"**: the spec mock shows "Oldest open violation 74 days · Class A, Apt 3C" [Spec p2], and v2's Exposure list has only three rows [v2 app.js L375–378]. No heat penalty range ($350–$1,250/day [Brief §Pass 3 L169]) even when the Class C is heat. |
| 4. Repeat-repair hot spots (10/12) | "Units or systems with three or more requests of the same **category** in 90 days; total spend" [Brief §Owner 4 L301] | **Present but different** | `hotspots()` [v2 app.js L384–392] groups by building + unit + category + **title**, not category alone. It cannot express systems that span units, such as a riser. See §5. |
| 5. 311 complaints vs. Lucas requests (9/12, V1.5) | HPD complaints in last 30 days, "matched X of Y", list of unmatched [Brief §Owner 5 L311–321] | **Present** | `tab311()` [v2 app.js L404–417], tagged V1.5. Matching is "has a linked WO", not "tenant also filed" (see §5). |
| Workflow: large-repair approvals | 84% want approval rights; "Approvals queue with thresholds" [Brief §Pass 4 L192; §Pass 5 L232] | **Present, moved into Vendors** | "Waiting for approval" card in `tabVendors()` [v2 app.js L232–233]; `approvalLevel()`/`canSign()` [v2 app.js L58–59]; owner thresholds in `OWNERS` [v2 data.js L13–18]. No UI to set or opt into thresholds (see §2). |
| Workflow: activity feed | "Running record of what was done", answering the 57% who leave over communication [Brief §Pass 5 L232] | **Missing** | Not in `tabsDef()` [v2 app.js L93–107]; no activity data in `data.js`. v1 had `ownerActivity()` [v1 app.js L531–538]. |

**PM portal (brief ranks 1–5)**

| Rank (score) | Brief definition | v2 status | Where / evidence |
| --- | --- | --- | --- |
| 1. Backlog and aging by priority (11/12) | Open WOs by priority (emergency/urgent/routine) and age; past-target red; filters by building and assignee [Brief §PM 1 L340–348] | **Missing** | No backlog view. Jobs carry `prio` [v2 data.js L99], but no tab lists open jobs by priority or age. The "311 / HPD priority" tab ranks only violations and complaints, not work orders [v2 app.js L80–92]. Open jobs show per unit only, in Unit search [v2 app.js L141, L150]. There is no assignee filter. |
| 2. Speed by stage (11/12) | Median created→assigned→started→completed, by category and assignee [Brief §PM 2 L350–358] | **Present** | `stageRows()`/`tabTime()` [v2 app.js L311–330], toggle "By category" / "Crew and vendors" [v2 app.js L326]. All in-house staff are one "In-house crew" row [v2 app.js L315], so the split is not per assignee. That carries over v1's deliberate choice [v1 app.js L417–418]. |
| 3. Compliance calendar (10/12) | Every open HPD **and DOB** violation with countdown and WO link; **certification-of-correction due dates**; recurring filings by building [Brief §PM 3 L360–368] | **Partial** | Countdown and WO link in `tabViolations()` [v2 app.js L371–374] and `tabPriority()` [v2 app.js L283–308]. Filings are a static list [v2 data.js L158]. **No certification-of-correction tracking**, which v1 had as `certRow` with "Mark certification filed" [v1 app.js L304, L391–392]. No DOB. Filings are not per building (see §5). |
| 4. Staff and vendor performance (9/12) | Per staff/vendor: jobs, median time, **reopen rate (same unit+category within 30 days)**, average cost [Brief §PM 4 L370–374] | **Partial** | Vendors table has jobs, 12-month spend, last 30 days, avg per job and committed spend [v2 app.js L240–245]; stage medians per vendor come from the Time tab toggle. **No reopen or repeat rate per vendor or crew**, which v1 had as a "Repeat visits" table with reopen rate [v1 app.js L429–434]. No median total time per vendor. |
| 5. Cost per work order vs. budget (9/12) | Avg cost per job **by category vs. manager-set budget**; MTD spend vs. monthly budget per building; $235–$250 benchmark [Brief §PM 5 L376–380] | **Partial** | MTD vs. budget per building with editable budgets is in `tabSpend()` [v2 app.js L177–196], but its MTD numbers are hard-coded (see §5). **No per-category cost-per-job vs. budget and no $235–$250 band**, which v1 had as "Cost per job vs. budget" [v1 app.js L436–437]. |

**Also-worth-having (7–8)** [Brief §PM L382–386]: request volume by category/building/season is absent. Cross-building comparison appears only for spend (Spend by building) and through the global building selector [v2 app.js L112]. Tenant rating is absent, as the brief expects for V2.

### Inferences
- The two biggest gaps against the brief, owner repair speed/backlog (12/12) and PM backlog/aging (11/12), are its two highest-scored analytics. The user's spec list [Spec p1] doesn't name them either: it asks for "Where the time goes", which is stage speed, not request→completion speed, backlog or aging. v2 is faithful to the spec and unfaithful to the brief here. That is a decision for the user, not a bug.
- Approvals now sit inside Vendors, which matches the spec ("This include the sales that are so high that need owner or property manager approval" [Spec p1]). But the owner has no dedicated approvals entry point, only the Vendors nav badge [v2 app.js L95, L99].

### Gaps
- I could not confirm whether the user intentionally dropped repair speed/backlog or just omitted it from the spec list. The spec's own "Where the time goes" mock carries the "Why (11/12)" label from the brief [Spec p1], so the user had the brief in hand.

---

## 2. What did v2 drop that v1 had?

### Takeaway
v2 removed v1's whole workflow layer: owner Questions/Ask, Activity, Capital decisions, Reports, PM Escalations, Owners & limits settings, and Certifications. It also removed the brief-aligned performance analytics v1 had: repair-speed trend with the 6.8-day line, aging bar, emergencies within 24h, reopen rate, cost per job vs. budget with the $235–$250 band, and the cross-building portfolio table. Several of these map directly to brief items.

### Cited Findings
v1 navigation: owner had Overview, Approvals, Questions, Activity, Reports. PM had Portfolio, Escalations, Approvals, Owner questions, Compliance, Performance, Owners & limits [v1 app.js L138–162]. v2 has only the nine spec tabs for both roles [v2 app.js L96–106].

| v1 feature | v1 location | Brief item it served | In v2? |
| --- | --- | --- | --- |
| Repair speed: median days, trend vs. prior 3 months, monthly line with 6.8-day reference | `ownerOverview()` rank-1 card [v1 app.js L465–471]; `speedLine` [v1 app.js L552] | Owner #1 (12/12) | **Dropped** |
| Open backlog aging bar (<3, 3–7, 8–30, >30 days) | `rep().aging` [v1 app.js L111–112]; segbar [v1 app.js L472] | Owner #1, PM #1 | **Dropped** |
| Emergencies closed within 24h | [v1 app.js L473–475] | Owner #1 | **Dropped** |
| Escalations (heat/Class C past target, cure with no WO, approvals, RM-flagged, owners waiting, certs due, >1 week overdue) | `escalations()` [v1 app.js L121–134]; `pmEscalations()` [v1 app.js L280–302] | PM #1 (past-target red), PM #3 | **Dropped**. The 311/HPD priority tab covers only the violation/311 part. |
| Owner Questions / "Ask" on any line | `askBtn` [v1 app.js L102]; `questionsView()` [v1 app.js L339]; `openAsk()` [v1 app.js L626] | Brief Pass 4: 57% leave over communication; 43% expect same-day reply [Brief L186, L198] | **Dropped**. Dead CSS remains: `.dialog`, `.ask-ref`, `.ask-row` [v2 styles.css L551–556, L558]. |
| Activity feed | `ownerActivity()` [v1 app.js L531–538] | Owner workflow feature [Brief L232] | **Dropped** |
| Capital decisions on hot spots (Approve / Get more quotes / Keep patching) | `capitalRow()` [v1 app.js L517–529]; "Needs you" [v1 app.js L506–516] | Owner #4: "owners make capital decisions" [Brief L306] | **Dropped**. Hot spots now show only a text hint, e.g. "…quote waiting for approval" [v2 app.js L390]. |
| Owners & limits: RM approval limit, per-owner gate on/off, threshold, report schedule | `pmSettings()` [v1 app.js L360–377] | Approvals with thresholds; "bad news shows too" risk [Brief L415] | **Dropped**. `PM_LIMIT_FROM` is a constant [v2 data.js L20], and gates/thresholds live only in `OWNERS` [v2 data.js L13–18] with no UI. The Vendors note still says "Owners who opted in sign…" [v2 app.js L230]. |
| Reports (PDF download, monthly/weekly email) | `ownerReports()` [v1 app.js L540–549] | Brief: owners prefer monthly non-urgent updates [Brief L198] | **Dropped** (an unused `@media print` block remains [v2 styles.css L557+]) |
| Repeat visits / reopen rate per vendor and crew | `performanceView()` [v1 app.js L429–434] | PM #4 | **Dropped** |
| Cost per job vs. budget, $235–$250 band | [v1 app.js L436–437] | PM #5 | **Dropped** |
| Certifications of correction + "Mark certification filed" | [v1 app.js L391–392] | PM #3 | **Dropped** |
| Portfolio side-by-side table (open, past target, Class C, median days, emergencies in 24h, spend/unit, budget) | `pmPortfolio()` [v1 app.js L251–278] | Cross-building comparison (8) | **Dropped**. Only the spend meters survive, in Spend by building. |
| Approval decline note, PM recommendation shown to owner | v1 README "with an optional note. The PM's recommendation is shown alongside" [v1 README L32] | Approvals | **Dropped**. v2 has only Approve/Decline buttons [v2 app.js L219]. |

Kept from v1, largely reshaped: the stage-time chart (the v1 Performance "Where the time goes" became its own tab), spend by category/rent share/biggest jobs, the violation counters, the 311 ratio, approval routing logic (`approvalLevel` is identical in shape [v1 app.js L69–72] vs. [v2 app.js L58]), "Send to owner" [v2 app.js L221, L517], the editable budgets, and the even-pace meter (`budgetPace = 16/30` [v1 app.js L239] → `PACE = 16/30` [v2 app.js L177]).

### Inferences
- The spec asked for "each feature its own tab" and a fixed feature list [Spec p1]. v2 read that as replacing v1's information architecture rather than adding to it. Because the spec names only analytics plus a vendor feature, every v1 workflow outside that list was dropped. The brief puts the activity feed in V1 explicitly [Brief L26, L394]. Large-repair approvals survived only because the spec's vendor bullet mentions them.

### Gaps
- I didn't confirm whether the user wanted v1's workflow features removed or simply didn't list them. Nothing in the spec says to remove them.

---

## 3. Does v2 honor the brief's "Risks and open questions" and "Fields Lucas must capture now"?

### Takeaway
Only the 12% risk is handled, and only partly: it is labeled unverified, but the meter still turns red at 12% and amber at an invented 9%. The other four risks are unaddressed or regressed. There are no per-owner visibility controls, "as of" dates are tab-level and mutually inconsistent rather than per item, and research claims appear in owner-facing UI by default with no survey-bias caveat. Several required fields are missing from the data model: a reopened timestamp, an HPD-class priority mapping, a mold category, a labor/materials/invoice split, BIN, and per-unit rent roll.

### Cited Findings

**Risks and open questions** [Brief §Risks L411–417]

| Risk | Brief asks | v2 |
| --- | --- | --- |
| No interviews yet | Validate top 3 owner metrics with first pilot owner: "would this change a decision you make?" | **Not reflected.** README presents the tabs as final [v2 README L3, L7–19]. No feedback or validation hook. Research notes default **on** (`store.get('notes', true)` [v2 app.js L13]; `aria-pressed="true"` [v2 index.html L44]) and present the scores as settled "Why (10/12)" [v2 app.js L327, L345, L367, L397, L408]. |
| Survey bias | Owner preference data is directional (US small-portfolio vendor surveys) | **Not reflected.** Notes state "34% of owners left a manager over lack of transparency" [v2 app.js L345] with no caveat. These notes appear in the **owner** portal by default. |
| Bad news shows too → per-owner visibility settings | "Plan per-owner visibility settings" (as Buildium, Breeze, DoorLoop allow) | **Missing, and a regression from v1.** Owners get the same nine tabs as the PM. The only differences are building scope (`allowed()` [v2 app.js L50]), signing rights, budget edit and Create WO [v2 app.js L1–3 comment]. Owners therefore see staff names (Unit search `whoName` [v2 app.js L170]; Five biggest jobs [v2 app.js L354]), crew-vs-vendor speed, and an operational "act today" queue [v2 app.js L301]. The brief says owners "don't need queues or staff names" [Brief §Owner L256]. v1 at least had an Owners & limits page that addressed this risk explicitly [v1 app.js L363]. |
| Public-data lag → label each item with its "as of" date | Per item | **Partial and inconsistent.** One tab-level chip on Violations: "NYC Open Data · as of Nov 15, 2026" [v2 app.js L366]. Priority tab: "last sync Nov 16, 6:00 am" [v2 state L24, app.js L298]. Window bar: "Data as of Mon, Nov 16, 2026 · 9:30 am" [v2 index.html L35]. The **311 tab has no as-of date** [v2 app.js L407]. After "Sync now", Priority says "just now" [v2 app.js L519] but Violations still says Nov 15. No per-item date. |
| Unverified 12% threshold | "Keep… as a labeled reference, not an alert" | **Partially honored.** Labeled "an unverified industry rule of thumb, shown for reference only" [v2 app.js L351]; tooltip says "No study cited" [v2 app.js L422]. But `rentMeter()` colors the bar `danger` at ≥12% and `warn` at ≥9% [v2 app.js L421]. That makes it an alert, and the 9% amber level has no source in the brief. Current data stays far below (3.9% all buildings; 2.9–6.8% per building [computed]), so the coloring never shows in the demo. |

**Fields Lucas must capture now** [Brief L398–409] vs. v2 job/building schema (`make()` [v2 data.js L91–101]; `BUILDINGS` [v2 data.js L22–30])

| Field | v2 data model | Status |
| --- | --- | --- |
| Timestamps: created, assigned, started, completed, **reopened** | `created`, `stages: [a, w, k]` hours, `closed` [v2 data.js L99] | Partial. Assigned/started are implied by stage durations. **No reopened timestamp**, so no reopen rate is possible. |
| Priority **mapped to HPD class** (C = 24h, heat = immediate, B = 30d, A = 90d) | `prio` ∈ emergency/urgent/routine/heat [v2 data.js L62–68] | **Not mapped.** WOs created from a violation get `prio: 'urgent'` regardless of class [v2 app.js L527]: a Class C window guard becomes "urgent". Violation clocks are static `dueH` values in data [v2 data.js L138–156], not computed from class + issue date. |
| Category from fixed list aligned to HPD types (heat, plumbing, pests, **mold**, electrical, doors, appliances) | `CATS`: heat, plumb, appl, elec, common, pest, doors [v2 data.js L52–60] | **No mold category.** The Class C mold violation at 2104 Bedford is linked to a plumbing job [v2 data.js L128, L150]. "Common areas" is added (the brief's spend list includes it [Brief L274]). |
| Cost per job: labor, materials, vendor invoice (with attachment) | Single `cost`; `invoice` only when `who` is a vendor [v2 data.js L99–100] | **Partial.** No labor/materials split, and crew jobs have no receipt field (see §5). |
| Assignee (staff or vendor) | `who` [v2 data.js L93] | Present. |
| Unit, **BBL and BIN** on every building record | `bbl` only on LUCAS, placeholder `'1-01035-00XX'` [v2 data.js L23]; no BIN anywhere | **Mostly missing.** The placeholder renders in the Violations subtitle when scope = LUCAS [v2 app.js L365]. The spec mock used "BBL 1-02083-0045" [Spec p2]. |
| Owner approval events (requested, approved, declined, amount) | `by`, `when`, `amount`, `status`; `decidedBy` set on decision [v2 data.js L178–189; app.js L514] | Partial: no decision timestamp, no note. |
| Optional rent roll **per unit, entered by the owner** | `rent` = one average per building [v2 data.js L23–29] | **Not per unit, no entry UI.** The copy nonetheless says "Rent roll entered Oct 2" [v2 app.js L351]. |

### Inferences
- Showing the brief's internal scoring ("Why (10/12)") and competitor counts ("Only 1 of 25 products…" [v2 app.js L367]) to owners by default turns internal research into customer-facing UI. That runs against the "survey bias" caution and probably isn't intended for a pilot owner. The spec mocks do include these "Why" boxes [Spec p1–p3], so the user may want them for internal review. Defaulting them off, or PM-only, would be a reasonable middle ground.

### Gaps
- I didn't verify NYC filing dates or the real LUCAS BBL/BIN. They are out of scope for a local audit, and v2 marks all data as sample [v2 index.html L42].

---

## 4. Does v2 match the user's spec exactly? Deviations and interpretation calls

### Takeaway
v2 meets the structural asks: nine tabs in the spec's order, one per feature, and a blank landing. It reproduces the mocks closely, including copy and the 6 non-LUCAS buildings' spend figures to the dollar. The vendor feature has all three asked-for parts. The deviations are interpretation calls: it keeps the Owner/PM switch with identical tabs, adds LUCAS as a 7th building, turns research notes on by default, renames one tab, adds controls the spec didn't ask for, and drops the "Oldest open violation" row and system-level hot-spot rows that the mocks show.

### Cited Findings

**Matches**
- **One tab per feature, spec order**: Unit search, Spend by building, Vendors, 311 / HPD priority, Where the time goes, Where the money went, Violations & compliance, Repeat-repair hot spots, 311 vs Lucas requests [v2 app.js L96–106] vs. the spec bullets and mocks [Spec p1–p3].
- **Blank landing**: `tab: null // blank landing page` [v2 app.js L11]; `render()` outputs `<div class="blank" aria-label="Choose a tab">` [v2 app.js L489]; `.blank { min-height: 640px }` [v2 styles.css L579]. The logo returns to it [v2 app.js L505; README L3]. The header, sidebar and window bar still show; only the content pane is blank.
- **Spend by building** follows the mock's format: "On pace" / "Well ahead of pace" chips, even-pace marker at 53%, "$x of $y" [v2 app.js L186–194]. The six mock buildings' figures match exactly: 612 W 148th $2,410/$4,000; 1830 Grand Concourse $4,920/$5,200; 45 Hamilton $880/$2,000; 318 E 4th $640/$1,700; 2104 Bedford $2,950/$3,600; 77 Pinehurst $1,100/$2,400 [v2 data.js L24–29] vs. [Spec p1].
- **Vendors**: add vendor (name, trade, contact, phone, email, rate, COI date) in `addVendorForm()` [v2 app.js L247–261] and the submit handler [v2 app.js L542–548]; spending history as 12-month monthly columns plus an invoice list in `vendorDetail()` [v2 app.js L262–279]; approvals by PM or owner (`approvalRow()`, `canSign()` [v2 app.js L211–222, L59]). Spec: "outside vendors can be added and their spending history… sales that are so high that need owner or property manager approval" [Spec p1].
- **311/HPD synced to work orders, by priority**: `tabPriority()` ranks Critical/High/Medium/Low [v2 app.js L282–308], shows "synced to a work order" counts [v2 app.js L303], and offers PM "Create work order" [v2 app.js L290, L524–531]. Spec: "311/HPD compliance nyc, sync the work orders that directly flag these, show them in term of priority" [Spec p1].
- **Where the time goes / money / violations / hot spots / 311** copy and layout track the mocks: the "Why (11/12)" text [v2 app.js L327] matches [Spec p1]; the money subtitle "Every job has its invoice attached" and its tooltip format [v2 app.js L344, L475] match [Spec p2]; the "5 of 7" style ratio and "Went straight to the city" [v2 app.js L410–415] match [Spec p3].

**Deviations / interpretation calls**

| Call | Evidence | Comment |
| --- | --- | --- |
| Kept the **Owner/PM switch**, with identical tabs for both | [v2 index.html L39–42]; [v2 app.js L1–3, L50, L483]; `owner.html`/`pm.html` set `window.LUCAS_PORTAL` | The spec doesn't mention roles. Its approval bullet implies both. Defaults to PM [v2 app.js L10]. |
| **7 buildings** (adds LUCAS · 301 W 45th St) | [v2 data.js L23] | The spec mock shows 6 buildings without LUCAS [Spec p1]. LUCAS shows $9,120 of $16,000 ("On pace", 57% vs. 53%). |
| **Research notes on by default** | [v2 app.js L13]; [v2 index.html L44] | The mocks show "Why" boxes, so it is consistent with the spec visually. But the Vendors "Who signs" rule is also in a `.note` [v2 app.js L230], so turning notes off hides an operational rule (`.note {display:none}` [v2 styles.css L289–296]). |
| **Three tabs share the same violation/311 records** (311/HPD priority, Violations & compliance, 311 vs Lucas) | All read `state.violations` / `state.complaints` [v2 app.js L82–90, L361, L405] | The spec lists all three [Spec p1], so the overlap comes from the spec. Counts agree across the tabs because the source is shared. |
| Tab renamed "Where the money went" (spec: "Where the maintenance money went") | [v2 app.js L102] vs. card title [v2 app.js L344] | Cosmetic. |
| Added features not in spec | Edit budget pencil (PM) [v2 app.js L193, L510, L540]; 3 stat cards on Spend/Time/Vendors [v2 app.js L181–185, L323–324, L234–239]; COI/insurance tracking and "Committed" spend [v2 app.js L207–210, L203]; "Sync now" (simulated) [v2 app.js L518–523]; "Send to owner" [v2 app.js L221]; unit detail page [v2 app.js L158–174]; Crew/vendor split on Time [v2 app.js L326] | Reasonable extras. COI tracking isn't in the brief either. |
| **Dropped "Oldest open violation"** row | Exposure has 3 rows [v2 app.js L375–378] vs. 4 in mock [Spec p2] | The brief also asks for it [Brief L297]. |
| **No system-level hot-spot rows** | Mock: "C line risers, floors 3–8 · Plumbing · leaks in 5 apartments · Replacement quote: $14,500" [Spec p3]. v2 groups per unit [v2 app.js L386]; the riser quote appears only on the "Apt 10C" row via a hard-coded regex [v2 app.js L388] | The brief says "units **or systems**" [Brief L301]. The approval also says "floors 6–12" [v2 data.js L178] where the mock says "floors 3–8". |
| Unit search shows a default "Units that need attention" list instead of empty results | [v2 app.js L141, L145] | Spec says only "Unit Search" [Spec p1]. |

### Inferences
- The fidelity to the mocks is high: the six spend figures are copied exactly, and the copy is near-verbatim. Where v2 departs, it adds rather than subtracts, except for the two mock elements it lost (oldest violation, system-level hot spot).

### Gaps
- The spec's text is typo-heavy ("HDP", "Where time goals", "peorperty mnagsr raorva"). I read these as HPD, "Where the time goes" and "property manager approval". v2 made the same reading.

---

## 5. Internal consistency problems

### Takeaway
The README's claim that "every tab computes from the same record" [v2 README L23] is false for Spend by building, which uses hard-coded MTD figures that disagree with the job data by up to 49%. Several labels overclaim: "Every job has its invoice attached" while ~68% of last-30-day jobs have none, "your PM has been notified", and "HPD and DOB". Some copy is hard-coded and wrong for other buildings in scope. The hot-spot heuristic (title grouping) departs from the brief's category definition, disagrees with Unit search's repeat chips, and breaks the "Now an HPD violation" link. Approval justifications contradict the computed data.

### Cited Findings

**Numbers that disagree between tabs**
- **Spend by building uses hard-coded `b.mtd`** [v2 data.js L23–29; app.js L179, L188], not the jobs. Nov 1–16 spend computed from closed jobs vs. the displayed figure [computed]: LUCAS $6,390 vs. **$9,120**; 1830 Grand Concourse $3,245 vs. **$4,920**; 318 E 4th $1,190 vs. **$640**; 2104 Bedford $1,785 vs. **$2,950**; 45 Hamilton $375 vs. $880; 77 Pinehurst $1,345 vs. $1,100; 612 W 148th $2,390 vs. $2,410. Grand Concourse's "Well ahead of pace" chip would be "On pace" on job data (62% vs. 53% pace). Budget edits don't flow anywhere else.
- **Hot spots vs. Unit search disagree on "repeats."** `unitStats()` flags category-only repeats in 90 days with no ops filter [v2 app.js L130–131]: 53 unit/category flags across all buildings, including "Stair B common ×8" from "Stair door propped open again" [computed]. `hotspots()` excludes `OPS_ONLY` titles [v2 data.js L72] and groups by title [v2 app.js L385–386]: 26 rows [computed]. Examples:
  - LUCAS 6B shows "Pests ×7 in 90 days" in Unit search but 5 requests in Hot spots.
  - LUCAS 8D plumbing ×3 is flagged in Unit search but absent from Hot spots.
  - The brief's own definition (same category, 90 days [Brief L301]) yields 48 hot spots, not 26 [computed].
- **Title grouping breaks the violation link.** The stuck WOs tied to violations use different titles from the seeded repeat jobs: "Mice in kitchen" vs. "Mice in the kitchen", and "Water-damaged ceiling, bathroom" vs. "Leak from ceiling" [v2 data.js L80, L125, L128]. `viol` is only found when the linked WO is in the group [v2 app.js L389]. So LUCAS 6B and 612 W 148th 6B show "Last fixed …" even though each has an open Class B mice violation and an open WO [computed]. The spec mock shows "Apt 6B · Pests · mice · Now an HPD Class B violation" [Spec p3].
- **Hot-spot ↔ approval matching is hard-coded**: `unit === 'Basement' && cat === 'heat' && /boiler/`, `unit === 'Elevator 2'`, `unit === '10C' && /riser/`, plus a substring match of unit in title [v2 app.js L388].
- **Approval "why" text contradicts the data**: a6 says "Four door failures in 90 days, **$3,100** in repairs" [v2 data.js L188–189]. The Elevator 2 hot spot computes 4 requests, **$1,510** [computed]. a1 says "Five leaks on this line in 90 days" [v2 data.js L178–179], but the 10C hot spot shows 3, and no row aggregates the C line. a2, a3 and a4 counts do match (3 boiler calls; 5 heat calls; 3rd leak) [computed].
- **Vendor rate vs. average per job**: costs are rescaled per building to hit `perUnit` targets [v2 data.js L115–117], so vendor averages drift from their stated rates. Boro Pest Control averages **$106/job** while its card shows "$165 per visit" in the same stat [v2 app.js L267; data.js L44] [computed]. Midtown Elevator's "$1,450/mo" contract is not modeled as spend.
- **Violation clock inconsistent with issue date**: LUCAS 8D Class C "issued Nov 14" shows "18h left" on Nov 16 [v2 data.js L138]. Under the brief's 24-hour Class C cure [Brief L171, L403] it would be past due. The mock has the same pairing [Spec p2], so v2 inherited it. `dueH` is static data, not issue date + class window.
- **311 "matched a Lucas request" really means "has a linked WO"** [v2 app.js L405]. The tab says "whether the tenant also told you" [v2 app.js L407], but:
  - In 6 of the 7 "matched" sample complaints, the linked stuck WO was created **after** the 311 filing: e.g. 6B complaint Nov 2 vs. WO created Nov 3; 2J complaint Oct 25 vs. WO ~Oct 27 [v2 data.js L124–129, L166–173].
  - A PM using "Create work order" on an unmatched complaint [v2 app.js L529] moves it to "matched" in the 311 tab. That conflates the city channel with the PM's after-the-fact response.
- **Sum of stage medians ≠ median total**: stacked bars sum three per-stage medians [v2 app.js L316]. That is fine as a "where time goes" decomposition, but the label "median hours" invites reading the bar end as a median completion time.

**Labels that overclaim**
- "**Every job has its invoice attached**" [v2 app.js L344] and "every line carries its receipt" [v2 app.js L345]. Only vendor jobs get `invoice` [v2 data.js L100]: 234 of 345 jobs closed in the last 30 days (all buildings) and 128 of 184 in the owner's scope have none [computed]. Unit detail leaves the invoice cell blank for crew jobs [v2 app.js L172]. Five biggest jobs falls back to a fabricated filename `'Parts receipt.jpg'` for crew jobs [v2 app.js L355]. In the current data all top-5 are vendor jobs [computed], but the fallback is still a placeholder posing as a real receipt.
- "**Open HPD and DOB violations**" [v2 app.js L365]: no DOB data exists.
- "**your PM has been notified**" (owner view of "No work order") [v2 app.js L304]: there is no notification mechanism.
- "**Rent roll entered Oct 2**" [v2 app.js L351]: hard-coded for every scope, including the PM's all-buildings view. No entry UI exists, and `rent` is a building average.
- "If **the** Class C is not cured" [v2 app.js L376]: singular, while all-buildings scope has 4 Class C violations (LUCAS 1, Grand Concourse 2, Bedford 1) [v2 data.js L138–150]. It shows one Class C range even when the C is heat.
- "building target: under 6.8" [v2 app.js L164]: the brief gives 6.8 days as Property Meld's network satisfaction drop-off [Brief L115, L266], not a building target. It is applied to a single unit's 12-month median. Generated building medians are 1.1–1.6 days [computed], so the comparison is never informative in the demo.
- "Every open HPD violation and 311 complaint" [v2 app.js L297]: the list includes 311s whose WO closed (tier 4 "already fixed" [v2 app.js L88, L282]) and only covers the last 30 days of 311s.

**Hard-coded strings wrong for other buildings in scope**
- `FILINGS` [v2 data.js L158] renders identically for every scope [v2 app.js L379], including "**Local Law 97 emissions report (LUCAS)**" on 318 E 4th St (20 units). The brief notes LL97 mostly affects buildings over 25,000 sq ft [Brief L176]. Bedbug and boiler filings also show identical Dec 31 dates for all buildings.
- "Emergency Repair Program charges, 2026: **$0**" [v2 app.js L377]: a constant.
- "NYC Open Data · as of Nov 15, 2026" [v2 app.js L366], `PACE = 16/30` [v2 app.js L177], "Spent, Nov 1–16" [v2 app.js L182] and "November" [v2 app.js L180, L186] are all fixed rather than derived from `TODAY` [v2 data.js L9].
- Approval requesters "Dana Whitfield", "Grace Ortiz", "Tomas Reyes" [v2 data.js L178–188] were v1's resident managers (`rm` field [v1 data.js L16–19]). v2 has no `rm` field, so they appear unexplained. a5 is "requested by Omar Khan", a Super.
- Owner approval a5 (318 E 4th, Ilan Mercer, gate on at $2,500, $2,900) routes to an owner who has no seat (`OWNER_SEAT = 'hartwell'` [v2 data.js L19]). It sits forever as "Waiting on Ilan Mercer". That is fine for a demo but not reachable from either portal.

**Heuristic choices vs. brief definitions**
- **Repeat definition**: brief = 3+ same **category** in 90 days, units or systems [Brief L301]. v2 = 3+ same unit + category + **title** (", again" stripped) [v2 app.js L386], minus two ops titles [v2 data.js L72]. That yields 26 rows, many trivial: "Basement light out ×13 · $285", "Roof drain clogged ×3 · $50" [computed]. Capital signals end up mixed with bulb changes.
- **Priority tiers** (`priorityItems()` [v2 app.js L80–92], `TIERS` [v2 app.js L282]) vs. the brief's mapping (C = 24h, heat = immediate, B = 30d, A = 90d [Brief L403]):
  - **311 heat complaints with no WO rank "High"**, not Critical [v2 app.js L88]. The LUCAS whole-building heat complaint of Nov 9 is tier 2, below the Class C at 8D that already has a WO. Heat has "no cure period" [Brief L171].
  - Class A without a WO is always "Low" [v2 app.js L83].
  - Within a tier, HPD rows sort by **hours left** and 311 rows by **hours since filed** [v2 app.js L84, L89]. These are incomparable scales in one sort, and newer complaints rank above older ones.
  - Totals for all buildings [computed]: Critical 3, High 8, Medium 15, Low 5. 19 of 31 synced. The nav badge reads 11.
- **Create work order** infers category by regex: `/HEAT/` → heat, `/LEAK|PLUMB/` → plumbing, **everything else → doors** [v2 app.js L527]. So "Peeling paint", "Window guard missing" and "No cold water at bathroom sink" would all become Doors & locks. Priority is always 'urgent', and the assignee is `crew[0]`.

**Metric windows**
- Money: last 30 days by closed date [v2 app.js L335]. Time: last 90 days vs. prior 90 [v2 app.js L319–320]. Hot spots and unit repeats: 90 days by created date [v2 app.js L130, L385]. Vendors: 12 months plus last 30 days [v2 app.js L204]. 311: last 30 days. Spend by building: Nov MTD.
- The brief's windows: owner speed "this month vs. last 3 months" [Brief L260]; repeats 90 days [Brief L301]; reopen 30 days [Brief L372]; 311 last 30 days [Brief L313]. v2 matches the brief where the feature exists. The Time tab's 90-vs-90 comparison is v2's own choice (v1 used 30 days [v1 app.js L414]).

**Persistence and state**
- Only `portal`, `notes` and `theme` persist [v2 app.js L6–14]. Added vendors, approval decisions, budget edits, created WOs and sync results are lost on reload, and aren't shared between `owner.html` and `pm.html`. A PM "Send to owner" in pm.html never reaches owner.html. In `index.html` the role switch keeps state within the session.

### Inferences
- Most inconsistencies trace to two causes: some numbers were copied from the mocks (Spend MTD, filings, ERP $0, "Rent roll entered Oct 2", the 18h clock) rather than derived; and title-based grouping where the brief specifies category. Deriving MTD from jobs and grouping hot spots by category would remove the largest cross-tab disagreements.

### Gaps
- I didn't render the page in a browser, so the visual overlap or truncation in charts at narrow widths is untested.

---

## 6. Accessibility and usability observations visible from the code

### Takeaway
The basics are mostly done: keyboard-operable clickable rows, `aria-pressed` toggles, `aria-current` nav, a live-region toast, and a visible focus style. But charts have no text alternative, tooltips are mouse-only, search re-renders the whole view on every keystroke, five tabs lack an `h1`, and owner vs. PM permissions are a client-side toggle with a few unguarded actions.

### Cited Findings
- **Clickable rows**: Unit search rows, vendor rows and hot-spot rows have `tabindex="0" role="button"` [v2 app.js L147, L242, L399], and a global keydown handler maps Enter/Space to click [v2 app.js L533]. Applying `role="button"` to `<tr>` [v2 app.js L242, L399] overrides row semantics in a data table. A focusable cell link would be better.
- **Search re-renders on each keystroke**: the `input` handler sets `state.q`, calls the full `render()`, then restores focus and caret [v2 app.js L534–536]. Each render recomputes `unitStats()` for every unit in scope, each filtering ~4,142 jobs [v2 app.js L119–141; computed job count]. That is roughly 400 units × 4,142 jobs in all-buildings scope, with no debounce. Replacing the DOM also re-announces content for screen readers. The match count `<p>` [v2 app.js L145] isn't `aria-live`. Searching a single letter matches building names too (`B(r.b).name.includes(q)` [v2 app.js L139]): "c" returns every unit in "LUCAS" and "Grand Concourse". The `startsWith || includes` test is redundant.
- **Charts**: `hBars()` and `columns()` emit bare `<svg class="chart">` with no `role="img"`, `aria-label` or `<title>` [v2 app.js L428, L459]. Values live only in `data-tip` tooltips, which open on `mouseover` and close on `mouseout` [v2 app.js L550–556], so keyboard and touch users can't reach them. That includes the pace-marker and 12% explanations [v2 app.js L194, L422]. The meters do have `role="img"` and an `aria-label` [v2 app.js L194, L422].
- **Headings**: only Unit search, Spend, Vendors and Priority render a `view-head` `h1` via `head()` [v2 app.js L143, L180, L228, L297]. Time, Money, Violations, Hot spots and 311 start at a card `h2` [v2 app.js L322, L343, L364, L395, L406].
- **Blank landing**: `<div class="blank" aria-label="Choose a tab">` [v2 app.js L489]. An `aria-label` on a generic div without a role is generally ignored by assistive tech, so the landing is silent. That fits the spec's "BLANK" literally.
- **Fake links**: invoice and quote "links" are `<a href="#" onclick="return false">` [v2 app.js L172, L215, L277, L355]. They are focusable but do nothing. Acceptable for a prototype, but it reads as broken.
- **Toggles and state**: role switch, notes and segmented controls set `aria-pressed` [v2 index.html L40–44; app.js L326, L484–486]. Nav uses `aria-current="page"` [v2 app.js L110]. The toast is `role="status" aria-live="polite"` [v2 index.html L45]. `:focus-visible` outline is defined [v2 styles.css L176].
- **Owner vs. PM permissions** are UI-only: `state.portal` comes from a toggle [v2 app.js L10, L502]. PM-only: budget edit [v2 app.js L193], Create WO [v2 app.js L290], Send to owner [v2 app.js L221]. **Not guarded**: "Add vendor" shows for owners [v2 app.js L229], and so does "Sync now" [v2 app.js L298]. Owners also see every pending approval in their buildings, including PM-level ones, as "Waiting on Priya Nair" [v2 app.js L220, L225]. The owner can't change approval thresholds anywhere.
- **Hidden operational copy**: the "Who signs" approval rule is a research `.note`, so it disappears when notes are off [v2 app.js L230; styles.css L289–296] and in print [v2 styles.css L558].

### Inferences
- For a pilot owner (55% of whom don't live near their buildings [Brief L195]), chart values reachable only by hover are a real usability gap on phones. Visible value labels on bars partly mitigate it [v2 app.js L436, L440].

### Gaps
- I didn't run automated accessibility checks or test with a screen reader. These findings come from reading the code only.
