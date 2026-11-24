# Lucas portal v5

v5 is v4 with a shorter sidebar and a calm Home page. v4 stays as it was.

Open `index.html`. `owner.html` and `pm.html` open one portal each and share saved demo data. Use **Reset demo data** in the sidebar footer to start over. All data is sample data.

## What changed

1. **The sidebar has seven entries, one word each.**

   | Sidebar | Tabs inside |
   |---|---|
   | **Home** | (welcome page) |
   | **Inbox** | Approvals · Questions · Certifications · Activity |
   | **Buildings** | All buildings, then one entry per building |
   | **Maintenance** | Speed & backlog · Stages · Repeat repairs |
   | **Spending** | Overview · Vendors |
   | **Compliance** | Priority queue · Violations · 311 matching |
   | **Settings** | (pinned to the bottom) |

   The old long titles ("Is the building being run well?", "Where the money went") are now tab names inside a section. "Maintenance" covers repairs and "Spending" covers money.
2. **Only Inbox carries a number.** It counts things waiting on you: approvals, emergencies to acknowledge, unanswered questions and certifications due. Buildings with a problem get a small dot in the sidebar instead of a count.
3. **Home is a welcome page, not a "Needs attention" list.** It greets you, gives one plain status line ("4 of your 7 buildings are on track this morning. LUCAS, 1830 Grand Concourse and 2104 Bedford could use a look."), four numbers, a card per building, and a short *For you today* list with a time estimate. When the list is empty it says you're caught up.
4. **One building filter for the whole portal.** The *Showing* dropdown at the top of the sidebar filters every section. Inside a building's own page, the page sets the filter.
5. **Settings** lets you pick Home or a blank page as the landing page and, for the PM, which tabs owners can see.

## When a building "could use a look"

A building is flagged when a late job is a heat or emergency job, or when late jobs reach 4 or 4% of its apartments, whichever is larger. Everything else counts as on track.

## Definitions

- **On time**: closed within the priority's target (heat 12h, emergency 24h, urgent 7d, routine 14d).
- **Rating**: the tenant's 1–5 rating after a job (sample data; about 6 in 10 tenants rate).
