# Lucas tenant retention: three concepts

A standalone prototype for exploring what a tenant retention feature could look like. Open `index.html`. There is no build step. All data is sample data for LUCAS, 301 W 45th St, in `data.js`.

**The idea:** tenants who live with a repeat or unresolved repair are the ones who leave. Lucas already knows who they are from work-order history, without asking the tenant anything. The property manager works the list. The owner sees what keeping those tenants saved.

**Signals** come from work-order history only: repeat issues (same category 3+ times), unresolved issues (open, past target, or an HPD violation), reopened jobs, and 311 complaints filed before telling the building. Risk is weighted by how soon the lease ends.

**Savings:**
- **Turnover cost per unit** = rent ÷ 30 × days vacant + make-ready + leasing fee. The three inputs are editable placeholders.
- **Headline** = the turnover cost of every at-risk tenant who renewed after their issue was fixed.
- **Conservative estimate** = only the tenants the fix likely kept, using the gap between the renewal rate when an issue was fixed and when it was still open.

## The three concepts

| | Concept | For | What it is |
| --- | --- | --- | --- |
| A | At-risk list | PM | A ranked worklist. For each unit: the one fix that matters, the cost if the tenant leaves, and actions to push the fix, log a check-in, or mark renewed / moving out. |
| B | Unit story | PM, before a renewal | One tenancy on a timeline: every request, how long it took, what repeated, what's still open, and the lease end. Includes a 3-step recovery plan. |
| C | Renewal radar | PM and owner | Starts from the money: turnover avoided, renewal rate by experience, the next six months of lease ends colored by open issues, and kept vs. lost. |
| D | Savings deep dive | Owner, PM | An iteration on C. Return on the fixes (kept: what the fixes cost vs. turnover avoided; lost: what the fix would have cost vs. turnover paid). Renewal rate by outcome, by time to fix, or by issue type, with click-through to the units. The cost of each maintenance move-out against its fix. Turnover cost sliders, a breakdown, and how much the total depends on vacant days. |

Each concept ends with **What the owner sees**: units, totals and outcomes, with no tenant names. Actions in one concept carry over to the others.
