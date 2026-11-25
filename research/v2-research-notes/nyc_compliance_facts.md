# NYC Housing Compliance Facts: Verifying the Lucas Portal v2 Prototype

Research date: 2026-11-16. Scope: NYC only (HPD, DOB, DOHMH, DCWP, NYC Open Data).

**How this was researched (read first).** Direct page fetches were blocked in this session: www.nyc.gov, data.cityofnewyork.us, codelibrary.amlegal.com, rules.cityofnewyork.us and every third-party site tried failed at the network proxy. Every finding below therefore comes from web-search results and the excerpts the search engine returned from those pages. These were mostly primary nyc.gov pages, HPD bulletins, Council legislation and Open Data listings. No page was read in full. Exact dollar figures and day counts should get a final check on the live page before they ship in product copy. Each verdict below is labeled TRUE, PARTLY TRUE or FALSE / UNSUPPORTED.

---

## 1. HPD violation classes and correction periods

### Takeaway
**PARTLY TRUE, mostly correct.** HPD's current table matches the prototype for Class A (90 days), Class B (30 days), most Class C conditions (24 hours), and heat and hot water (no correction period, so it must be fixed immediately). The 21-day Class C group covers lead-based paint, mold and pests (mice, cockroaches, rats), and also **window guards**, which the prototype leaves out. Self-closing doors have their own **14-day** period. All periods run from the **date of service**, not from the date of the inspection.

### Cited Findings
- HPD's current correction table:

  | Class | Condition | Correction period |
  |---|---|---|
  | A | All | 90 days |
  | B | All | 30 days |
  | C | Lead-based paint, window guards, mold, mice/cockroaches, rats | 21 days |
  | C | Self-closing doors | 14 days |
  | C | Heat and hot water | No time |
  | C | All other conditions | 24 hours |

  The periods run "from date of service." Sources: [HPD Penalties and Fees](https://www.nyc.gov/site/hpd/services-and-information/penalties-and-fees.page); [HPD Clear Violations](https://www.nyc.gov/site/hpd/services-and-information/clear-violations.page). Page dates were not visible; the pages were current in search results in Nov 2026.
- For most non-heat violations, service counts as complete five days after HPD mails the Notice of Violation (NOV) — [HPD Certification of Corrections report to City Council, CY2025](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/certification-of-corrections-cy25.pdf).
- An older HPD guide assumed receipt five days after mailing for Class C and **14 days** after mailing for Class A and B. It also listed heat and hot water at 24 hours instead of "no time". This guide was roughly four years old as of search — [HPD "Clearing HPD Violations" PDF](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/Clearing-HPD-Violations.pdf).
- Self-closing doors: 14 days — [HPD Certification of Corrections FY22](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/certification-of-corrections-fy22.pdf). Other Class C: 24 hours from certified-mail service — [HPD FY19 report](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/certification-of-corrections-fy19.pdf).
- Admin Code § 27-2115 says the NOV must set a correction date 21 days after service for (certain) Class C violations and 30 days after service for Class B. It also says the NOV must direct that the correction be certified to HPD — [NYC Admin Code § 27-2115](https://codelibrary.amlegal.com/codes/newyorkcity/latest/NYCadmin/0-0-0-61267).
- Several third-party blogs say "most Class C = 21 days, with 24 hours for heat." That contradicts HPD's own table — [search synthesis of HPD table vs. blogs](https://www.nyc.gov/site/hpd/services-and-information/penalties-and-fees.page).

### Inferences
- The prototype should add window guards to the 21-day group and add self-closing doors (14 days).
- The prototype should compute deadlines from the date of service (mailing date + 5 days), or better, read `OriginalCorrectByDate` / `NewCorrectByDate` from the data (see section 5). It should not compute them from the inspection date.
- "Heat and hot water: correct immediately" is accurate. Penalties run per day from when the violation is posted at the building ([search synthesis citing HPD](https://www.nyc.gov/site/hpd/services-and-information/penalties-and-fees.page)).

### Gaps
- I could not read the HPD table directly to check for other special categories, such as carbon monoxide or smoke detectors, or other door types.

---

## 2. Civil penalties (Class C buildings over 5 units; heat and hot water)

### Takeaway
**TRUE as statute, but flag the conflict.** Local Law 71 of 2023 (Int. 583-2022), effective **December 8, 2023**, set these penalties for buildings with more than 5 units:
- General Class C: **$150–$1,200 plus $150–$1,200 per day**
- Heat and hot water: **$350–$1,250 per day** for a first violation, **$500–$1,500 per day** for subsequent violations

The prototype's figures match. However, HPD's **October 2026** owner bulletin, as excerpted in search, still quotes the pre-2023 heat figures ($250–$500 and $500–$1,000). HPD's own materials are inconsistent; the statute controls.

### Cited Findings
- Local Law 71 of 2023 raised HPD civil penalties. The heat and hot water statute text reads "not less than [two] three hundred fifty nor more than [five] one thousand two hundred fifty dollars per day" (brackets mark the struck-out amounts) — [Local Law 2023/71 text](https://intro.nyc/local-laws/2023-71); [NYC Council Int 0583-2022](https://legistar.council.nyc.gov/LegislationDetail.aspx?GUID=2FFCA5FA-2701-4811-A7A5-D251CB0C6AE8&ID=5725296&Options=ID%7CText%7C&Search=).
- HPD's October 2023 bulletin lists heat and hot water moving from "$250–$500/day and $500–$1,000/day subsequent" to "$350–$1,250/day and $500–$1,500/day subsequent" — [HPD October 2023 Bulletin](https://www.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/october-lead-2023.page).
- HPD's October 2024 bulletin repeats $350–$1,250 for an initial violation and $500–$1,500 for subsequent violations at the same building, measured over the same and/or next calendar year or heat season — [HPD October 2024 Bulletin](https://www.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/property-owners-oct-2024.page).
- Class C in buildings with more than 5 units: $150–$1,200 plus $150–$1,200 per day — [HPD Penalties and Fees](https://www.nyc.gov/site/hpd/services-and-information/penalties-and-fees.page); [Metropolis, Jan 2024](https://metropolisny.com/2024/01/hpd-increases-civil-penalties-for-violations/). The search summary noted that HPD's chart also still shows the earlier $50 / $125-per-day structure, so the page may show both old and new values.
- **Conflict:** the October 2026 HPD bulletin, as excerpted, says HPD "can seek $250–$500 per day for each initial heat or hot water violation, and $500–$1,000 per day for subsequent violations" — [HPD October 2026 Bulletin](https://home4.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/october-2026.page).
- Settlement option: for a first heat or hot water violation, an owner who corrects within 24 hours and files a timely Notice of Correction may settle for **$250**. HPD also charges a **$200 inspection fee** for each inspection after the first two in the same heat season that finds a heat or hot water violation — [HPD October 2026 Bulletin](https://home4.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/october-2026.page).
- The penalty for an illegal heat or hot water device reportedly went up to $50/day or $2,000, whichever is more — [Habitat Group summary](https://www.thehabitatgroup.com/hpd-steps-up-enforcement-with-increased-penalties-and-fees/). This is secondary and unverified.
- Sources disagree on when LL71 was enacted (June 11 vs June 13, 2023). The effective date of Dec 8, 2023 is consistent across sources — [Council record](https://legistar.council.nyc.gov/LegislationDetail.aspx?GUID=2FFCA5FA-2701-4811-A7A5-D251CB0C6AE8&ID=5725296&amp=); [HPD Oct 2023 bulletin](https://www.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/october-lead-2023.page).
- Registration penalties (§ 27-2107), for context:
  - Failure to register, 5 units or fewer: $500–$1,500
  - Failure to register, more than 5 units: $1,000–$5,000
  - False registration: $750–$5,000

  Sources: [Admin Code § 27-2107](https://codelibrary.amlegal.com/codes/newyorkcity/latest/NYCadmin/0-0-0-61209); [HPD July 2026 Bulletin](https://www.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/july-2026.page).

### Inferences
- The prototype's figures follow the current statute. The UI should say these are **ranges a court may impose in an HPD Housing Court action**, not automatic fines, and note the $250 first-heat-violation settlement.
- The heat penalty does not depend on unit count. Only the general Class C range has a more-than-5-units tier.

### Gaps
- I could not see the full HPD penalty chart. Still unconfirmed: Class C amounts for buildings with 5 or fewer units, Class A and B amounts after LL71, and whether HPD's live page is fully updated.

---

## 3. Certification of correction (deadlines, process, false certification)

### Takeaway
**PARTLY TRUE / UNSUPPORTED on the "10 days" detail.** The owner must certify each correction to HPD by the **certify-by date printed on the NOV**. Open Data publishes this date as `OriginalCertifyByDate` and `NewCertifyByDate`. Failing to correct and certify exposes the owner to civil penalties, inspection fees, and the Emergency Repair Program (ERP).

I found **no source for a uniform "10 days after correction" rule.** Third-party sites claim different windows: 5 days to certify for Class B and C, 14 days for Class A. The "14 days" may actually be HPD's old mailing assumption (section 1). The current false-certification penalty is reported as **$50–$250 per violation** after LL71. The older statute said $1,000–$3,000. Both figures are unverified against the live code.

### Cited Findings
- The NOV must direct that each correction be certified to HPD — [Admin Code § 27-2115](https://codelibrary.amlegal.com/codes/newyorkcity/latest/NYCadmin/0-0-0-61267).
- Failure to correct **and properly certify** subjects owners to civil penalties, inspection fees, and enhanced enforcement, including ERP correction of immediately hazardous conditions — [HPD Clear Violations](https://www.nyc.gov/site/hpd/services-and-information/clear-violations.page).
- How to certify:
  - On paper, using the "Certification of Correction of Violations" form (NOV/NOF CERT, rev. 11/2015) — [HPD form PDF](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/certification-of-correction-of-violations.pdf)
  - Online through **eCertification**, except that lead-based paint, mold and pest violations cannot be certified online — [HPD Clear Violations](https://www.nyc.gov/site/hpd/services-and-information/clear-violations.page)
- **Deemed complied:** most certified violations close automatically **70 days after HPD receives the certification**, unless a reinspection within that period finds the condition uncorrected. Lead-based paint and Class B and C mold violations cannot be deemed complied; they need a completed reinspection — [HPD Clear Violations](https://www.nyc.gov/site/hpd/services-and-information/clear-violations.page); [HPD CY25 Certification report](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/certification-of-corrections-cy25.pdf).
- **Postponements:** at most 60 extra days for Class A and 30 extra days for Class B. **No postponements for Class C violations other than lead paint** — [HPD Clear Violations / Clearing HPD Violations PDF](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/Clearing-HPD-Violations.pdf).
- **False certification:** if reinspection shows the condition was not fixed, the certification is set aside and the violation stays open. HPD may take it to Housing Court. Reported penalty: $50–$250 per violation falsely certified — [HPD CY25 report / Clear Violations (search synthesis)](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/certification-of-corrections-cy25.pdf).
  - **Conflict:** an earlier court decision quotes § 27-2115(l)(5) as $1,000–$3,000 per false certification — [FindLaw, NY Civil Court decision](https://caselaw.findlaw.com/court/ny-civil-court/1115639.html).
  - Filing a false statement is also a misdemeanor — [HPD Certification Watchlist](https://www.nyc.gov/site/hpd/services-and-information/certification-watchlist.page).
- **Certification Watchlist (CWL):** under this HPD program, certifications from flagged owners get closer scrutiny, and false certification brings civil penalties — [HPD CWL page](https://www.nyc.gov/site/hpd/services-and-information/certification-watchlist.page).
- Third-party claim (not verified): "Class C: 24h to correct / 5 days to certify; Class B: 30 days / 5 days; Class A: 90 days / 14 days" — [search result citing consultant sites](https://www.nyc.gov/site/hpd/services-and-information/clear-violations.page). One blog says certification is due within 5 days of correction; another says 21 days. The blogs contradict each other — [buildinghealthx](https://www.buildinghealthx.com/blog/what-does-certified-corrected-mean-on-hpd-violations); [nacmiaslaw](https://nacmiaslaw.com/practice-areas/landlord-tenant/hpd).
- Process change: from **July 1, 2026**, HPD Violation Dismissal Request applications go directly to the Code Enforcement Central Violations Administration Unit — [HPD Clear Violations (search synthesis)](https://www.nyc.gov/site/hpd/services-and-information/clear-violations.page).

### Inferences
- The prototype should not hard-code "10 days." It should show the certify-by date from the NOV or the Open Data columns (`OriginalCertifyByDate`, `NewCertifyByDate`, `CertifiedDate`).
- "Penalties continue unless certified" is directionally right. More precisely: an uncertified violation stays open, is presumed uncorrected, and can be litigated or sent to ERP. Even a certified violation needs either the 70-day deemed-complied window to pass or a passed reinspection before it closes.

### Gaps
- I could not confirm the exact statutory gap between correction date and certify-by date (§ 27-2115(f) text was not retrievable), or the current false-certification amount in the live Admin Code.

---

## 4. HPD Emergency Repair Program (ERP)

### Takeaway
**TRUE.** When an owner fails to correct an immediately hazardous (Class C) condition, HPD hires a contractor to do the repair. HPD bills the repair cost plus fees through the Department of Finance (DOF), and the charge appears on the property tax bill. An unpaid charge becomes a tax lien that bears interest and may be sold or foreclosed on.

### Cited Findings
- HPD bills the cost of an emergency repair plus related fees through DOF. It can also bill for the cost of sending a contractor who attempted the repair but could not complete it — [HPD ERP page](https://www.nyc.gov/site/hpd/services-and-information/emergency-repair-program-erp.page).
- An unpaid, past-due repair charge "constitutes a tax lien against the property," bears interest, and "may be sold and/or foreclosed upon by the City" — [HPD ERP page](https://www.nyc.gov/site/hpd/services-and-information/emergency-repair-program-erp.page).
- DOF Statements of Account show "HPD-Emergency Repair" as a separate line item. Owners can contest emergency repair, demolition, AEP or inspection-fee charges in writing to HPD's Research and Reconciliation Unit — [DOF Statement of Account sample, June 2026](https://a836-edms.nyc.gov/dctm-rest/repositories/dofedmspts/StatementSearch?bbl=2032870031&stmtDate=20260606&stmtType=SOA).
- Alternative Enforcement Program (AEP) charges are billed the same way and also become tax liens (Admin Code § 27-2153) — [HPD AEP page](https://www.nyc.gov/site/hpd/services-and-information/alternative-enforcement-program-aep.page).
- Owners avoid ERP charges by correcting and certifying on time — [HPD ERP page](https://www.nyc.gov/site/hpd/services-and-information/emergency-repair-program-erp.page).

### Inferences
- The prototype's ERP description is accurate. It could add that ERP charges can be contested and that AEP charges behave the same way.

### Gaps
- I did not find current ERP administrative fee percentages or minimums.

---

## 5. 311 complaint flow and NYC Open Data datasets

### Takeaway
**PARTLY TRUE; dataset names need correcting.**
- **The flow is right:** a 311 complaint becomes an HPD complaint, HPD may inspect, and the inspection may produce a violation.
- **Correct dataset names:**
  - **"Housing Maintenance Code Violations"** (`wvxf-dwi5`), updated daily
  - **"Housing Maintenance Code Complaints and Problems"** (`ygpa-z7cr`). This replaced the separate "Complaints" and "Complaint Problems" datasets; the old one was archived on or after Jan 31, 2024. "HPD Complaints and Problems" is close but is not the exact title.
  - **"DOB ECB Violations"** (`6bgk-3dad`), updated weekdays, keyed by BIN and BORO/BLOCK/LOT
  - DOB civil-penalty violations live in separate "DOB Violations" / "DOB Safety Violations" datasets.
- **Apartment numbers:** HPD complaint and violation records carry an `Apartment` field. The 311 Service Requests dataset is published without personally identifying information. I could not confirm whether it includes an apartment or unit field.
- **311 dataset split:** in late 2025 the 311 data was split into **"311 Service Requests from 2020 to Present"** (`erm2-nwe9`) and **"311 Service Requests from 2010 to 2019"** (`76ig-c548`).

### Cited Findings
- HPD complaints come in through the 311 Citizen Services Center, Code Enforcement borough offices, or the internet. Each complaint can have several problems, and a complaint closes once all its problems close — [Housing Maintenance Code Complaints and Problems (ygpa-z7cr)](https://data.cityofnewyork.us/Housing-Development/Housing-Maintenance-Code-Complaints-and-Problems/ygpa-z7cr); [nycdb wiki](https://github.com/nycdb/nycdb/wiki/Dataset:-HPD-Complaints).
- HPD merged the separate Complaints and Complaint Problems datasets. The old Complaint Problems dataset (`a2nx-4u46`) was slated for archiving on or after **Jan 31, 2024** — [Complaint Problems (a2nx-4u46)](https://data.cityofnewyork.us/Housing-Development/Complaint-Problems/a2nx-4u46/data); [HPD Open Data page](https://www.nyc.gov/site/hpd/about/open-data.page).
- HPD complaint fields include `Apartment` (unit within the building), `UnitType` (Apartment / Building / Building-Wide / Public area), `BBL`, `ComplaintID` and `ProblemID`. These come from community schemas, not checked against the live portal — [nycdb wiki](https://github.com/nycdb/nycdb/wiki/Dataset:-HPD-Complaints); [QueryStation schema](https://querystation.app/dataset/lake.nyc_housing.hpd_complaint_problems).
- **Housing Maintenance Code Violations (`wvxf-dwi5`):**
  - Refreshed **daily** with new violations and status changes — [dataset page](https://data.cityofnewyork.us/Housing-Development/Housing-Maintenance-Code-Violations/wvxf-dwi5).
  - HPD suggests joining to its Building File or Registration File to link violations to buildings and owners — same page.
  - The "Open HPD Violations" view (`csn4-vhvf`) lists a **monthly** update frequency — [Open HPD Violations](https://data.cityofnewyork.us/Housing-Development/Open-HPD-Violations/csn4-vhvf).
- HPD violation fields from the 2017 HPD data dictionary:
  - `OriginalCertifyByDate`: original deadline to certify correction
  - `OriginalCorrectByDate`: original deadline to correct
  - `Apartment`: unit in violation, if any
  - Also `BuildingID`, `RegistrationID`, `Block`, `Lot`

  Source: [HPD Violation Open Data dictionary 2017](https://www.nyc.gov/assets/hpd/downloads/pdfs/about/hpd-violation-open-data-2017.pdf); [Open HPD Violations PDF export](https://data.cityofnewyork.us/api/views/csn4-vhvf/rows.pdf?app_token=U29jcmF0YS0td2VraWNrYXNz0).
- BIN and BBL columns on HPD violations: the excerpt of the official column list did not show them. A third-party scraper returns them — [Apify listing](https://apify.com/j0401/nyc-hpd-violations). **Unconfirmed.**
- **DOB ECB Violations (`6bgk-3dad`):** summonses issued by DOB and adjudicated by OATH/ECB. Updated **every weekday** (last updated Nov 15, 2026 at search time). Columns include BIN, BORO, BLOCK, LOT, HEARING_DATE and HEARING_TIME. Civil penalties are tracked in separate DOB Violations / DOB Safety Violations datasets — [DOB ECB Violations](https://data.cityofnewyork.us/Housing-Development/DOB-ECB-Violations/6bgk-3dad). The "Active DoB violations" view is also updated weekdays — [Active DoB violations](https://data.cityofnewyork.us/Housing-Development/Active-DoB-violations/sjhj-bc8q).
- **311 data:**
  - Rows "do not reveal any personally identifying information about the customer who made the request" — [311 Service Requests from 2020 to Present (erm2-nwe9)](https://data.cityofnewyork.us/Social-Services/311-Service-Requests-from-2020-to-Present/erm2-nwe9).
  - The city split the dataset in late 2025. 2020–present keeps the old URL (`erm2-nwe9`); 2010–2019 moved to `76ig-c548`. The city plans to keep each dataset to about 10 years of data — [NYC Open Data 311 updates notice](https://opendata.cityofnewyork.us/311-service-requests-from-2010-to-present-updates/); [76ig-c548](https://data.cityofnewyork.us/Social-Services/311-Service-Requests-from-2010-to-2019/76ig-c548).
- HPD Online lets you look up complaints, violations, litigation, charges and bedbug filings by address or BBL — [HPD bedbugs page](https://www.nyc.gov/site/hpd/services-and-information/bedbugs.page); [search synthesis](https://www.skybriz.com/insights/hpd-building-complaint-lookup/).

### Inferences
- To join HPD and DOB data reliably, use **BBL** (10-digit text; keep leading zeros) built from boro + block + lot, and **BIN** where it exists. HPD's own `BuildingID` and `RegistrationID` link to HPD building and registration files.
- For unit-level features, use the `Apartment` field in HPD complaint and violation data. Do not assume 311 records carry an apartment number.
- Code that hard-codes the old 311 ID `erm2-nwe9` for pre-2020 history, or the archived HPD complaint datasets, will break or miss data.

### Gaps
- Not confirmed: whether the 311 dataset has a unit or apartment column; the exact refresh cadence of `ygpa-z7cr`; whether `wvxf-dwi5` includes BIN and BBL; typical lag from a 311 call to an HPD record. All need checking on the live portal (data.cityofnewyork.us was blocked from this session).

---

## 6. Annual owner obligations and dates

### Takeaway
**Mostly TRUE, with corrections.**

| Obligation | Verified rule | Verdict |
|---|---|---|
| Bedbug filing | Online with HPD **Dec 1–31**, covering Nov of prior year through Oct of current year | Matches |
| Window guard notice | Deliver **Jan 1–15** (DOHMH) or **Jan 1–16** (HPD bulletins); tenant returns by **Feb 15**; owner inspects by **Mar 1** if no response | Prototype's Jan 1–16 / Feb 15 is fine |
| Lead paint annual notice | Same window. Applies to multiple dwellings built **before 1960** (or 1960–1978 with known lead paint), asking about children **under 6**. Window guards apply to all buildings with 3+ units, asking about children **under 11** | Matches; add scope detail |
| Boiler (DOB) | Inspection cycle **Jan 1–Dec 31**; report due **14 days** after the inspection; late filing allowed until **Jan 14** of the next year | Matches |
| Local Law 97 | Annual report due **May 1**; buildings **over 25,000 gross sq ft** | Matches |
| Heat season | **Oct 1–May 31**; 68°F daytime when outside is below 55°F; 62°F overnight regardless; hot water 120°F year-round | Matches |
| Local Law 55 | Annual inspection obligation; **no annual HPD filing** found | Prototype should not show a filing |

### Cited Findings
- **Bedbugs (Local Law 69 of 2017; HMC §§ 27-2018.1, 27-2018.2):**
  - File online with HPD Dec 1–31, covering November of the prior year through October of the current year.
  - The filing is a building-wide aggregate based on infestation history collected from tenants and unit owners.
  - Not filing by Dec 31 can result in an HPD violation.
  - Filings are posted on HPD Online.

  Sources: [HPD Bedbugs page](https://www.nyc.gov/site/hpd/services-and-information/bedbugs.page); [NYC311 KA-03574](https://portal.311.nyc.gov/article/?kanumber=KA-03574); [Habitat Mag](https://habitatmag.com/Publication-Content/Building-Operations/2022/2022-December/Tis-the-Season-to-Report-Bed-Bugs-Mold-and-Other-Unwelcome-Guests). Older sources cite a Nov 6–30 tenant outreach window; that appears outdated.
- **Window guards:**
  - DOHMH: deliver the Annual Notice Jan 1–15. It may go with the January rent bill if that bill is delivered Dec 15–Jan 16 — [DOHMH Window Guards (Landlord)](https://www.nyc.gov/site/doh/health/health-topics/window-guards-landlord.page).
  - HPD bulletins use **Jan 16** — [HPD Nov 2024 Bulletin](https://www.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/property-owners-nov-2024.page).
  - Tenant returns by Feb 15. If no return, the owner inspects before Mar 1, and reports to DOHMH if access is refused (at least three contact attempts) — [DOHMH window-guard rule notice 2025](https://www.nyc.gov/assets/doh/downloads/pdf/notice/2025/noi-ch12-window-guards-0424.pdf).
  - Required for buildings with 3 or more units; recommended for 1–2 unit buildings — [HPD March 2025 Bulletin](https://www.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/march-2025.page).
  - **Changed for 2026:** the notice forms were revised after DOHMH rule changes. HPD's Dec 2025 bulletin says to "use the new notice" — [HPD Dec 2025 Bulletin](https://www.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/december-2025.page).
- **Lead paint (Local Law 1 of 2004):**
  - Owners of multiple dwellings built before 1960 (or 1960–1978 with known lead paint) deliver the Annual Notice Jan 1–16 and collect responses by Feb 15. A combined lead and window-guard form is allowed. For lead purposes, a child "resides" in a unit if they spend 10 or more hours a week there. Records must be kept 10 years — [HPD Annual Notice and Investigations](https://www.nyc.gov/site/hpd/services-and-information/annual-notice-and-investigations.page); [HPD Lead-Based Paint](https://www.nyc.gov/site/hpd/services-and-information/lead-based-paint.page); [HPD Dec 2025 Bulletin](https://www.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/december-2025.page).
  - Missing lead records are Class C violations; one order carries $250/day per violation, up to $10,000. The dismissal path for record violations (orders 618/619/620) costs **$1,000 per missing year of records** — [HPD Jan 2026 lead bulletin](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/january-2026-lead-bulletin-for-property-owners.pdf); [HPD May 2026 lead bulletin](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/may-2026-lead-bulletin-for-property-owners.pdf).
- **Boilers (DOB):**
  - Inspection cycle Jan 1–Dec 31.
  - Report due within **14 calendar days** of the inspection. This changed from 45 days starting with reporting year 2022.
  - Filed after 14 days but by **Jan 14** of the next year: late filing, penalty $50 per month per boiler, up to $600.
  - Filed after that: failure to file, **$1,000 per boiler**.
  - DOB's fee page still shows "45 days," which is outdated.

  Sources: [DOB Boiler Compliance](https://www.nyc.gov/site/buildings/safety/boiler-compliance.page); [DOB Boiler Filing Fees & Penalties](https://www.nyc.gov/site/buildings/safety/boiler-filing-fees-penalties.page); [DOB Service Notice, Jan 21, 2022](https://www1.nyc.gov/assets/buildings/pdf/safety_boiler_updates_sn.pdf).
- **Local Law 97:**
  - Covers buildings over 25,000 gross sq ft, plus certain multi-building tax lots — [accelerator.nyc](https://accelerator.nyc/building-laws/ll97); [RAND Engineering](https://randpc.com/articles/energy-efficiency/local-law-97/).
  - The report on 2025 emissions was due **May 1, 2026**. DOB's filing window ran May 1–June 30, 2026.
  - An extension request through the BEAM portal by June 30 ($60 fee) moved the deadline to **Aug 29, 2026**. One law-firm blog says Aug 27.
  - The next report (on CY2026 emissions) is due **May 1, 2027**.

  Sources: [DOB/ASHRAE NY 2026 LL97 reporting kickoff deck](https://ashraeny.org/images/downloads/DOB_Sustainability_Webinar_Series_3/overview_of_the_2026_ll97_reporting_process.pdf); [Cotocon Group](https://thecotocongroup.com/blog/ll97-extension-deadline-august-29/); [RAND 2026 deadlines](https://randpc.com/news/nyc-building-compliance-2026-essential-deadlines-at-a-glance/). These are secondary sources apart from the DOB deck.
- **Heat season:**
  - Oct 1–May 31.
  - 6 a.m.–10 p.m.: at least 68°F inside when it is below 55°F outside.
  - 10 p.m.–6 a.m.: at least 62°F inside regardless of outside temperature.
  - Hot water: 120°F minimum, 365 days a year.

  Sources: [HPD Oct 2026 Bulletin](https://home4.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/october-2026.page); [NYCHA heating page](https://www.nyc.gov/site/nycha/residents/heating.page). Older releases (2015) used a 55°F overnight rule, which is outdated.
- **Local Law 55 of 2018 (Asthma-Free Housing Act):**
  - Applies to buildings with 3 or more units.
  - Covers indoor mold and infestations of roaches, mice and rats.
  - Owners must inspect units **at least annually** and when complaints come in, and must give tenants the DOHMH/HPD fact sheet and notice with each lease.
  - Mold and pest violations are Class C with a **21-day** correction period. Mold and pest violations cannot be certified through eCertification. Mold violations require a reinspection to close.

  Sources: [HPD Indoor Allergen Hazards page](https://www.nyc.gov/site/hpd/services-and-information/indoor-allergen-hazards-mold-and-pests.page); [HPD LL55 report](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/ll-55-report-2022.pdf); [Habitat Group, "Perform Indoor Allergen Hazard Inspections by Dec. 31"](https://www.thehabitatgroup.com/articles/9712-perform-indoor-allergen-hazard-inspections-by-dec-31).
  - Vendor blogs give conflicting LL55 penalty and notice-timing figures (e.g., "$125/day" vs "$250–$10,000"). None were verified, and they should not be used.

### Inferences
- The prototype's calendar is broadly right. Add the Mar 1 inspection deadline for window guards and lead notices. Restrict the lead notice to pre-1960 buildings (or 1960–1978 with known lead). Make clear that the LL55 annual inspection is a record-keeping duty, not a filing.
- If the prototype shows a "45-day" boiler filing deadline, it is outdated. The correct rule is 14 days.

### Gaps
- LL97 details for rent-regulated buildings (Article 321 / prescriptive pathway) were not researched.
- I found no official LL55 penalty table.

---

## 7. NYC FARE Act (broker fees)

### Takeaway
**TRUE.**
- Effective **June 11, 2025**.
- A broker hired by the landlord, or acting for the landlord, cannot charge the tenant. In short, "whoever hires the broker pays." A tenant who hires their own broker still pays that broker.
- DCWP enforces the law: **$750** for a first violation, up to **$2,000** for later ones.
- The industry lawsuit has not blocked the law.

### Cited Findings
- Effective June 11, 2025 — [DCWP FARE Act FAQ](https://www.nyc.gov/site/dca/about/FAQ-Broker-Fees.page).
- Brokers representing landlords cannot charge tenants. A tenant who independently hires a broker pays that broker. DCWP says the ban may not apply to a tenant fee obligation that arose before June 11, 2025, depending on the facts — [DCWP FAQ](https://www.nyc.gov/site/dca/about/FAQ-Broker-Fees.page); [Cole Schotz](https://www.coleschotz.com/fare-act-now-in-effect-what-nyc-renters-and-landlords-need-to-know/).
- Penalties: $750 for a first violation, up to $2,000 for subsequent ones (DCWP enforcement) — [search synthesis; Brick Underground](https://www.brickunderground.com/rent/broker-fee-fare-act-start-june-11-rebny-lawsuit-preliminary-injunction).
- Litigation:
  - Judge Ronnie Abrams (U.S. District Court, S.D.N.Y.) denied REBNY's request for a preliminary injunction and dismissed its constitutional claims. A contracts-clause claim was allowed to continue — [HousingWire](https://www.housingwire.com/articles/new-york-city-real-estate-rental-broker-fee-reform-judge-ruling/).
  - One source says the U.S. Court of Appeals for the Second Circuit affirmed dismissal of the key claims on **July 13, 2026**. This is a single source and unverified — [PEAR NYC owner guide, Aug 2026](https://owners.pearnyc.com/fare-act).

### Inferences
- The law also requires fee disclosure in listings. That is widely reported but was not verified here.

### Gaps
- I could not confirm the 2026 Second Circuit ruling from a court or primary source.

---

## 8. Changes in 2024–2026 to HPD/DOB enforcement, penalties and data

### Takeaway
Several changes affect the prototype:
- **LL71 of 2023** penalty increases took effect **Dec 8, 2023** and are now the baseline.
- **Data changes:** the HPD complaints datasets were consolidated (old one archived on or after Jan 31, 2024), and the 311 dataset was split (late 2025).
- **Owner obligations:** new window guard and lead notice forms for Jan 2026; a lead XRF challenge rule (effective **Feb 2, 2026**); lead abatement for units with a child under 6 under **Local Law 123** (deadline **July 1, 2027**); natural gas detectors under **Local Law 102 of 2025** (due **Jan 1, 2027**).
- **Process:** the HPD dismissal-request routing changed on July 1, 2026.
- **Enforcement:** a record $31M HPD penalty was announced in May 2026.

### Cited Findings
- LL71 of 2023 penalty increases, effective Dec 8, 2023 — [HPD Oct 2023 Bulletin](https://www.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/october-lead-2023.page); [Local Law 2023/71](https://intro.nyc/local-laws/2023-71).
- **Natural gas detectors:** Local Law 102 of 2025 requires owners to install at least one approved natural gas detector by **Jan 1, 2027**. Owners must also post a Suspected Gas Leaks Notice, and HPD issues violations if it is not posted — [HPD Oct 2026 Bulletin](https://home4.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/october-2026.page). The local-law number comes from a search excerpt; verify it.
- **Lead XRF challenges:** effective **Feb 2, 2026**, owners can challenge certain lead violations using XRF results, but only where the substrate is metal or ceramic — [HPD 2026 lead bulletins](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/may-2026-lead-bulletin-for-property-owners.pdf).
- **Local Law 123:** new abatement duties for units where a child under 6 lives, with a deadline of **July 1, 2027** for units occupied by such a child as of Jan 1, 2025 — [HPD May 2026 lead bulletin](https://www.nyc.gov/assets/hpd/downloads/pdfs/services/may-2026-lead-bulletin-for-property-owners.pdf).
- **Window guard and lead notice forms** revised for the Jan 2026 cycle — [HPD Dec 2025 Bulletin](https://www.nyc.gov/site/hpd/services-and-information/property-owner-bulletins/december-2025.page).
- **Dismissal requests:** HPD Violation Dismissal Requests go to the Code Enforcement Central Violations Administration Unit from July 1, 2026 — [HPD Clear Violations (search synthesis)](https://www.nyc.gov/site/hpd/services-and-information/clear-violations.page).
- **Record penalty:** Mayor Mamdani and HPD announced the largest-ever penalty, about $31M, against owners of Robert Fulton Terrace and Fordham Towers in the Bronx (May 2026). This was a case judgment, not a rule change — [NYC Mayor's Office, May 2026](https://www.nyc.gov/mayors-office/news/2026/05/mayor-mamdani--hpd-announce-largest-ever-penalty-against-neglige).
- **Open Data:** HPD complaints consolidated into `ygpa-z7cr` (old dataset archived on or after Jan 31, 2024); 311 dataset split in late 2025 into `erm2-nwe9` (2020–present) and `76ig-c548` (2010–2019) — [HPD Open Data](https://www.nyc.gov/site/hpd/about/open-data.page); [NYC Open Data 311 notice](https://opendata.cityofnewyork.us/311-service-requests-from-2010-to-present-updates/).
- **Boiler filing:** deadline shortened from 45 to 14 days starting with reporting year 2022. This predates 2024 but is still often misstated — [DOB Service Notice 2022](https://www1.nyc.gov/assets/buildings/pdf/safety_boiler_updates_sn.pdf).
- **Comptroller report:** the City Comptroller's "Turn Up the Heat" report (2025 update) reviews heat-law enforcement — [Comptroller, Turn Up the Heat 2025 Updates](https://comptroller.nyc.gov/wp-content/uploads/documents/Turn-Up-the-Heat-2025-Updates.pdf).

### Inferences
- The prototype's annual calendar should add the Jan 1, 2027 gas detector deadline and the July 1, 2027 LL123 lead abatement deadline.
- Its data layer should point at the current dataset IDs.

### Gaps
- I found no evidence of a new HPD Online replacement or new public HPD API in 2025–2026 (searched only indirectly).
- I did not establish whether HPD's live penalty page has been updated to match the October 2026 bulletin's heat figures, which conflict with the statute.
- These items need to be checked by fetching the pages directly once www.nyc.gov and data.cityofnewyork.us are allowed in the session network.
