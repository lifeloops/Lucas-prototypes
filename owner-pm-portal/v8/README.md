# Lucas portal v8

v8 is v7 plus a **Rentals** section with three tabs, **Returns**, **Plan** and **Renting**. They're adapted from the "Owner Portal, Updated" prototype, which was built for one owner with one apartment (7C). Here they work for owners of whole buildings and for the property manager. That prototype's Vendors tab was left out. v7 stays as it was.

Open `index.html`. `owner.html` and `pm.html` open one portal each and share saved demo data. **Reset demo data** in the sidebar footer also resets plans and listing changes. All data is sample data.

## Rentals

Rentals sits in the sidebar between Spending and Compliance, in both portals. It follows the building picker like every other section: an owner sees their own buildings, and the property manager sees the whole portfolio or one building.

### Returns

What the buildings in view brought in and what they cost.

- **Where the rent goes**, drawn as a waterfall:
  - rent if every apartment were rented
  - minus empty apartments, to give rent collected
  - minus the mortgage, property tax, payroll, heat, water and power, insurance, repairs and management, to give profit
- **This month / This year / Fully rented** switches the period. Fully rented is a typical month with every apartment let.
- **Profit and return:** the profit, and the return per year at this pace against what the owner put in, for each building.
- **Empty now:** the apartments that are empty, with a link to Renting.
- **What an empty apartment costs:**
  - the share of apartments that has to be rented to cover costs
  - one empty apartment a month
  - what's empty right now
  - what each point of vacancy costs a year
- **Month by month** for 2026, and **Since last year** for rent and each cost.

Repairs are the real work orders. Everything else on this page is sample data.

### Plan

A turnover plan for every apartment that is empty or whose tenant has given notice. The prototype's two buildings become the portfolio.

- **Overview:**
  - a card for each building, as in the prototype: its turnovers split into on track, at risk, draft and no plan; what its empty apartments cost each day; who signs off; how contractors get in; and tenant notice. **Open** goes to that building's apartments.
  - how many apartments there are to get ready, split into on track, at risk, draft and no plan
  - what the empty ones cost each day
  - the work planned
  - every apartment with its status
  - **This week**, and **Due soon** (tenant notices and owner sign-offs)
- **One apartment:**
  - buttons to switch building
  - the other apartments in that building beside it
  - its ready date, work cost, status and dates met
  - the steps, grouped into holding up a date, coming up and done, and filterable by who closes them: building staff, contractors, owner or property manager
  - access and sign-off rules, and **Before you start**
- **Dates:** ready to show two weeks after the apartment is empty; move-in two weeks after that.
- **The owner's sign-off replaces the board approval.** Work that costs more than an owner's limit waits for their OK, the same rule as approvals: Hartwell and Mercer sign off on $5,000 or more. In the owner portal, the sign-off step has an **Approve** button. In the property manager portal it has **Send to owner**.
- **Lead-safe turnover:** every sample building is pre-1960, so each plan includes lead-safe turnover work and a dust wipe test before a new tenant moves in (NYC Local Law 1).
- **Tenant notice:** for work booked while the tenant still lives there, the plan asks for 2 days' notice.
- **Property manager actions:** **Use the suggestion**, **Start this plan** and **Back to draft**.

### Renting

Every empty apartment in view, longest-empty first.

- **The selected apartment:**
  - days empty and lost rent
  - a link to its turnover plan
  - rent lost each week, inquiries, showings and applications
- **Ways to rent it sooner:**
  - **The four options:** keep it as is, welcome pets, a lower asking rent, or the first month free.
  - **For each option:** the expected days to rent, 12-month rent compared with keeping things as they are, why it's suggested, what would change, and what to weigh.
  - **Rent-stabilized apartments:** the lower-rent option explains that it becomes a preferential rent, which under the 2019 rent law stays the base for that tenant's renewals.
- **Who acts:**
  - Owners have **Ask Priya to try this**, which sends a question to the property manager's Questions.
  - The property manager has **Change the listing**, which the owner sees in Activity.
- **Inquiries, showings, and where the apartment is listed.**

## Files

- `rentals.js`, `rentals.css`: the three tabs. They load after `units.js` (rents, leases and vacancies come from there) and before `spending.js`, which does the first render.
- Everything else is as in v7; see `../v7/README.md`.

## Sample figures

- **Rents, vacancies and leases** come from the unit data in `units.js`.
- **Tenants who gave notice:** about 45% of leases that end within 75 days.
- **Costs**, as a share of rent if fully rented:
  - mortgage about 24%
  - property tax about 20%
  - payroll 11%
  - heat, water and power 8.5%
  - insurance 3.4%
  - management 4% of rent collected
- **What the owner put in:** about 35% of a value of 9 years' full rent.
- **Inquiries, showings and listing channels** are generated for each apartment, the same every time.
