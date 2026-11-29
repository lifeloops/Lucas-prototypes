# Lucas portal v7

v7 is v6 with the Spending lab built into the portal's Spending section and a new unit list. v6 stays as it was.

Open `index.html`. `owner.html` and `pm.html` open one portal each and share saved demo data. Use **Reset demo data** in the sidebar footer to start over. All data is sample data.

## What changed

1. **Spending has five tabs for the property manager:** Overview, **Budget**, **Forecast**, **Cost review** and Vendors. The three new ones are the Spending lab's versions A, C and B, now living where the PM looks for money questions. They follow the building picker in the sidebar, like every other tab.
   - **Budget:** each building's budget, spent so far, expected rest of month, forecast and gap, plus quotes approved but not yet billed. Open a row for where the money went by category, the biggest work orders with invoices, and the open work still to come, with **Explain to owner**, **Change budget** and **Open building**.
   - **Forecast:** a bar per building with spent, expected rest of month and the budget line, sorted by how far over. Buildings heading over get Explain, Change budget and "What's still to come".
   - **Cost review:** only the work orders whose cost needs a second look, each with the reason and a decision (cost is fine, hold payment, ask the resident manager). The tab carries a count of what's still to decide.
2. **Owners keep Spending as Overview and Vendors.** Budget, Forecast and Cost review are the PM's working tools. Owners still see the results: a changed budget shows in their Activity, and an explanation arrives in their Questions.
3. **Spending · Overview links into the tools**, with what each holds right now: "Budget by building", "4 heading over budget", "9 costs to review".
4. **Home's For you today lists costs to check before payment** (PM only), with the two biggest and a **Review costs** button.
5. **The unit dropdown is a full unit list.** On a building's Units tab, the Unit button opens every unit: needs attention first, then each floor, then common areas, with a search for a unit number or a tenant's name.
   - **Hover a unit** (or move to it with the arrow keys) to see it beside the list: layout, size, floor and rent status; the tenant, when they moved in, when the lease ends, rent, household and how they like to be reached; its flags; and its latest work orders.
   - **Click it** (or press Enter) to open the unit's page.
   - **On a phone** the list and the preview stack. The first tap shows the preview and the second opens the unit.
   - Escape or a click outside closes the list.
6. **Each unit's page starts with the unit and the tenant**, above the stats and the work order history. A vacant unit says since when and its last rent. A common area says it has no tenant.

Everything else is as in v6; see `../v6/README.md` for the Home layouts, the "could use a look" rule, certification records, Repair speed and Spending verdicts.

## Files

- `app.js`: the portal, from v6.
- `spending.js`, `spending.css`: Budget, Forecast and Cost review. Loads after `units.js` and does the first render.
- `units.js`, `units.css`: the unit list, the preview and the unit and tenant card, plus the sample tenant data.
- `data.js`, `styles.css`, `lockup.svg`: as in v6.

## Definitions

- **Forecast:** spent so far plus the building's daily spend over the last 60 days times the days left in the month. Within 3% of budget (or $50) counts as about on budget.
- **Cost review** checks the last 30 days for approvals split to stay under the resident manager's limit, a vendor repair in an apartment that came back within 14 days, vendor jobs at more than twice the usual vendor price for that kind of work, and vendors working with expired insurance.
- **Tenants, leases and rents** are generated sample data, the same for a unit every time. About 4% of apartments are vacant. In LUCAS, a mixed building, a little over half the apartments are rent-stabilized.
- **On time** and **late** are as in v6: closed within the priority's target (heat 12h, emergency 24h, urgent 7d, routine 14d).
