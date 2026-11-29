# Lucas portal v9

v9 is v8 with two changes:

1. **What v8 had dropped from "Owner Portal, Updated" is back**, apart from that prototype's Vendors tab, which was left out on purpose.
2. **The look of the resident manager app is laid over the portal.** It comes from the "Resident Manager Dashboard" write-up (Lucas product UI v4). Only the look changed: the portal's layout, sections, tabs and behaviour are as in v8.

v8 stays as it was. Open `index.html`; `owner.html` and `pm.html` open one portal each. All data is sample data.

## What came back

### Returns
- **Your time:** hours a month and what an hour is worth. It is counted as a cost line in "Where the rent goes" and taken out of profit.
- **Is renting worth it?** These figures come from a month with every apartment rented, after your time:
  - what you keep a month, and as a % a year
  - the rent per apartment that covers costs, against the average asking rent
  - what an empty apartment costs in fixed costs, and how many rented months it takes to earn that back
  - what each hour you spend earns
- **Compare with __% a year elsewhere:** shows Ahead or Behind, with the gap in points.
- **What you put in, by kind:** down payments at purchase and capital work since.
- **Since last year:** each line shows dollars a month before and now, as well as the % change.

### Plan
- **Board approval** as a building rule, for co-ops. In the sample, 318 E 4th and 77 Pinehurst are co-ops where the owner holds the rented apartments as sponsor. Their boards approve kitchen, plumbing, bathroom or floor work.
  - **The meeting schedule:** 2nd Tuesday or 1st Monday, with a file-by date 7 or 10 days before.
  - **In plans and lists:** a "Board approval" step, "Needs board OK" on work that comes before it, "File with the board" under Due soon, and a "Board" row on the building cards.
  - **Owner sign-off still applies** to work over an owner's limit.
- **Rules for each building:**
  - **Getting in:** doorman, lockbox, the super, or the owner meets them.
  - **Tenant notice:** 1 to 3 days, with NYC's 24-hour minimum for repairs noted.
- **Dates:** ready to show three weeks after the apartment is empty, move-in five weeks after.
- **Plan A naming**, and **owners can act on plans too:** Use suggested, Start Plan A, and Back to draft.

### Renting
- **Post … everywhere** in the page header.
- **Owners can confirm showings and post to a channel that's off.**
- **Real channel details:** the broker's name and how many showings a week, Instagram post and story, and Facebook Marketplace.

### Across the page
- **Links that keep your place:** the address follows the page, for example `#plan`, `#plan/lucas|2K`, `#renting/gc|6A`, `#building/lucas` or `#money`. Opening such a link goes straight there, and Back and Forward work.
- **A Repairs tab in Rentals:** open work orders in the apartments being turned over. Those in empty apartments hold up rent, with "Nd over" when late and an Open button to the unit. There's also a "Who pays at move-out" card covering normal wear, damage from the deposit, itemizing within 14 days, and the one-month deposit cap.

## The look (`theme.css`)

From the resident manager dashboard write-up:

- **Palette:** a stone ground `#F5F3F2`, white cards that separate by fill alone, ink `#2A2320`, muted `#706A67`.
- **Accent:** Mulberry `#A43E72`, used only for the current nav item, links, focus rings, on states, the main chart series, and today and unread markers.
- **Status colours:** danger `#8E1610` and warning `#92400E`, kept separate from the accent.
- **Type:** Source Serif 4 for the page title and hero figures, Figtree for everything else, no monospace.
- **Buttons:** the primary action is an ink pill, and every other button is an outlined pill.
- **Tabs and segmented controls:** pills on a grey track.
- **Figures:** one white card split by hairlines.
- **Rows:** grey unit squares, and a status word with a coloured dot ("● 42d late").
- **Dark theme:** uses the write-up's dark values (ground `#14110F`, card `#1D1A18`, accent `#EA9CBE`).

`theme.css` loads last and changes no layout or behaviour. Remove its `<link>` to see v8's look again.

## Files

- **`rentals.js`:** Returns, Plan, Renting and Repairs, plus the address links.
- **`theme.css`:** the product look.
- **The rest** is as in v8; see `../v8/README.md`.
