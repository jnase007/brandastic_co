# Agency Academy — Module 4: Finance | Lesson 5: Bottom-Up Financial Model

- **Lesson ID:** `c15-financial-model` (Kajabi `2197748966` | Wistia `nyf3eitx0x`)
- **Mapped `brandastic.co` Slug:** `/education/course-fin-model`
- **Speakers:** Garrett Mehrguth (CEO, Directive Consulting) & Sean Dooley (VP of Finance, Directive Consulting)
- **Duration:** `61:57` | **Transcript:** `11,689` words (`1,246` segments)
- **Companion Download:** `/education-content/files/Copy_of_Growth_Financial_Model_MBA_.xlsx` (Full Bottom-Up Multi-Year Financial Model)

---

## 1. Executive Summary & Garrett's Two-Model Forecasting Philosophy

Garrett ran Directive's own books early on (accrual basis from Day 1—he recommends filing taxes on an **accrual basis** for agencies to minimize liability—using Xero/QuickBooks paired with **Fathom** for scenario modeling like *"how much must I raise prices to lift gross margin to 58%?"*), serving as de facto CFO from **$6M to $17M** before hiring VP of Finance Sean Dooley and scaling to **$24M–$30M** on **NetSuite**.

### The Secret: Run TWO Financial Models, Never One
Traditional finance teams build forecasts purely by extrapolating history (e.g., *"you grew 2% for 3 years, so I'll forecast 2%"*). That produces high accuracy—but kills ambition and teaches teams that historical mediocrity is acceptable. Directive solves this by maintaining **two separate models**:

| Model | Audience | Purpose & Logic |
| :--- | :--- | :--- |
| **1. Baseline Model** | **Partners, Finance, Banks & M&A Lenders ONLY** | Historical run-rate forecast with **~95% confidence**. Used for cash protection (Rule #1 of cash management: **never miss payroll**), tax planning (e.g., anticipating October tax bills), debt covenants, and M&A pro formas. Accurate without sandbagging. |
| **2. Growth Model** | **Executive Team, Directors & Business Unit Leaders** | Built collaboratively from leaders' OKRs and **conditional logic ("if this, then that")**—e.g., *"if Growth lifts MQL→SQL by 25%, what happens to bookings and capacity?"* Uses **micro-stretch** targets (ambitious yet attainable; if nobody hits forecast for 2–3 periods straight, the stretch is too extreme). |

### Operating Cadence
- **Trimesters (4-Month Periods):** Directive operates on trimesters rather than public-company quarters so executives have enough runway to build deeper solutions.
- **5-Business-Day Month-End Close:** Model is updated every month immediately after the 5-day close. Sean flags leadership only on **material variance triggers of 10%–20%** (depending on context).
- **Giving Leaders Runway:** Garrett gives new executives **two full periods** (~**6–8 months** on trimesters; 6 months on quarters) to prove they can move the forecast—after an initial ~3-month grace period where inherited churn belongs to the prior leader—and evaluates **Year-over-Year (YoY)** rather than period-over-period to neutralize seasonality.

---

## 2. PE-Grade Model Formatting & Bottom-Up Architecture

Sean Dooley designed the template using Private Equity modeling standards so any executive or acquirer can audit it immediately:

### Standard Color-Coding Legend (`Index` Tab)
- **Gold Text:** Actuals pasted directly from QuickBooks / NetSuite
- **Blue Text:** Hardcoded inputs & driver assumptions (the primary levers you edit)
- **Green Text:** Cross-sheet links pulling from another tab
- **Black Text:** Same-sheet formulas
- **Red Text:** Manual overrides (breaking a formula to adjust a run rate)

### End-to-End Bottom-Up Data Flow
Everything in the workbook is dynamically interconnected—adding **one new sale** or **one new FTE** cascades automatically across every future run rate:

1. **`New Biz Sales` (Funnel by Product, Not Client):**
   - Starts from Strategy Calls / SQLs → Proposals → Closed-Won Deals using historical CRM (Salesforce) stage conversion rates, and reverse-engineers required top-of-funnel form fills for Marketing (e.g., 198 product SQLs = ~850 form fills).
   - **Critical CRM Rule:** Enrich every Salesforce Opportunity with **Products (Service Lines)**—Paid Media, SEO, Creative, Video—so you forecast on a **product count basis**, not client count (one client can buy 3 services).
   - Multiplies Closed Deals × **AOV** (with go-forward price-increase assumptions, e.g., +5% after 15 months) to output **New Biz Bookings**.
2. **`Portfolio Sales` (Existing Client Expansion):**
   - Separated completely from New Biz (distinct comp plans, distinct forecasting)—tracks upsells, cross-sells, and referrals with separate AOVs allocated by service line.
3. **`Retention` (Bookings → GAAP Monthly Revenue):**
   - Takes prior-month recurring revenue base, applies churn, and converts annual bookings into **GAAP monthly accrual revenue** (e.g., a **$120,000 annual contract = $10,000/month** GAAP revenue).
4. **`Revenue` → `Capacity` (Hours & Just-in-Time Hiring Triggers):**
   - Converts forecasted service-line GAAP revenue into required **delivery hours** (e.g., `$1M revenue / $100 hourly rate = 10,000 hours`), which feeds automated FTE hiring triggers for Strategists, Specialists, and Associate Directors.
   - **FTE vs. Contractor Split:** Configurable per service line (e.g., Paid Media = **99% FTE / 1% contractor**; Video = **50% FTE / 50% contractor**).
   - **Senior/Leadership Roles:** Added manually as discrete incremental hires (e.g., +1 Director of Paid Media in Jan 2024) rather than formula triggers.
   - **Just-in-Time Talent Pipeline:** Aligns sales cycle length + recruiting pipeline + L&D graduation so new strategists come off onboarding exactly as new clients sign.
5. **`Headcount` & `Expenses`:**
   - **`Headcount` Tab:** Combines existing department payroll run rate + incremental hires from `Capacity` × average role salary + merit increases + all payroll-linked variable costs (payroll taxes, benefits, employer 401k match, bonuses, commissions).
   - **`Expenses` Tab:** Models all non-headcount spend (contractors, software, marketing, T&E [hotel/transport/meals], office, bank/CC fees, insurance) as `% of revenue` or `% of headcount`.
6. **`IS Pro Forma`, `Ops Departments` (COGS) & `OpEx Departments`:**
   - Consolidates QBO/NetSuite actuals (Gold) with all forecasted tabs into a full GAAP Income Statement and department-level P&Ls.
7. **`Summary`, `% of Revenue` & `Slides`:**
   - **`Summary`:** Exec-friendly simplified P&L.
   - **`% of Revenue`:** Converts every summary line into `% of revenue` over a 5-year horizon so the Head of Finance can spot unnatural trend spikes/dips (e.g., gross margin oscillating 90% → 88% → 90% → 76%) and validate capital allocation against bucket targets (e.g., Finance at ~2% of revenue).
   - **`Slides`:** Pre-built, copy-paste-ready charts and tables formatted for monthly finance decks and trimester board offsites.

---

## 3. Cash Forecasting, Department P&Ls & M&A Valuation Impact

### Bridging GAAP EBITDA to Cash (Working Capital)
The template intentionally omits a generic cash tab because working capital is unique to every agency, but Sean gives the exact build formula:
1. Start with **GAAP EBITDA**.
2. Adjust for **non-P&L cash items** (leases, owner distributions, debt principal payments, quarterly commission payouts, tax bills).
3. Adjust for **Working Capital Timing:** Example—a **$120,000 annual software license** paid upfront in February hits the GAAP P&L at **$10,000/month**. In your cash forecast, deduct **−$110,000 in February** (on top of the $10K already in P&L = −$120K total cash out) and **add back +$10,000 in each of the other 11 months**.

### Department-Level P&Ls & Overhead Allocation Rule
- **Track Department P&Ls from Day 1—Regardless of Agency Size:** Even at 1/10th the scale, if you offer both Paid Media and SEO, you must know which service line generates cash and which drains cash (and whether a tiny $12K–$20K/mo unit is silently burning $300K–$500K of executive focus).
- **Allocate Back-Office OpEx by `% of Revenue`—NEVER by Headcount:** Garrett and Sean tested both and unanimously recommend allocating shared admin/back-office overhead across service lines strictly by **% of revenue**, allowing you to see each service line's true standalone EBITDA and hypothetical spin-off valuation.

### Why a Clean Financial Model Directly Raises Your M&A Exit Multiple
- Having reviewed **~25 agencies in M&A diligence** (taking **3 to LOI**), Sean notes that **maybe 3 of 25** had even a basic 12-month forecast—and almost none had a multi-year strategic model.
- **Clean Chart of Accounts First:** Bad COA = bad data = slow close = worthless model (fixing Directive's COA was Sean's very first move).
- **Valuation Impact:** Without a credible, bottom-up financial model, an acquirer must invent their own conservative assumptions based solely on historicals, driving down your purchase price. A defensible model increases buyer confidence and anchors the seller's valuation higher.

---

## 4. Curated Visual Slide Map (`public/education-content/assets/c15/`)

| Slide | File | Timestamp | Visual Content Verified |
| :---: | :--- | :--- | :--- |
| 01 | `01-garrett-intro-financial-model.webp` | `00:12` | Garrett Mehrguth intro on Bottom-Up Financial Modeling & Two-Model strategy |
| 02 | `02-garrett-financial-model-index-notes.webp` | `04:23` | Financial Model Index tab, color-coding legend & flowchart architecture |
| 03 | `03-garrett-financial-model-percent-of-revenue.webp` | `05:39` | Garrett walkthrough of % of Revenue capital allocation buckets |
| 04 | `04-sean-dooley-index-tab-and-model-architecture.webp` | `16:15` | Sean Dooley walkthrough of PE color coding & bottom-up tab flow |
| 05 | `05-sean-dooley-charts-revenue-growth-forecast.webp` | `19:47` | Slides tab — multi-period revenue growth forecast charts |
| 06 | `06-sean-dooley-charts-service-line-gross-profit.webp` | `20:30` | Slides tab — service-line gross profit & margin charts |
| 07 | `07-sean-dooley-summary-pnl-multi-year.webp` | `20:50` | Summary tab — multi-year executive P&L roll-up |
| 08 | `08-sean-dooley-percent-of-revenue-benchmarks.webp` | `23:36` | % of Revenue tab — 5-year margin & spend trend validation |
| 09 | `09-sean-dooley-headcount-and-payroll-drivers.webp` | `25:04` | Headcount tab — base payroll run rates, incremental hires & variable payroll costs |
| 10 | `10-sean-dooley-new-biz-sales-bookings-model.webp` | `28:00` | New Biz Sales tab — product-level sales funnel & bookings build |
| 11 | `11-sean-dooley-new-biz-ramp-and-quota-assumptions.webp` | `29:05` | New Biz Sales / Capacity — AOV, conversion & hourly capacity drivers |
| 12 | `12-fireside-qa-garrett-and-sean-dooley.webp` | `34:33` | Fireside Q&A: Garrett Mehrguth & Sean Dooley on Baseline vs. Growth, Dept P&Ls & M&A |

---

## Brandastic Action Plan & Takeaways

1. Keep a simple baseline vs growth forecast: Baseline is the ~95% confidence cash/tax/lender view. Growth is the OKR-driven stretch model for Justin and delivery leads.
2. Update actuals after monthly close: Paste gold-text actuals after the close, keep blue-text drivers editable, and only flag 10–20% material variance.
3. Don't build complexity we won't maintain: Use the hosted Growth Financial Model tabs we will actually update — Index, Summary, % of Revenue, New Biz, Headcount — and skip unused acquisition scenarios.
4. Forecast on service-line / product count, not client count: One Brandastic client can buy SEO, Paid Media, and Web. Capacity hours and hiring triggers should follow the service line.
5. Allocate shared overhead by % of revenue: Department P&Ls only tell the truth if back-office cost is spread by revenue share, so a small unit cannot hide a cash drain.
