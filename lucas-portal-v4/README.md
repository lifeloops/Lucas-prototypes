# Lucas portal v4

v4 is v3 with building-first navigation, from *Analytics Research-1*. v3 stays as it was.

Open `index.html`. `owner.html` and `pm.html` open one portal each and share saved demo data. Use **Reset demo data** in the sidebar footer to start over. All data is sample data.

## What changed

1. **Navigation is grouped by theme, building first.** The sidebar runs:
   - **Buildings**: All buildings, plus one entry for each building.
   - **Portfolio · repairs / money / compliance**: the views that add up across buildings.
   - **Communication**, then **Settings**.
2. **The Buildings overview** follows your card layout. Each card shows:
   - name, overdue count, address and description (apartments, elevator or walk-up, floors, year built, rent-stabilized, front desk)
   - Open, On time and Rating
   - November spend against budget

   A Past month / three months / six months toggle sits at the top, with an all-buildings summary row.
3. **Clicking a building opens its own record**, not "Where the money went". It has four tabs:
   - **Overview**: open, on time, tenant rating, spend; repair speed; the people in the building (resident manager, concierge, crew with jobs done and open, and vendors working there); and what keeps coming back.
   - **Spending ledger**: November against budget, spending by category against the 12-month average, how often each kind of job came up, and every closed job with its cost and invoice. Filter it by category.
   - **Units**: a dropdown of the building's units (needs attention first, then by floor, then common areas). Picking one opens its full history, and the same dropdown switches units from there.
   - **Compliance**: that building's violations and 311 complaints by priority, plus its filings.
4. **Spend by building and the separate Unit search tab** are folded into the Buildings section. Hot-spot rows and ledger units open the unit inside its building.

Owners see the same building pages for their own buildings, with roles in place of staff names.

## Definitions

- **On time**: closed within the priority's target (heat 12h, emergency 24h, urgent 7d, routine 14d).
- **Rating**: the tenant's 1–5 rating after a job (sample data; about 6 in 10 tenants rate).
