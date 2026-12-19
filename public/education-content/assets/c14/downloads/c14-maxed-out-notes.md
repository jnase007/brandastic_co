# Agency Academy — Module 4: Finance | Lesson 4: Financial KPIs & Executive Dashboard

- **Lesson ID:** `c14-financial-kpis` (Kajabi `2197748965` | Wistia `qlf0y30g9a`)
- **Mapped `brandastic.co` Slug:** `/education/course-fin-kpis`
- **Speakers:** Garrett Mehrguth (CEO, Directive Consulting) & Sean Dooley (VP of Finance, Directive Consulting)
- **Duration:** `55:21` | **Transcript:** `10,345` words (`1,137` segments)
- **Companion Download:** `/education-content/files/Copy_of_Executive_Dashboard_2023_MBA_.xlsx` (Google Sheets / Excel — Summary Dashboard + Detail Tab)

---

## 1. Executive Summary & Garrett's "Anti-Dashboard" Philosophy

Garrett opens with a contrarian thesis: **most agency dashboards fail.** Having evaluated **25 agencies in the prior 12 months**, Garrett and Sean found **zero** that were genuinely good at finance and only **one** that was average—yet almost all of them had fancy dashboards (Klipfolio, Power BI, Tableau).

Why do dashboards fail?
1. **Analysis as a Coping Mechanism:** Founders hide behind data and endless charts instead of making hard decisions or having uncomfortable conversations.
2. **Dashboard Bloat ("Baseball Stats"):** Everyone asks to add one more custom metric until the sheet loses focus, requires half a day of manual analyst prep, and nobody reads it. Directive previously calculated retention **seven different ways** before stripping it down to one clean system.
3. **Disconnected Visualization vs. Raw Data:** BI tools like Klipfolio show pretty graphs with no one-click path to the underlying numbers, while raw financial models overwhelm non-finance leaders.
4. **Stale Monthly Decks:** Sending a 15-graph KPI appendix in Week 3 of the following month (after 1 week of close + 1 week of deck prep) makes the numbers useless because leadership already knows what happened.

**The Directive Solution:**
- **One single Executive Dashboard** in Google Sheets / Excel (zero software cost, zero learning curve) with **two tabs**: a **Stoplight Summary Tab** (Red / Yellow / Green) and a **Detail Tab** one click away showing the exact trimester numbers and links to source P&Ls/models.
- **Stoplight Conditional Formatting:** Green = `<5%` variance from goal; Yellow = `<15%` variance; Red = `≥15%` variance.
- **Real-Time Rolling Updates:** Updated every Friday as each data stream becomes available (e.g., April sales bookings are posted May 1 instead of waiting 3 weeks for month-end close).
- **Iron-Fist Governance:** The CEO controls what goes on the dashboard—only metrics universally valuable to the entire executive and leadership team make the cut.

---

## 2. The Four-Pillar Executive Dashboard Framework

The Executive Dashboard organizes the entire agency into **four core categories**: **Growth**, **Retention**, **Financials**, and **Operations**.

### Pillar 1: Growth (Sales Bookings & Marketing Funnel)
Tracks contracted bookings attainment (goal = **100%** of target) across three revenue streams plus sales pods and funnel efficiency:
- **Contracted Bookings Subgroups:**
  1. New Biz — North America
  2. New Biz — International
  3. Portfolio / Client Partnerships (Existing Client Upsells & Expansion)
  4. Company-Wide Weighted Average
- **Sales Pod Scoreboard:** Directive structures sales into **4 pods** (3 North America + 1 International, pairing AEs with SMEs/subject-matter experts). Posting pod attainment side-by-side creates healthy competitive energy.
- **Sales Funnel Efficiency KPIs (Trailing 3-Month Basis):**
  - **Intro Call-to-Closed-Won Rate:** Target **7%** (Sean & Garrett highlight this as one of the highest-leverage agency metrics: lifting intro-to-close from **5% → 7%** produces **+40% more closed deals** with the exact same top-of-funnel volume). Ties directly to Garrett's **"Operation Bathwater"** principle—strip out unqualified waste without throwing out the baby.
  - **Proposal Close Rate:** Target **30%** (trailing 3-month basis).
- **Unit Economics (LTV:CAC):**
  - **Target Ratio:** **3.0x** (industry standard; e.g., $180K LTV paired with $60K CAC).
  - **LTV Formula:** `LTV = (Average Order Value [AOV] × Gross Margin %) / Churn Rate` *(Ensure AOV and Churn Rate use the exact same time period—both monthly or both annual.)*
  - **CAC Formula:** Total Sales & Marketing spend (including all sales/marketing headcount) divided by new customers acquired. Because LTV moves slowly (driven by TTM churn and gross margin), **CAC is the primary lever** leadership can dial up or down via marketing spend.

### Pillar 2: Retention (Bookings vs. Contracts vs. Monthly Revenue)
Garrett calls retention **the single hardest and most important KPI** once an agency crosses **$10M in revenue**. Directive tracks retention on **two distinct layers**:

1. **Contract & Bookings Retention (Annual Renewal & Opt-Out Windows):**
   - **Always track by Contract AND Bookings Dollars—never by Client Logo alone.** If a client buys both Paid Media and SEO and cancels SEO, logo-level retention hides the churn; contract-level retention catches it immediately. Bookings retention ensures you see the true dollar impact (e.g., retaining 65% of $1.2M up for renewal).
   - **Annual Contract Renewal Rate Goal:** **65%** (both contract count and bookings dollars).
   - **Average Customer Life Shortcut:** `Average Customer Life (Years) = 1 / Annual Churn Rate`
     - 65% renewal = 35% churn → `1 / 0.35 = 2.85 years` average client lifespan.
     - 50% renewal = 50% churn → `1 / 0.50 = 2.00 years` average client lifespan.
   - **Opt-Out Retained Rate Goal:** **80%** (for 12-month contracts with a 90-day / Month-3 opt-out clause). Losing a client at Month 12 may simply be a client CFO budget cut or in-housing; losing a client at Month 3 signals a **severe operational/delivery failure**—which is why the opt-out target is higher (80% vs. 65%).

2. **Monthly Recurring Revenue (MRR) Retention by Service Line:**
   - **Target:** **96% monthly revenue retention** (pushing toward **98%**). Garrett notes that premier agency M&A exits like **Tinuiti** and **Power Digital** hover at **96%–98%** monthly revenue retention, making this the benchmark investors scrutinize most.
   - **Formula (Strictly Existing Base, Excluding New Business):** `Monthly Revenue Retention = 1 − (Current Month Churned Recurring Revenue / Prior Month Actual Recurring Revenue)`
   - Tracked across recurring service lines (Directive has 3 recurring offerings and 3 project-based offerings).

### Pillar 3: Financials (Margins, EBITDA Strategy, Rev/FTE & Cost Buckets)
- **Gross Margin Target:** **50%–60%** (50%–65% range; 50%–60% is the healthiest steady state).
- **Trailing 12-Month (TTM) Revenue per Full-Time Employee (FTE):**
  - **Formula:** `TTM Revenue / Total FTE Headcount`
  - **Elite Benchmark:** **$200,000 per FTE** (signals strong pricing, efficient delivery teams, and high value realization).
- **Garrett's EBITDA Strategy & Hot Takes:**
  - Agencies are valued strictly on a **multiple of EBITDA** (unlike SaaS ARR multiples).
  - **PE Platform Company Threshold:** Generally requires **$5M in EBITDA** to be acquired as a platform company that acquires others. Focusing prematurely on EBITDA at $5M top-line revenue is "putting the cart before the horse"—you cannot manufacture $5M EBITDA without the top-line scale to support it.
  - **Taxes & Growth Mode:** High EBITDA = high tax bills ("No EBITDA, no taxes"). Once an agency holds **1.5 to 2 months of payroll in cash**, Garrett recommends running in **Growth Mode at ~5% EBITDA** (as Directive did for ~10 years), holding Gross Margin steady and reinvesting excess cash flow into Sales & Marketing to compound top-line growth (Directive grew **56% YoY** while still generating healthy EBITDA; optimizing purely for EBITDA would have slowed growth to ~30%).
  - **Exit Mode:** Only pivot to maximum EBITDA when planning to sell within **24 months** (buyers want **trailing 24 months** of strong EBITDA) or when accumulating cash for M&A.
- **Garrett's 6 Cost Buckets (% of Revenue):**
  Group the entire Chart of Accounts into 6 executive spend buckets so you can intentionally "design" your EBITDA:

  | Cost Bucket | Target % of Revenue | Strategic Guidance |
  | :--- | :---: | :--- |
  | **Operations (COGS)** | **40%–50%** | Inverse of your 50%–60% Gross Margin target |
  | **Sales** | **10%** | Primary growth reinvestment lever |
  | **Marketing** | **10%** | Primary growth reinvestment lever |
  | **General / Admin Overhead** | **4%** | Keep fixed overhead tight as revenue scales |
  | **Finance & Accounting** | **2%–3% max** | Target 2%; do not exceed 3% of revenue |
  | **People Ops & Recruiting** | **~3%–5%** | **#1 hire past $1M revenue = a full-time in-house recruiter** (stop relying on inbound applicants) |

### Pillar 4: Operations (Utilization & North Star Metrics)
- **Billable Utilization Rate Target:** **80%** across business units (benchmarked against VaynerMedia and major agencies; 75%–85% range depending on deliverable type). Setting it at 90%–100% burns out staff; setting it at 60%–70% creates bloated admin and forces unnecessary hiring.
- **North Star Metric (NSM) Attainment:**
  - **Target:** **100%** (tracked primarily on recurring channels like Paid Media & SEO).
  - At kickoff, both agency and client explicitly agree on **one singular, revenue-connected KPI** that defines success—aligning directly with the client champion's internal OKRs, reputation, and career progression.

---

## 3. Fireside Q&A: Rollout, Governance & Financial Education

- **Directive's Finance Org at ~$27M–$30M Scale:** Sean Dooley (VP of Finance) oversees 3 direct reports: Director of Finance (nearshored in **Mexico City** for senior talent within budget), Accounting Manager (month-end close + CPA tax coordination), and Treasurer (banking, AR/AP, cash management). Directive migrated from QuickBooks to **NetSuite**.
- **Access & Guardrails:** Give view access to all Executive Team members and Department Heads, paired with Sean's Friday context email. **Never share raw financial dashboards with specialists/middle managers without an all-hands education session**—untrained staff will misinterpret a one-month dip from a single client churn as impending layoffs.
- **Finance as Educator & Business Partner:** Sean meets monthly with every department head to review their department P&L alongside the dashboard ("no stupid questions—whether you got an A or an F in finance"), turning static numbers into live scenario modeling (pricing changes, new hires, new service launches).

---

## 4. Curated Visual Slide Map (`public/education-content/assets/c14/`)

| Slide | File | Timestamp | Visual Content Verified |
| :---: | :--- | :--- | :--- |
| 01 | `01-garrett-intro-financial-kpis.webp` | `00:12` | Garrett Mehrguth intro on Financial KPIs & why dashboards fail |
| 02 | `02-march-2023-growth-kpis-scorecard.webp` | `02:56` | March 2023 Growth KPIs scorecard (New Biz NA/Int'l, Portfolio, Pods, Funnel, LTV:CAC) |
| 03 | `03-retention-kpis-renewals-and-net-retention.webp` | `08:31` | Retention KPIs (Contract/Bookings Renewals 65%, Opt-Outs 80%, Dept MRR 96%) |
| 04 | `04-financials-kpis-gross-margin-ebitda-dept-pct.webp` | `11:25` | Financials KPIs (Gross Margin, EBITDA, TTM Rev/FTE $200K, 6 Spend Buckets) |
| 05 | `05-operations-kpis-utilization-and-nsm.webp` | `18:12` | Operations KPIs (80% Utilization & North Star Metric attainment) |
| 06 | `06-garrett-full-kpi-tracking-tabs-overview.webp` | `03:25` | Full Executive Dashboard & Detail Tab formula structure overview |
| 07 | `07-sean-dooley-executive-dashboard-march-2023.webp` | `21:23` | Sean Dooley walkthrough of the March 2023 Stoplight Summary Tab |
| 08 | `08-sean-dooley-financials-and-operations-summary.webp` | `30:03` | Sean Dooley Financials & Operations summary stoplight metrics |
| 09 | `09-sean-dooley-financials-monthly-detail.webp` | `35:57` | Sean Dooley Detail Tab — monthly financial actuals vs. goals |
| 10 | `10-sean-dooley-growth-monthly-bookings-and-pods.webp` | `23:18` | Sean Dooley Detail Tab — Growth bookings, 4 Sales Pods & T3M funnel |
| 11 | `11-sean-dooley-retention-renewals-and-opt-outs.webp` | `26:25` | Sean Dooley Detail Tab — Contract vs. Bookings Renewals & Opt-Outs |
| 12 | `12-sean-dooley-service-line-retention-rates.webp` | `28:42` | Sean Dooley Detail Tab — Monthly Revenue Retention by service line |
| 13 | `13-sean-dooley-financials-cash-and-margin-detail.webp` | `33:02` | Sean Dooley Detail Tab — Gross Profit, EBITDA, Cash & TTM Rev/FTE |
| 14 | `14-fireside-qa-garrett-and-sean-dooley.webp` | `36:55` | Fireside Q&A: Garrett Mehrguth & Sean Dooley on dashboard adoption & governance |

---

## Brandastic Action Plan & Takeaways

1. Keep one Executive Dashboard, not a BI stack: Use the hosted Google Sheet / Excel with Growth, Retention, Financials, and Operations, Previous · Current · Goal columns, and a Detail tab one click away.
2. Start Brandastic's scoreboard simple: Track new logos / mo, net retainers, gross margin %, utilization, red accounts, and proposal close % in the 20–40% band already on this page.
3. Use stoplight variance, not vanity charts: Green = <5% from goal, Yellow = <15%, Red = ≥15%, and update the sheet every Friday as each data stream lands.
4. Track retention by contract and bookings dollars: Logo-only retention hides a cancelled SEO line on a Paid Media + SEO client. Pair 65% annual renewal with 80% opt-out retained and 96% monthly revenue retention.
5. Hold utilization near 80% and Finance at 2–3% of revenue: 90–100% utilization burns people out; Finance/Accounting above 3% of revenue fights the EBITDA plan.
