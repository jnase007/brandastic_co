import { cn } from '../lib/utils'
import { money } from '../lib/scenarioClients'
import {
  QBO_ACCOUNTS_RECEIVABLE,
  QBO_AR_OVERDUE,
  QBO_BANK_ACCOUNTS,
  QBO_BURN,
  QBO_CREDIT_CARDS,
  QBO_DEBTS,
  QBO_IMPLIED_COST,
  QBO_INVOICING_MONTHS,
  QBO_JUL_NOV_OTHER_MONTHLY,
  QBO_LINE_OF_CREDIT,
  QBO_NET_BANK_CASH,
  QBO_OTHER_MONTHLY,
  QBO_PNL_BLOCKED_NOTE,
  QBO_POSITIVE_BANK_CASH,
  QBO_ROSTER_ANNUAL,
  QBO_ROSTER_MONTHLY,
  QBO_ROSTER_PAYING_CLIENTS,
  QBO_SEP_NOV_TOTAL_SALES,
  QBO_SNAPSHOT_LABEL,
  QBO_YTD_AVG_INVOICING,
  QBO_YTD_INVOICING,
} from '../lib/qboSnapshot'

function SourceLabel() {
  return (
    <p className="text-xs font-semibold uppercase tracking-wide text-[#1644ED]">{QBO_SNAPSHOT_LABEL}</p>
  )
}

function KpiCard({ label, value, detail, tone = 'neutral' }) {
  return (
    <div
      className={cn(
        'rounded-2xl border bg-white px-4 py-4 shadow-sm',
        tone === 'negative' && 'border-red-200',
        tone === 'positive' && 'border-emerald-200',
      )}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p
        className={cn(
          'mt-2 text-3xl font-bold tabular-nums',
          tone === 'negative' ? 'text-red-600' : tone === 'positive' ? 'text-emerald-700' : 'text-slate-900',
        )}
      >
        {value}
      </p>
      {detail ? <p className="mt-2 text-sm text-slate-600">{detail}</p> : null}
    </div>
  )
}

export function ScenarioQboCashStrip() {
  return (
    <section className="mt-6">
      <SourceLabel />
      <h2 className="mt-1 text-lg font-semibold text-slate-900">Real cash and balance sheet</h2>
      <p className="mt-1 text-sm text-slate-500">Verified QuickBooks Online balances for judging cash cushion against debt.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          label="Positive Bank Cash"
          value={money(QBO_POSITIVE_BANK_CASH)}
          detail="Operating Checking $99,634 · WF Checking $24,375 · WF SBA 2 $10,715 · PayPal $5,605 · WF Savings $3,580"
          tone="positive"
        />
        <KpiCard
          label="Brandastic Line of Credit"
          value={money(QBO_LINE_OF_CREDIT)}
          detail="Drawn balance on the Brandastic line of credit"
          tone="negative"
        />
        <KpiCard
          label="Net Bank Cash after LOC"
          value={money(QBO_NET_BANK_CASH)}
          detail="Positive bank cash minus the line of credit"
        />
        <KpiCard
          label="Accounts Receivable"
          value={money(QBO_ACCOUNTS_RECEIVABLE)}
          detail={`${money(QBO_AR_OVERDUE)} overdue`}
        />
        <KpiCard
          label="Credit Card Balances"
          value={money(QBO_CREDIT_CARDS)}
          detail="Open credit card balances"
          tone="negative"
        />
      </div>
      <div className="mt-3 overflow-auto rounded-xl border bg-white">
        <table className="min-w-full text-sm">
          <caption className="border-b bg-slate-50 px-4 py-2 text-left text-sm font-semibold text-slate-900">
            Positive bank cash by account · {QBO_SNAPSHOT_LABEL}
          </caption>
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-2">Bank account</th>
              <th className="px-4 py-2 text-right">Balance</th>
            </tr>
          </thead>
          <tbody>
            {QBO_BANK_ACCOUNTS.map((row) => (
              <tr key={row.name} className="border-t">
                <td className="px-4 py-2">{row.name}</td>
                <td className="px-4 py-2 text-right tabular-nums">{money(row.amount)}</td>
              </tr>
            ))}
            <tr className="border-t font-semibold">
              <td className="px-4 py-2">Positive Bank Cash total</td>
              <td className="px-4 py-2 text-right tabular-nums">{money(QBO_POSITIVE_BANK_CASH)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function ScenarioQboInvoicingCompare({ rosterMonthly = QBO_ROSTER_MONTHLY, payingClients = QBO_ROSTER_PAYING_CLIENTS }) {
  const roster = Number.isFinite(Number(rosterMonthly)) ? Number(rosterMonthly) : QBO_ROSTER_MONTHLY
  const bars = [
    { key: 'roster', label: 'Brand Care roster', amount: roster, tone: 'roster' },
    ...QBO_INVOICING_MONTHS.map((row) => ({ ...row, tone: 'qbo' })),
    { key: 'ytd', label: '2026 YTD avg', amount: QBO_YTD_AVG_INVOICING, tone: 'avg' },
  ]
  const maxAmount = Math.max(...bars.map((row) => row.amount), 1)
  const gap = QBO_YTD_AVG_INVOICING - roster

  return (
    <section className="mt-6 rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
      <SourceLabel />
      <h2 className="mt-1 text-lg font-semibold text-slate-900">Actual QBO invoicing vs Brand Care roster</h2>
      <p className="mt-1 text-sm text-slate-500">
        Roster baseline is allocated hours times each client’s billable rate. QBO bars are actual monthly invoicing.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <KpiCard
          label="Brand Care roster baseline"
          value={`${money(roster)}/mo`}
          detail={`${payingClients} paying clients · ${money(roster * 12)}/yr`}
        />
        <KpiCard
          label="2026 YTD avg invoicing"
          value={`${money(QBO_YTD_AVG_INVOICING)}/mo`}
          detail={`${money(QBO_YTD_INVOICING)} YTD`}
        />
        <KpiCard
          label="Invoicing gap vs roster"
          value={`${money(gap)}/mo`}
          detail="YTD avg invoicing minus Brand Care roster baseline"
          tone={gap > 0 ? 'positive' : 'neutral'}
        />
      </div>
      <div className="mt-6">
        <p className="text-sm font-semibold text-slate-900">Monthly invoicing comparison</p>
        <p className="text-xs text-slate-500">Each bar is labeled with the source month and dollar amount.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {bars.map((row) => {
            const height = Math.max(12, Math.round((row.amount / maxAmount) * 140))
            return (
              <div key={row.key} className="flex min-w-0 flex-col items-center">
                <p className="text-center text-xs font-semibold tabular-nums text-slate-900">{money(row.amount)}</p>
                <div className="mt-2 flex h-36 w-full items-end justify-center">
                  <div
                    className={cn(
                      'w-full max-w-[3.5rem] rounded-t-md',
                      row.tone === 'roster' ? 'bg-slate-500' : row.tone === 'avg' ? 'bg-emerald-600' : 'bg-[#1644ED]',
                    )}
                    style={{ height }}
                    title={`${row.label}: ${money(row.amount)}`}
                  />
                </div>
                <p className="mt-2 text-center text-xs font-medium text-slate-700">{row.label}</p>
              </div>
            )
          })}
        </div>
      </div>
      <p className="mt-4 text-sm text-slate-600">
        About {money(gap)}/mo above the current Brand Care roster baseline comes from extra or non-roster billing, including Omri Nave $8,000 in Dec, Paragon $3,500–$3,850, Trico $1,542, and CalOps billing $21K–$23.1K vs the $18K roster amount.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <KpiCard
          label="QBO Sep–Nov avg above Brand Care roster"
          value={`${money(Number(String(QBO_OTHER_MONTHLY).replace(/,/g, '')))}/mo`}
          detail={`Sep–Nov avg total sales ${money(QBO_SEP_NOV_TOTAL_SALES)}/mo minus roster ${money(QBO_ROSTER_MONTHLY)}/mo. Jul–Nov avg was +${money(QBO_JUL_NOV_OTHER_MONTHLY)}/mo.`}
        />
        <KpiCard
          label="Sep–Nov avg total sales"
          value={`${money(QBO_SEP_NOV_TOTAL_SALES)}/mo`}
          detail="Verified QBO sales, including non-retainer income"
        />
      </div>
    </section>
  )
}

export function ScenarioQboCushionDebt() {
  return (
    <section className="mt-6 rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
      <SourceLabel />
      <h2 className="mt-1 text-lg font-semibold text-slate-900">Cash cushion, burn, and debt</h2>
      <p className="mt-1 text-sm text-slate-500">Sep–Nov 2026 averages, plus SBA and parents’ loan balances.</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Bank cash burn"
          value={`${money(QBO_BURN.bankCashBurn)}/mo`}
          detail="Sep–Nov 2026 QBO average"
          tone="negative"
        />
        <KpiCard
          label="Runway on positive bank cash"
          value={`${QBO_BURN.runwayBankMonths} months`}
          detail={`${money(QBO_POSITIVE_BANK_CASH)} ÷ ${money(Math.abs(QBO_BURN.bankCashBurn))}/mo`}
        />
        <KpiCard
          label="Runway net of LOC"
          value={`${QBO_BURN.runwayNetLocMonths} months`}
          detail={`${money(QBO_NET_BANK_CASH)} ÷ ${money(Math.abs(QBO_BURN.bankCashBurn))}/mo`}
        />
        <KpiCard
          label="Accrual net income"
          value={`${money(QBO_BURN.accrualNetIncome)}/mo`}
          detail="Sep–Nov 2026 average"
          tone="negative"
        />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <KpiCard
          label="2026 YTD net income, accrual"
          value={money(QBO_BURN.ytdAccrualNetIncome)}
          detail="December unfinished"
          tone="positive"
        />
        <KpiCard
          label="2026 YTD net income, cash basis"
          value={money(QBO_BURN.ytdCashNetIncome)}
          detail="December unfinished"
          tone="positive"
        />
      </div>

      <div className="mt-6">
        <p className="text-sm font-semibold text-slate-900">Implied Total Monthly P&L Cost</p>
        <p className="mt-1 text-sm text-slate-500">
          Sales minus accrual net income. This is all payroll plus overhead combined, excluding SBA principal. It is not overhead alone.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <KpiCard
            label="Sep–Nov 2026 avg implied cost"
            value={`${money(QBO_IMPLIED_COST.sepNovAvg)}/mo`}
            detail="Sales − accrual net income"
            tone="negative"
          />
          <KpiCard
            label="Jul–Nov 2026 avg implied cost"
            value={`${money(QBO_IMPLIED_COST.julNovAvg)}/mo`}
            detail="Five-month implied P&L cost average"
            tone="negative"
          />
          <KpiCard
            label="SBA principal, off P&L"
            value={`${money(QBO_DEBTS.sbaMonthlyPaydown)}/mo`}
            detail="Jan–Nov average principal paydown, not included in implied P&L cost"
            tone="negative"
          />
        </div>
        <div className="mt-3 overflow-auto rounded-xl border">
          <table className="min-w-full text-sm">
            <caption className="border-b bg-slate-50 px-4 py-2 text-left text-sm font-semibold text-slate-900">
              Implied monthly P&L cost by month · {QBO_SNAPSHOT_LABEL}
            </caption>
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2">Month</th>
                <th className="px-4 py-2 text-right">Implied Total Monthly P&L Cost</th>
              </tr>
            </thead>
            <tbody>
              {QBO_IMPLIED_COST.months.map((row) => (
                <tr key={row.key} className="border-t">
                  <td className="px-4 py-2">{row.label}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{money(row.amount)}</td>
                </tr>
              ))}
              <tr className="border-t font-semibold">
                <td className="px-4 py-2">Sep–Nov 2026 average</td>
                <td className="px-4 py-2 text-right tabular-nums">{money(QBO_IMPLIED_COST.sepNovAvg)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6 overflow-auto rounded-xl border">
        <table className="min-w-full text-sm">
          <caption className="border-b bg-slate-50 px-4 py-2 text-left text-sm font-semibold text-slate-900">
            Key debt obligations · {QBO_SNAPSHOT_LABEL}
          </caption>
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-2">Obligation</th>
              <th className="px-4 py-2 text-right">Balance</th>
              <th className="px-4 py-2 text-right">Monthly amount</th>
              <th className="px-4 py-2">Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t">
              <td className="px-4 py-2 font-medium">SBA Loan (Brandastic)</td>
              <td className="px-4 py-2 text-right tabular-nums">{money(QBO_DEBTS.sbaBalance)}</td>
              <td className="px-4 py-2 text-right tabular-nums">{money(QBO_DEBTS.sbaMonthlyPayment)} payment</td>
              <td className="px-4 py-2 text-slate-600">
                QBO Federal & State Loans. Avg principal paydown Jan–Nov {money(QBO_DEBTS.sbaMonthlyPaydown)}/mo.
              </td>
            </tr>
            <tr className="border-t">
              <td className="px-4 py-2 font-medium">Parents’ Loan (Personal)</td>
              <td className="px-4 py-2 text-right tabular-nums">{money(QBO_DEBTS.parentsBalance)}</td>
              <td className="px-4 py-2 text-right tabular-nums">{money(QBO_DEBTS.parentsMonthly)}/mo</td>
              <td className="px-4 py-2 text-slate-600">
                Balance as of {QBO_DEBTS.parentsAsOf}. {QBO_DEBTS.parentsPaymentsLeft} payments left, payoff {QBO_DEBTS.parentsPayoff}.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-slate-500">{QBO_PNL_BLOCKED_NOTE}</p>
    </section>
  )
}
