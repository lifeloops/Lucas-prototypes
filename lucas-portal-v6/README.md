# Lucas portal v6

v6 is v5 with the calmer Home from round 3, plus the open items from the welcome rounds. v5 stays as it was.

Open `index.html`. `owner.html` and `pm.html` open one portal each and share saved demo data. Use **Reset demo data** in the sidebar footer to start over. All data is sample data.

## What changed

1. **Home is calmer.** The four stat boxes and the large building cards are gone. Home keeps the greeting, the one-line summary and **For you today**, with a slim building list beside it.
2. **The greeting follows the viewer's clock**: good morning, afternoon or evening. The summary says "this morning", "this afternoon" or "tonight" to match. Add `?hour=15` to the address to try another time.
3. **Six Home layouts, chosen in Settings.** Settings → Start page offers Today first (default), Quiet list, Small tiles, Look first, Letter, Small table, or Blank. The PM picks their own, and sets one for each owner. `?home=1` through `?home=6` previews a layout without saving.
4. **One rule for "could use a look", used everywhere**: Home, the sidebar dots, the Buildings cards and each building page. A building is flagged when:
   - a heat or emergency repair is late, or
   - late repairs reach 4 or 4% of its apartments, whichever is larger, or
   - November spending is over its monthly budget.

   Flags are amber, not red. When every late urgent repair is assigned, the summary says so.
5. **Class C violations with no work order are on the PM's For you today**, with a **Create** button on each. They are listed first. In the sample data these are the Stair B door at LUCAS and the 5E window guard at 1830 Grand Concourse.
6. **The owner Home uses the same layout**, showing only the owner's buildings, decisions and replies.

10. **Inbox holds only things to act on.**
    - **PM:** Approvals, Questions, Certifications.
    - **Owner:** Approvals, Questions.
11. **Activity is its own sidebar entry**, below Compliance, in both portals. It's a read-only record of what happened, so it has no badge and no actions. Owners see "Resident manager" there instead of the resident manager's name.
12. **Certifications are view-only for owners**, under Compliance.
    - The page says S.W. Management files them with HPD.
    - Each item reads "Your PM files by Nov 28" until it's filed, then "Filed".
    - Within two days of the deadline (or past it) and not yet filed, an amber "Not filed yet · due Nov 17" appears with an **Ask your PM** button.
    - The PM's Certifications page, with **Mark certified**, stays as it was.

13. **Every building card shows the owner and the property manager**, in both portals, so neither needs a click to find. The building page header repeats it:
    - **PM:** "Owned by …" with what the owner signs off on.
    - **Owner:** "Managed by Priya Nair · S.W. Management".

14. **Plainer labels for the totals.** The summary row on the Buildings page, and the building heading on Home, say **Your portfolio** for the PM and **Your buildings** for an owner, instead of "All buildings". "Overdue" there now reads "past target", to match Home.
15. **Phone fixes:**
    - Buildings cards no longer run off the right edge.
    - The period buttons read Past month / Past 3 months / Past 6 months and fit on one line.

16. **Certification record, printable and saved as PDF.**
    - **PM:** each item on Certifications has a **Draft record** button before filing and **Record** after.
    - **Owner:** **Download record** appears once an item is filed.
    - **Mark certified** now asks for HPD's confirmation number and whether the invoice and photos were attached.
    - **The record is one letter-size page:** the building, owner and managing agent; the violation; the dates in order; the repair, with work order, who did it, cost and invoice; the filing, with who filed it, HPD's confirmation number and when it should close; and what was attached.
    - **To save it,** use "Print or save as PDF", then "Save as PDF". The file name is filled in.
    - **Sample data:** a filed sample (Apt 9B at LUCAS, radiator valve) gives owners one to open.
17. **Repair speed numbers say what they mean.**
    - **Top line:** "In short" gives the overall read and the one thing to watch.
    - **Each card:** a verdict (fast, keeping up, past target…) and why.
    - **The 6.8-day line** is described as what it is: the point where tenant satisfaction starts to drop in Property Meld's data. It is not an average.

18. **Open repairs by priority (PM)** replaces the priority × age grid.
    - **Bars:** one per priority. Length shows how many are open; amber shows how many are past target.
    - **Right-hand text:** "9 of 29 past target · oldest open 26 days".
    - **Filtering:** clicking a bar lists just that priority, and "Past target only" narrows the list.

19. **Spending says what its numbers mean**, the same way as Repair speed: an "In short" line, then four cards, each with a verdict and the reason.
    - **Overview:**
      - **November so far** against budget and how much of the month has passed.
      - **Last 30 days** against a usual month, naming the category behind any difference.
      - **Average cost per job** against the typical $235–$250.
      - **The five biggest jobs**, and how much of the month they make up.
    - **Vendors:**
      - **12-month vendor spend**, as a share of all repair spending.
      - **Last 30 days** of vendor invoices against a usual month.
      - **Approved but not yet invoiced.**
      - **Insurance to chase**, by vendor name. The "In short" line names expired insurance and any vendor whose work comes back more than the 10% target.

## Spending lab

`spending-lab.html` tries three versions of the PM's Spending page in a separate page; v6's own Spending tab is unchanged. Switch versions with the bar at the top (or `?v=A`, `?v=B`, `?v=C`). Every figure traces back to work orders.

- **A · Budget ledger:** each building's budget, spent so far, expected rest of month, forecast and gap, plus quotes approved but not yet billed. Open a row to see where the money went by category, the biggest work orders with invoices, and the open work still to come. From there: **Explain to owner** (a message with the numbers filled in) or **Change budget**.
- **B · Cost review queue:** only the work orders whose cost needs a second look, each with the reason and a decision (cost is fine, hold payment, ask the resident manager). The queue checks for:
  - approvals split to stay under the resident manager's limit
  - a vendor repair in an apartment that came back within 14 days
  - vendor jobs at more than twice the usual vendor price for that kind of work
  - vendors working with expired insurance
- **C · Month-end forecast:** a bar per building showing spent, expected rest of month and the budget line, sorted by how far over. Buildings heading over get Explain, Change budget and "What's still to come".

The forecast is spent so far plus the building's daily spend over the last 60 days times the days left. Within 3% of budget counts as about on budget.

## Definitions

- **On time**: closed within the priority's target (heat 12h, emergency 24h, urgent 7d, routine 14d).
- **Late**: open and past that target.
