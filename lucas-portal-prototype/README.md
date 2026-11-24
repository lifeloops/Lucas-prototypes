# Lucas owner and PM portals prototype

A clickable prototype that turns the old view-only manager access into two full portals: an **Owner portal** and a **PM portal**. It is based on the portal analytics research (Nov 13, 2026) and built around the portals Lucas already has. It is styled with the lucasmanages.com design tokens.

Open `index.html` to switch between the portals. The two portals share state, so an action in one shows up in the other. `owner.html` and `pm.html` each open one portal on its own. There is no build step. All data is sample data in `data.js`: S.W. Management's portfolio of LUCAS (301 W 45th St, 176 units) plus three sample buildings.

## PM portal (Priya Nair, S.W. Management)

Day-to-day dispatch lives in Lucas's existing resident manager portal, so it isn't in this prototype. The PM portal receives what rises out of that portal (flags, approvals over the resident manager's limit) and sends changes back into it (reassignments, new work orders, approvals).

- **Portfolio**: buildings side by side, with editable monthly budgets.
- **Escalations**:
  - heat and Class C jobs past target
  - cure deadlines with no work order
  - approvals over the resident manager's limit
  - jobs resident managers flagged, with their note
  - owners waiting on a reply or decision
  - certifications due
  - jobs more than a week overdue

  Reassign appears only here, so two people never dispatch the same routine job.
- **Approvals**: approve, decline, or send to the owner.
- **Owner questions**: reply to questions owners pinned to a job or line item.
- **Compliance**: cure clocks, Create work order (it goes to the resident manager's queue), Mark certification filed.
- **Performance**: speed by stage, repeat visits (vendors named, in-house crew as one row), and cost per job vs. budget.
- **Owners & limits**: the resident manager's approval limit, each owner's opt-in approval gate and threshold, and the report schedule.

## Owner portal (Hartwell Residential: LUCAS + 2104 Bedford)

- **Overview**: switch between all buildings and one building. Shows the five analytics from the research: repair speed, spend, violations, repeat hot spots and 311 matching.
- **Ask**: on any job, line item, violation or complaint. The question goes to the property manager pinned to that item, and the reply comes back under **Questions**.
- **Approvals**: approve or decline repairs at or above the owner's threshold, with an optional note. The PM's recommendation is shown alongside.
- **Capital decisions**: on repeat hot spots with a quote, choose Approve, Get more quotes, or Keep patching. The choice lands in the PM's escalations.
- **Activity** and **Reports**: download the report as a PDF, or schedule a monthly or weekly email.

## Who signs what

The amount decides who approves a request:
- Up to the resident manager's limit ($1,000 by default): the resident manager.
- Above that: the property manager.
- At or above an owner's threshold: the owner, but only if that owner opted in. The gate defaults to off.

The property manager can also send any request to the owner.

## Out of scope

The resident manager's day-to-day portal, the handymen's phone view, the concierge screens and the tenant QR form already exist and are not part of this prototype.
