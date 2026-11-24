# Lucas portal v2

Version 2 of the owner and property manager portal, built from the feature list in *Analytics Research*. Each feature has its own tab, and the landing page is blank. Click the Lucas logo to return to it.

Open `index.html`. The header switch moves between the **Owner portal** and the **PM portal**. `owner.html` and `pm.html` each open one portal on its own. The building selector in the window bar sets the scope for every tab. There is no build step.

## Tabs

| Tab | What it does |
| --- | --- |
| Unit search | Search any unit across your buildings. Open one to see every work order, who did it, days to fix, cost and invoice, plus repeat issues, violations and 311 complaints for that unit. |
| Spend by building | November spend vs. budget with an even-pace marker. The PM can edit budgets with the pencil. |
| Vendors | Add outside vendors (trade, contact, rate, COI expiry). See 12-month spend, last 30 days, jobs, average per job, committed spend and insurance status. Open a vendor for monthly spend history, quotes and invoices. **Waiting for approval** lists quotes over the resident manager's limit: the PM signs above $1,000, and owners who opted in sign at or above their threshold. |
| 311 / HPD priority | Every open HPD violation and 311 complaint, synced to the work order fixing it and ranked Critical / High / Medium / Low. The PM can create the work order from the row; **Sync now** pulls from NYC Open Data. |
| Where the time goes | Created → assigned → started → completed, median hours. Split by category or by crew and vendors. |
| Where the money went | Category spend vs. 12-month average, spend as a share of rent, and the five biggest jobs with invoices. |
| Violations & compliance | Class A/B/C counts, cure deadlines with linked work orders, exposure, and next filings. |
| Repeat-repair hot spots | The same request at the same place 3+ times in 90 days, with the quote or violation it led to. Click a row for the unit's history. |
| 311 vs Lucas requests | How many complaints also came through Lucas, and which went straight to the city. |

## Data

`data.js` generates one year of work orders (about 4,100 across 7 buildings), so every tab computes from the same record. Vendor spend, unit history, category spend, hot spots and stage times all agree. Buildings, people, vendors, violations and dollar figures are sample data.
