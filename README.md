# Lucas prototypes

Prototypes for the Lucas owner and property manager portals, tenant retention and the welcome page, plus the research behind them. All buildings, people, vendors, work orders, violations and dollar figures are sample data.

## Open them

- **In the Claude app:** open the preview list and press play on any entry. The list comes from `.claude/launch.json`. `all-prototypes` opens a page that links to everything.
- **In a terminal:** `node tools/serve.mjs . 4400`, then go to http://localhost:4400. It needs only Node, nothing to install.
- **Directly:** open any folder's `index.html` in a browser.

| Preview entry | Port | Opens |
|---|---|---|
| `all-prototypes` | 4400 | `index.html`, a page linking every prototype |
| `portal-v9-latest` | 4411 | `owner-pm-portal/v9/` |
| `portal-v8` | 4410 | `owner-pm-portal/v8/` |
| `portal-v7` | 4409 | `owner-pm-portal/v7/` |
| `portal-v6` | 4406 | `owner-pm-portal/v6/` |
| `portal-v6-spending-prototypes` | 4407 | `owner-pm-portal/v6/prototypes/spending/` |
| `portal-v6-spending-lab` | 4408 | `owner-pm-portal/v6/spending-lab.html` |
| `portal-v5` … `portal-v1` | 4405 … 4401 | `owner-pm-portal/v5/` … `owner-pm-portal/v1/` |
| `tenant-retention` | 4440 | `tenant-retention/` |
| `welcome-page` | 4450 | `welcome-page/` |

## What's where

```
owner-pm-portal/      the owner and property manager portal
  v9/                 latest; the resident manager app's look, and the restored Rentals pieces
  v8/                 Rentals: Returns, Plan and Renting
  v7/                 the spending lab built into Spending, and the unit list
  v6/                 includes the spending lab and spending prototypes
  v5/ … v1/           earlier versions
tenant-retention/     four tenant retention concepts
welcome-page/         Welcome and Home iterations as images
  round-1/ round-2/ round-3/
research/             research feedback on portal v2, and the notes behind it
tools/serve.mjs       the small static server used by the preview list
```

Folder names are lowercase with hyphens. Versions are `v1`, `v2`…; rounds are `round-1`, `round-2`…. Each portal version has a README with what changed and how numbers are defined.

| Folder | What it is |
|---|---|
| `owner-pm-portal/v9/` | **Latest.** v8 in the resident manager app's look (`theme.css`), with what v8 dropped from "Owner Portal, Updated" restored and a Repairs tab. |
| `owner-pm-portal/v8/` | v7 plus a Rentals section adapted from "Owner Portal, Updated": Returns, Plan (apartment turnovers) and Renting. |
| `owner-pm-portal/v7/` | v6 with Budget, Forecast and Cost review tabs in Spending (from the Spending lab), and a unit list that previews each unit's tenant and work orders on hover. `owner.html` and `pm.html` open one side each. |
| `owner-pm-portal/v6/` | Calm Home with six layouts, one rule for buildings that need a look, certification records (print or PDF), verdicts on Repair speed and Spending, owner and property manager on every building card, phone layout. `owner.html` and `pm.html` open one side each. |
| `owner-pm-portal/v6/spending-lab.html` | Spending lab: budget ledger, cost review queue, month-end forecast. |
| `owner-pm-portal/v6/prototypes/spending/` | Spending prototypes behind a picker: Ledger, Triage, Burn-up. Switch with keys 1–3. |
| `owner-pm-portal/v5/` | Seven-entry sidebar (Home, Inbox, Buildings, Maintenance, Spending, Compliance, Settings) and a welcome Home. |
| `owner-pm-portal/v4/` | Building-first navigation, building ledger, unit dropdown. |
| `owner-pm-portal/v3/` | v2 with the research feedback applied. |
| `owner-pm-portal/v2/` | One tab per feature, from the analytics research. |
| `owner-pm-portal/v1/` | First owner and property manager portals. |
| `tenant-retention/` | Four tenant retention concepts. |
| `welcome-page/` | Welcome and Home page iterations, rounds 1–3, with a gallery page. |
| `research/` | `v2-research-feedback-report.md` and `v2-research-notes/`. |
