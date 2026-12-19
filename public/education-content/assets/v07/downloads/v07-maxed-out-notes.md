# Video 07 (Masterclass L6) — "How To Manage Sales & Marketing (Assets Only)" — MAXED-OUT NOTES

_Masterclass Library Post `2199817919` · Format: Assets Only (No Video) · Extracted Dec 19, 2026_

---

## 0. Source Assets & Direct Links

1. **Agency Growth Team Dashboard Template** (Google Sheets)
   - **Direct Link:** https://docs.google.com/spreadsheets/d/16CEU7DrYxxOWvJLDD-6m_r9lfMwnCE5TWNrvhpkb910/edit
   - **Tab(s):** `H2 2026 Dashboard First Touch` (2,141 rows × 118 columns; active dashboard grid in `A1:X60`)
   - **Purpose:** Weekly/monthly pacing-to-goal operating dashboard for the entire Growth org — split side-by-side into **Marketing (First Touch)**, **New Business Sales**, **Portfolio Business Sales (Cross-Sell & Upsell)**, and **All Sales Rollup**.

2. **OTE Template for Agency Sales** (Google Sheets)
   - **Direct Link:** https://docs.google.com/spreadsheets/d/1ot2uKn58zLgTvJL4VoYPtXNVgZLNjFK06gMp_HgUQgA/edit
   - **Tab(s):**
     - `OTE Model for AE` (Account Executive compensation & bookings math)
     - `OTE Model for Head of Sales` (Sales leader compensation & team bookings override math)
   - **Purpose:** Simple, formula-driven On-Target Earnings (OTE) calculator tying Base Salary, Variable Salary, Annual Bookings Goal, Monthly Deal Velocity, ACV, and Commission Rate together.

---

## 1. Asset 1 — Agency Growth Team Dashboard Template

### 1.1 Core Planning Assumptions (Header Row)
- **Live Date Anchor:** `=today()` (Row 2, Col C)
- **New Business ACV Used for 2026 Goal Setting:** **$275,000** (`H2 = 275000`)
- **Cross-Sell & Upsell ACV (from H2 2025):** **$93,706** (`X2 = 93706`)
- **Portfolio Expansion Win Rate:** **61%** (`X3 = 0.61`)

### 1.2 Dashboard Architecture (4 Side-by-Side Operating Views)

Every metric table tracks **6 standardized pacing columns**:
`L12M Avg.` | `L3M Avg.` | `Previous (Month)` | `Current (Month)` | `% to Goal` | `H2 Monthly Goal`
*(Portfolio Business Sales tracks `L3M`, `Previous`, `Current`, `% to Goal`, `Monthly Goal`.)*

#### A. Marketing — First Touch Attribution (Cols B–I)
- **Included Deal Types:** `New Business`, `Returning POC` (RPOC), `Referral` (plus blank catch-all in L12M formula).
- **Attribution Rule:** **First Touch** channel ownership, with each acquisition channel assigned to a **single named DRI (Owner)** so there is zero ambiguity on who owns pipeline, proposals, and bookings per channel.
- **Stage Dates Used:**
  - Pipeline & Proposals: **Proposal Held Date = This Month**
  - Bookings: **Closed Won Date = This Month**

| Owner (DRI) | Marketing Channel (First Touch) | Monthly Pipeline Goal | Monthly Proposals Goal | Monthly Bookings Goal | Implied Proposal→Bookings Close Rate |
|---|---|---:|---:|---:|---:|
| Employee 1 | Paid Media | $1,100,000 | 4 | $400,000 | 36.4% |
| Employee 2 | Events | $550,000 | 2 | $200,000 | 36.4% |
| Employee 3 | Non-Branded Organic Search | $2,750,000 | 10 | $1,000,000 | 36.4% |
| Employee 4 | Branded Organic Search | $825,000 | 3 | $200,000 | 24.2% |
| Employee 5 | Organic Social | $275,000 | 1 | $250,000 | 90.9% |
| Employee 6 | Referral | $550,000 | 2 | $200,000 | 36.4% |
| Employee 7 | Customer | $825,000 | 3 | $275,000 | 33.3% |
| Employee 8 | Outbound | $550,000 | 2 | $137,500 | 25.0% |
| Employee 9 | Unknown | *(broken `#REF!` in template; 1 prop × $275K = $275,000)* | 1 | $150,000 | 54.5% |
| **Total** | **All Marketing Channels** | **$7,700,000** *(28 × $275K)* | **28** | **$2,812,500** | **36.5%** |

- **Key Formula Pattern (Pipeline Goal):** `=I22*$H$2` → Each channel's **Monthly Pipeline Goal** is literally `Monthly Proposals Goal × $275,000 ACV`.
- **Annual Results Table (Rows 43–57):** Tracks `L12M Avg`, `L3M Avg`, and `YTD` Bookings across 11 channels (adds `Email` and `SAS` — Sales-Assisted/Self-Sourced — alongside the 9 monthly channels).

#### B. New Business Sales — AE Pacing (Cols K–Q)
- **Included Deal Types:** `New Biz`, `RPOC`, `Referral Only`
- **Date Anchor:** `Proposal Date` (for pipeline & proposals); `Closed Won Date` (for bookings).
- **Team Structure:** 3 Account Executives (`Employee 1`, `Employee 2`, `Employee 3`) carrying identical quotas:

| Metric | Per-AE Monthly Goal | Total New Biz Monthly Goal (3 AEs) | Annualized (×12) |
|---|---:|---:|---:|
| **Pipeline** | $2,658,333 | **$7,975,000** | $95,700,000 |
| **Proposals** | 10 | **30** | 360 |
| **Bookings** | $1,000,000 | **$3,000,000** | $36,000,000 |

- **Implied AE Close Rate:** $1,000,000 bookings / $2,658,333 pipeline = **37.6%** (approx. 3.6–4 closed deals/mo at $275K ACV, or 5 deals/mo at $200K ACV matching the OTE template).

#### C. Portfolio Business Sales — Cross-Sell & Upsell (Cols S–X)
- **Included Deal Types:** `Cross-Sell` and `Upsell` only.
- **Named Team Structure in Directive's Template:**
  - 4 Client Leaders / Account Directors tracked for activity (`Julia DeNuzzio`, `Alex Ristrom`, `Brian Crews`, `Jesse Seilhan` — no individual monthly quota cells set in template).
  - 3 Quota-Carrying Portfolio/Expansion Sellers (`Stephanie Cannon`, `Robert James`, `Andrew Choco`):

| Metric | Per-Rep Monthly Goal (3 Quota Reps) | Total Portfolio Monthly Goal | Annualized (×12) |
|---|---:|---:|---:|
| **Pipeline** | $374,824 *(4 × $93,706 ACV)* | **$1,124,472** | $13,493,664 |
| **Proposals** | 4 | **12** | 144 |
| **Bookings** | $187,412 *(50% of pipeline)* | **$562,236** | $6,746,832 |

#### D. All Sales Rollup (Cols S–X, Rows 38–57)
Combines New Business + Portfolio Expansion into one executive view:

| Metric | Upsell / Cross-Sell | New Biz / RPOC / Referral | **Total Company Monthly Goal** | **Annualized Goal (×12)** |
|---|---:|---:|---:|---:|
| **Pipeline** | $1,124,472 | $7,975,000 | **$9,099,472** | **$109,193,664** |
| **Proposals** | 12 | 28 | **40** | **480** |
| **Bookings** | $562,236 | $2,812,500 | **$3,374,736** | **$40,496,832** |

### 1.3 Underlying Formula Mechanics (CRM → Sheet Automation)
- Every metric cell uses `IFERROR(SUM(FILTER(...)), 0)` querying two raw CRM export tabs (stripped from the public template, which is why some cells show `#REF!` until you connect your own HubSpot/Salesforce dump tabs):
  - `'Pipeline Report for First Touch'` (Cols: `E` = Deal Amount, `J` = First-Touch Source, `L` = Proposal Held Date, `O` = Deal Type)
  - `'Pipeline Report'` (Cols: `E` = Deal Amount, `N` = Deal Owner, plus Date & Deal Type columns)
- **Rolling Window Logic:**
  - **L12M Avg:** `EOMONTH(date, 0) <= EOMONTH(today, -1)` AND `> EOMONTH(today, -13)`, divided by `12`.
  - **L3M Avg:** `EOMONTH(date, 0) <= EOMONTH(today, -1)` AND `> EOMONTH(today, -4)`, divided by `3`.
  - **Previous Month:** `date >= EOMONTH(today, -2) + 1` AND `<= EOMONTH(today, -1)`.
  - **Current Month:** `EOMONTH(date, 0) = EOMONTH(today, 0)`.
- **Template Cleanup Notes When Cloning:**
  1. Add two data tabs named `Pipeline Report for First Touch` and `Pipeline Report` (from HubSpot/CRM export) and repoint the `#REF!` references to `$C$2` (`=today()`) and your Deal Type / Date columns.
  2. Fix row 16 (`Unknown` channel pipeline goal) to `=I30*$H$2` so `Total Pipeline` sums cleanly without `#REF!`.

---

## 2. Asset 2 — OTE Template for Agency Sales

### 2.1 Tab 1: `OTE Model for AE` (Account Executive)

| Field | Value | Exact Formula | Notes |
|---|---:|---|---|
| **Base Salary** | **$150,000** | `150000` | Fixed annual base |
| **Variable Salary** | **$180,000** | `=C3*F3` | Annual Bookings Goal × Commission Rate |
| **Bookings Goal (Annual)** | **$12,000,000** | `12000000` | $1,000,000/month — matches AE quota in Growth Dashboard |
| **Deals (Per Month)** | **5** | `=(C3/12)/E3` | Monthly Bookings Goal ($1M) ÷ ACV ($200K) |
| **ACV** | **$200,000** | `200000` | Average Contract Value |
| **Commission Rate** | **1.50%** | `0.015` | Flat % of closed-won bookings |
| **Total OTE** | **$330,000** | `=A3+(C3*F3)` | Base + Variable |
| **Base % of OTE** | **45.45%** | `=A3/G3` | Slightly variable-heavy (45/55 split) |
| **Variable % of OTE** | **54.55%** | `=B3/G3` | Rewards high-quota closing performance |

- **Quota-to-OTE Ratio:** $12,000,000 / $330,000 = **36.4x** (agency bookings are high-ACV multi-month retainers, so commission % is 1.5% rather than SaaS's 8–10%).
- **Cost of Sales (AE comp only at 100% attainment):** $330,000 / $12,000,000 = **2.75% of bookings**.

### 2.2 Tab 2: `OTE Model for Head of Sales`

| Field | Value | Exact Formula | Notes |
|---|---:|---|---|
| **Base Salary** | **$200,000** | `200000` | Higher fixed base than AE (+33%) |
| **Variable Salary** | **$108,000** | `=C3*D3` | Team/Target Bookings Goal × Override Rate |
| **Bookings Goal (Annual)** | **$12,000,000** | `12000000` | Baseline quota block (scales if managing 3 AEs = $36M; adjust override % accordingly) |
| **Commission / Override Rate** | **0.90%** | `0.009` | 60% of AE commission rate |
| **Total OTE** | **$308,000** | `=A3+(C3*D3)` | Base + Variable |
| **Base % of OTE** | **64.94%** | `=A3/E3` | More stable 65/35 leadership split |
| **Variable % of OTE** | **35.06%** | `=B3/E3` | Leadership upside tied to team attainment |

- **AE vs. Head of Sales Comp Philosophy:**
  - **AE:** Lower base ($150K), higher upside ($180K variable, 45/55 split), higher OTE ($330K) at 100% attainment — top hunters should be able to out-earn their manager on variable comp.
  - **Head of Sales:** Higher base ($200K) for management stability, 65/35 split, lower commission rate (0.90% override vs 1.50% direct).

---

## 3. Exact Numbers Cheat Sheet

- **New Biz ACV (Dashboard):** $275,000 | **New Biz ACV (OTE Model):** $200,000
- **Upsell / Cross-Sell ACV:** $93,706 | **Expansion Win Rate:** 61%
- **Monthly Proposals Target:** 40 total (28 New Biz / RPOC / Referral + 12 Upsell / Cross-Sell)
- **Monthly Pipeline Target:** $9,099,472 ($7,975,000 New Biz + $1,124,472 Expansion)
- **Monthly Bookings Target:** $3,374,736 ($2,812,500 Marketing-sourced / $3,000,000 AE quota + $562,236 Expansion)
- **Non-Branded Organic Search Share of Marketing Goal:** 10 of 28 proposals (**35.7%**) and $1.0M of $2.8125M bookings (**35.6%**) — #1 channel by a wide margin.
- **AE OTE:** $150K base + $180K variable (1.5% on $12M) = **$330K** (45.45% / 54.55%)
- **Head of Sales OTE:** $200K base + $108K variable (0.9% on $12M) = **$308K** (64.94% / 35.06%)

---

## 4. Brandastic Translation & Action Plan

Scaling Directive's exact Growth Dashboard and OTE math to **Brandastic's retainer reality** ($3,500–$20,000+/mo retainers, avg ~$8,000–$10,000/mo = **$100K–$120K ACV**):

1. **Clone the Growth Team Dashboard with Brandastic's Real ACV ($100K New Biz / $36K Upsell):**
   - Assign **one DRI per channel** across Brandastic's core 6 channels: Non-Branded Organic Search (education/senior living/healthcare SEO), Branded Search, Events/Chambers (Newport Beach & Irvine Chambers), Referrals, Customer/RPOC, and Paid/Outbound.
   - Track the exact 3 weekly leading/lagging metrics in every Thursday Growth meeting: **Proposals Held (count)**, **Pipeline Created ($ = Proposals × ACV)**, and **Closed-Won Bookings ($)** against **L12M Avg, L3M Avg, Previous Month, Current Month, and Monthly Goal**.
   - Separate **New Business (New Biz + RPOC + Referral)** from **Portfolio Expansion (Cross-Sell & Upsell)** so account managers have a dedicated expansion quota instead of hiding behind new logos.

2. **Use the OTE Model Formula for Brandastic Sales Hires:**
   - Plug Brandastic's real annual bookings quota per AE (e.g., **$1.8M–$2.4M/yr** = $150K–$200K/mo = ~1.5–2 retainers/mo at $100K ACV) into the exact same `Base + (Bookings × Commission %)` sheet.
   - Keep the **45/55 to 50/50 split** for quota-carrying AEs (e.g., $80K–$90K base + 4–5% commission on $1.8M–$2.4M = $160K–$200K OTE) and **65/35 split** for a Sales Director / Head of Sales.
   - Never guess commission rates in isolation — always back into `Total OTE ÷ Bookings Goal` so sales comp stays disciplined as a % of new bookings.
