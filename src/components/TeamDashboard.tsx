"use client";

import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import {
  findCostRate,
  formatEntryDate,
  formatHoursMinutes,
  formatMoney,
  formatPct,
  type CostRate,
  type ProfitabilityData,
} from "@/lib/profitability";
import {
  RANGE_PRESETS,
  hoursNumber,
  monthAxisLabel,
  monthChipLabel,
  monthlySeries,
  recentMonthKeys,
  resolveTeamQuery,
  spanMonths,
  topClientLabel,
} from "@/lib/teamMonths.js";
import DateRangeCalendar from "@/components/DateRangeCalendar.jsx";
import {
  buildAllocation,
  colorForSlug,
  statusLabel,
  type AllocationPerson,
  type AllocationReport,
  type HourSegment,
  type TeamRange,
} from "@/lib/team";

type Selection = { id: string; start: string; end: string; label: string; compareLabel: string };

function teamHref(selection: { id: string; start?: string; end?: string }, slug?: string, client?: string) {
  const params = new URLSearchParams({ range: selection.id });
  if (selection.id === "custom" && selection.start && selection.end) {
    params.set("from", selection.start);
    params.set("to", selection.end);
  }
  if (client) params.set("client", client);
  const query = `?${params.toString()}`;
  return slug ? `/profitability/team/${slug}${query}` : `/profitability/team${query}`;
}

function profitHref(slug: string, rangeId: string) {
  const profit = rangeId === "quarter" ? "quarter" : "month";
  return `/profitability/${slug}?range=${profit}`;
}

export function TeamDashboard({
  extra,
  data,
  view,
  member,
  range,
  client,
  showMoney = false,
}: {
  extra?: ReactNode;
  data: ProfitabilityData;
  view: "overview" | "person";
  member?: string;
  range: TeamRange;
  client?: string;
  showMoney?: boolean;
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selection = useMemo(
    () =>
      resolveTeamQuery(
        {
          range: searchParams.get("range") || range || "month",
          from: searchParams.get("from") || "",
          to: searchParams.get("to") || "",
        },
        data.bounds.asOf
      ),
    [searchParams, range, data.bounds.asOf]
  );
  const report = useMemo(
    () => buildAllocation(data.entries, data.clients, data.costRates || [], data.roster || [], range, data.bounds, selection),
    [data, range, selection]
  );
  const people = useMemo(() => [...report.employees, ...report.contractors], [report]);
  const person = view === "person" ? people.find((item) => item.slug === member) : undefined;
  const names = useMemo(() => new Map(data.clients.map((item) => [item.slug, item.name])), [data.clients]);
  const reportSlugs = useMemo(() => new Set(data.reportSlugs || []), [data.reportSlugs]);
  const clientName = client ? names.get(client) : undefined;

  function chooseSelection(next: { id: string; start?: string; end?: string }) {
    navigate(teamHref(next, person?.slug, client), { replace: true });
  }

  function openPerson(slug: string) {
    if (!slug) return;
    navigate(teamHref(selection, slug, client));
  }

  return (
    <div className="pr-page">
      {extra}
      <header className="pr-header">
        <div className="pr-brand">
          <div>
            <strong>Profitability</strong>
            <h1>Team Performance</h1>
          </div>
        </div>
        <div className="pr-controls">
          {view === "person" ? (
            <label className="pr-field">
              <span>Team member</span>
              <select value={person?.slug || ""} onChange={(event) => openPerson(event.target.value)}>
                {people.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      </header>
      <RangeBar asOf={data.bounds.asOf} selection={selection} onChoose={chooseSelection} />

      {view === "overview" ? (
        <Overview report={report} selection={selection} data={data} />
      ) : person ? (
        <PersonView
          person={person}
          data={data}
          selection={selection}
          names={names}
          reportSlugs={reportSlugs}
          client={clientName ? client : undefined}
          clientName={clientName}
          showMoney={showMoney}
          compareLabel={report.compareLabel}
          onClearClient={() => navigate(teamHref(selection, person.slug), { replace: true })}
        />
      ) : (
        <section className="pr-dashboard">
          <Link to={teamHref(selection)} className="pr-back">
            ← All team members
          </Link>
          <p className="pr-note">That person has no hours in this period.</p>
        </section>
      )}
    </div>
  );
}

function RangeBar({
  asOf,
  selection,
  onChoose,
}: {
  asOf: string;
  selection: Selection;
  onChoose: (next: { id: string; start?: string; end?: string }) => void;
}) {
  const [customOpen, setCustomOpen] = useState(selection.id === "custom");
  const months = recentMonthKeys(asOf, 12);
  return (
    <div className="tm-range-sticky">
      <div className="pr-segment" role="group" aria-label="Date range">
        {RANGE_PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={selection.id === item.id ? "active" : ""}
            aria-pressed={selection.id === item.id}
            onClick={() => {
              setCustomOpen(false);
              onChoose({ id: item.id });
            }}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          className={selection.id === "custom" || customOpen ? "active" : ""}
          aria-pressed={selection.id === "custom"}
          onClick={() => setCustomOpen(true)}
        >
          Custom
        </button>
      </div>
      <div className="tm-month-chips" role="group" aria-label="Pick a month">
        {months.map((key) => (
          <button
            key={key}
            type="button"
            className={selection.id === key ? "active" : ""}
            aria-pressed={selection.id === key}
            onClick={() => {
              setCustomOpen(false);
              onChoose({ id: key });
            }}
          >
            {monthChipLabel(key, asOf)}
          </button>
        ))}
      </div>
      <p className="tm-range-status">Showing {selection.label}</p>
      {customOpen || selection.id === "custom" ? (
        <DateRangeCalendar
          start={selection.start}
          end={selection.end}
          max={asOf}
          onChange={(start: string, end: string) => onChoose({ id: "custom", start, end })}
        />
      ) : null}
    </div>
  );
}

function Overview({ report, selection, data }: { report: AllocationReport; selection: Selection; data: ProfitabilityData }) {
  const people = [...report.employees, ...report.contractors];
  return (
    <section className="pr-dashboard" aria-label="Team performance">
      <Link to="/profitability?range=month" className="pr-back">
        ← Marketing retainers
      </Link>
      <div className="tm-kpis">
        <article className="pr-kpi">
          <span>Team utilization</span>
          <strong>{report.utilization == null ? "—" : `${formatPct(report.utilization)}%`}</strong>
          <small>Employee hours logged ÷ employee capacity</small>
        </article>
        <article className="pr-kpi">
          <span>Client work</span>
          <strong>{report.clientPct == null ? "—" : `${formatPct(report.clientPct)}%`}</strong>
          <small>Employee hours on client work ÷ logged hours</small>
        </article>
        <article className="pr-kpi">
          <span>Internal</span>
          <strong>{hoursLabel(report.employeeInternalMinutes)}</strong>
          <small>
            {report.internalPct == null
              ? "No employee hours logged"
              : `Brandastic Marketing + Admin, ${formatPct(report.internalPct)}% of employee hours`}
          </small>
        </article>
        <article className="pr-kpi">
          <span>Contractors</span>
          <strong>{hoursLabel(report.contractorMinutes)}</strong>
          <small>Hours logged by contractors</small>
        </article>
      </div>

      <section className="pr-panel" aria-label="Employees">
        <div className="tm-section">
          <h2>Employees</h2>
          <p>Who is overbooked and who has room? {selection.label}.</p>
        </div>
        {report.employees.length ? (
          <div className="tm-emp-grid">
            {report.employees.map((person) => (
              <EmployeeCard key={person.slug} person={person} selection={selection} />
            ))}
          </div>
        ) : (
          <p className="pr-note">No employees in this period.</p>
        )}
      </section>

      <section className="pr-panel" aria-label="Contractors">
        <div className="tm-section">
          <h2>Contractors</h2>
          <p>Where is contractor time going? {selection.label}.</p>
        </div>
        {report.contractors.length ? (
          <div className="pr-table-wrap">
            <table className="pr-table tm-alloc-table">
              <thead>
                <tr>
                  <th>Person</th>
                  <th>Hours</th>
                  <th>Allocation</th>
                  <th>Clients</th>
                  <th>Vs {report.compareLabel}</th>
                </tr>
              </thead>
              <tbody>
                {report.contractors.map((person) => (
                  <ContractorRow key={person.slug} person={person} selection={selection} />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="pr-note">No contractors yet. On People, set Type to Contractor for anyone who is not an employee.</p>
        )}
      </section>

      <MonthlyHours
        asOf={data.bounds.asOf}
        entries={data.entries}
        names={new Map(data.clients.map((item) => [item.slug, item.name]))}
        rates={data.costRates || []}
        selection={selection}
        people={people.map((person) => person.name)}
        mode="overview"
      />
    </section>
  );
}

function ContractorRow({ person, selection }: { person: AllocationPerson; selection: Selection }) {
  const navigate = useNavigate();
  return (
    <tr className="tm-row" onClick={(event) => openRow(event, () => navigate(teamHref(selection, person.slug)))}>
      <td>
        <Link to={teamHref(selection, person.slug)}>{person.name}</Link>
      </td>
      <td>{hoursLabel(person.minutes)}</td>
      <td className="tm-bar-cell">
        <StackBar segments={person.segments} />
      </td>
      <td>{person.clientCount}</td>
      <td title={person.previousMinutes == null ? "Not enough earlier hours to compare." : undefined}>
        {changeLabel(person.minutes, person.previousMinutes)}
      </td>
    </tr>
  );
}

function EmployeeCard({ person, selection }: { person: AllocationPerson; selection: Selection }) {
  const navigate = useNavigate();
  const slices = person.segments.filter((segment) => segment.minutes > 0);
  return (
    <article className="tm-emp-card" onClick={(event) => openRow(event, () => navigate(teamHref(selection, person.slug)))}>
      <header>
        <div className="tm-person">
          <Link to={teamHref(selection, person.slug)}>{person.name}</Link>
        </div>
        {person.status ? <span className={`tm-status tm-status-${person.status}`}>{statusLabel(person.status)}</span> : null}
      </header>
      <AllocationDonut segments={slices} center={person.utilization == null ? "—" : `${formatPct(person.utilization)}%`} />
      <ul className="tm-emp-legend">
        {slices.map((segment) => (
          <li key={segment.key}>
            <i style={{ background: segment.color }} />
            <span>{segment.name}</span>
            <em>{hoursLabel(segment.minutes)}</em>
          </li>
        ))}
      </ul>
      <dl className="tm-emp-stats">
        <div>
          <dt>Capacity</dt>
          <dd>{hoursLabel(person.capacityMinutes)}</dd>
        </div>
        <div>
          <dt>Logged</dt>
          <dd>{hoursLabel(person.minutes)}</dd>
        </div>
      </dl>
      <SplitBar clientPct={person.clientPct} internalPct={person.internalPct} />
    </article>
  );
}

function SplitBar({ clientPct, internalPct }: { clientPct: number | null; internalPct: number | null }) {
  const client = clientPct ?? 0;
  const internal = internalPct ?? 0;
  const clientLabel = clientPct == null ? "—" : `${formatPct(clientPct)}%`;
  const internalLabel = internalPct == null ? "—" : `${formatPct(internalPct)}%`;
  return (
    <div className="tm-split">
      <div className="tm-split-track" aria-hidden={clientPct == null}>
        {client > 0 ? <span className="tm-split-client" style={{ width: `${client}%` }} title={`Client ${clientLabel}`} /> : null}
        {internal > 0 ? <span className="tm-split-internal" style={{ width: `${internal}%` }} title={`Internal ${internalLabel}`} /> : null}
      </div>
      <div className="tm-split-key">
        <span>
          <i className="tm-split-client" />
          Client {clientLabel}
        </span>
        <span>
          <i className="tm-split-internal" />
          Internal {internalLabel}
        </span>
      </div>
    </div>
  );
}

function AllocationDonut({ segments, center }: { segments: HourSegment[]; center: string }) {
  const [active, setActive] = useState<string | null>(null);
  const total = segments.reduce((sum, segment) => sum + segment.minutes, 0);
  const radius = 68;
  const current = segments.find((segment) => segment.key === active);
  let angle = -Math.PI / 2;
  return (
    <div className="tm-card-donut">
      <svg viewBox="0 0 200 200" role="img" aria-label={center} onMouseLeave={() => setActive(null)}>
        {total > 0 ? (
          segments.map((segment) => {
            const sweep = (segment.minutes / total) * Math.PI * 2;
            const start = angle;
            const end = angle + sweep;
            angle = end;
            const gap = sweep > 0.18 ? 0.045 : 0;
            const path = donutArc(100, 100, radius, start + gap, end - gap);
            return (
              <path
                key={segment.key}
                d={path}
                fill="none"
                stroke={segment.color}
                strokeWidth="22"
                strokeLinecap="butt"
                opacity={!active || active === segment.key ? 1 : 0.4}
                onMouseEnter={() => setActive(segment.key)}
              />
            );
          })
        ) : (
          <circle cx="100" cy="100" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="22" />
        )}
        <text x="100" y="100" textAnchor="middle" dominantBaseline="middle" className="pr-donut-value">
          {center}
        </text>
      </svg>
      {current ? (
        <span className="pr-tip tm-card-tip" role="tooltip">
          <strong>{current.name}</strong>
          {hoursLabel(current.minutes)}
        </span>
      ) : null}
    </div>
  );
}

function donutArc(cx: number, cy: number, radius: number, start: number, end: number) {
  const sweep = Math.max(end - start, 0.001);
  const drawEnd = start + Math.min(sweep, Math.PI * 2 - 0.001);
  const x1 = cx + radius * Math.cos(start);
  const y1 = cy + radius * Math.sin(start);
  const x2 = cx + radius * Math.cos(drawEnd);
  const y2 = cy + radius * Math.sin(drawEnd);
  const large = drawEnd - start > Math.PI ? 1 : 0;
  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
}

function openRow(event: ReactMouseEvent, open: () => void) {
  const target = event.target as HTMLElement;
  if (target.closest("a")) return;
  open();
}

function StackBar({ segments, markerPct }: { segments: HourSegment[]; markerPct?: number | null }) {
  const shown = segments.filter((segment) => segment.minutes > 0);
  const total = shown.reduce((sum, segment) => sum + segment.minutes, 0);
  return (
    <div className="tm-cap">
      <div className="tm-cap-track" aria-hidden={total <= 0}>
        {total > 0
          ? shown.map((segment) => (
              <span
                key={segment.key}
                className="tm-seg"
                title={`${segment.name}: ${hoursLabel(segment.minutes)}`}
                style={{ width: `${(segment.minutes / total) * 100}%`, background: segment.color }}
              />
            ))
          : null}
      </div>
      {markerPct != null ? <i className="tm-cap-mark" style={{ left: `${markerPct}%` }} title="100% of capacity" /> : null}
    </div>
  );
}

function PersonView({
  person,
  data,
  selection,
  names,
  reportSlugs,
  client,
  clientName,
  showMoney,
  compareLabel,
  onClearClient,
}: {
  person: AllocationPerson;
  data: ProfitabilityData;
  selection: Selection;
  names: Map<string, string>;
  reportSlugs: Set<string>;
  client?: string;
  clientName?: string;
  showMoney: boolean;
  compareLabel: string;
  onClearClient: () => void;
}) {
  const entries = useMemo(() => {
    const rates = data.costRates || [];
    return data.entries.filter((entry) => {
      if (entry.date < selection.start || entry.date > selection.end) return false;
      const rate = findCostRate(entry.member, rates);
      return (rate?.name || entry.member) === person.name;
    });
  }, [data.entries, data.costRates, person.name, selection.start, selection.end]);

  return (
    <section className="pr-dashboard" aria-label={`${person.name} allocation`}>
      <Link to={teamHref(selection)} className="pr-back">
        ← All team members
      </Link>
      <div className="tm-person-head">
        <div className="pr-section-label">
          <h2>
            {person.name}
          </h2>
        </div>
        {person.status ? <span className={`tm-status tm-status-${person.status}`}>{statusLabel(person.status)}</span> : null}
      </div>
      <div className="tm-kpis">
        {person.kind === "employee" ? (
          <>
            <article className="pr-kpi">
              <span>Capacity</span>
              <strong>{hoursLabel(person.capacityMinutes)}</strong>
              <small>Weekly hours prorated to this period</small>
            </article>
            <article className="pr-kpi">
              <span>Logged</span>
              <strong>{hoursLabel(person.minutes)}</strong>
              <small>{person.utilization == null ? "No capacity set" : `${formatPct(person.utilization)}% of capacity`}</small>
            </article>
            <article className="pr-kpi">
              <span>Client work</span>
              <strong>{person.clientPct == null ? "—" : `${formatPct(person.clientPct)}%`}</strong>
              <small>{person.clientCount} clients</small>
            </article>
            <article className="pr-kpi">
              <span>Internal</span>
              <strong>{hoursLabel(person.internalMinutes)}</strong>
              <small>{person.internalPct == null ? "No hours logged" : `${formatPct(person.internalPct)}% of logged hours`}</small>
            </article>
          </>
        ) : (
          <>
            <article className="pr-kpi">
              <span>Hours</span>
              <strong>{hoursLabel(person.minutes)}</strong>
              <small>Logged this period</small>
            </article>
            <article className="pr-kpi">
              <span>Clients</span>
              <strong>{person.clientCount}</strong>
              <small>Jira clients with time</small>
            </article>
            <article className="pr-kpi">
              <span>Vs {compareLabel}</span>
              <strong>{changeLabel(person.minutes, person.previousMinutes)}</strong>
              <small>{person.previousMinutes == null ? "Not enough earlier hours to compare" : "Change in logged hours"}</small>
            </article>
          </>
        )}
      </div>

      <article className="pr-panel">
        <div className="tm-section">
          <h3>Hours by Jira client</h3>
          <p>{selection.label}. Every client this person logged time to in Tempo, including shared projects.</p>
        </div>
        {person.kind === "employee" ? <StackBar segments={person.segments} markerPct={person.markerPct} /> : <StackBar segments={person.segments} />}
        <div className="pr-table-wrap">
          <table className="pr-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Hours</th>
                <th>Share</th>
                {showMoney ? <th>Cost</th> : null}
              </tr>
            </thead>
            <tbody>
              {person.clients.map((slice) => (
                <tr key={slice.slug}>
                  <td>
                    {reportSlugs.has(slice.slug) ? (
                      <Link to={profitHref(slice.slug, selection.id)}>{slice.name}</Link>
                    ) : (
                      <span className="tm-project">{slice.name}</span>
                    )}
                  </td>
                  <td>{hoursLabel(slice.minutes)}</td>
                  <td>{person.minutes > 0 ? `${formatPct((slice.minutes / person.minutes) * 100)}%` : "—"}</td>
                  {showMoney ? <td>{slice.labor == null ? "—" : formatMoney(slice.labor)}</td> : null}
                </tr>
              ))}
              {!person.clients.length ? (
                <tr>
                  <td className="pr-empty" colSpan={showMoney ? 4 : 3}>
                    No tracked time in this period.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </article>

      <MonthlyHours
        asOf={data.bounds.asOf}
        entries={entries}
        names={names}
        rates={data.costRates || []}
        selection={selection}
        people={[person.name]}
        mode="person"
      />

      <TimeLog
        entries={entries}
        names={names}
        selection={selection}
        reportSlugs={reportSlugs}
        client={client}
        clientName={clientName}
        onClearClient={onClearClient}
      />
    </section>
  );
}

function personDisplayName(member: string, rates: CostRate[]) {
  return findCostRate(member, rates)?.name || member || "Unassigned";
}

function MonthlyHours({
  asOf,
  entries,
  names,
  rates,
  selection,
  people,
  mode,
}: {
  asOf: string;
  entries: { date: string; clientSlug: string; minutes: number; member: string }[];
  names: Map<string, string>;
  rates: CostRate[];
  selection: Selection;
  people: string[];
  mode: "person" | "overview";
}) {
  const span = { start: selection.start.slice(0, 7), end: selection.end.slice(0, 7) };
  const rows = useMemo(
    () =>
      entries
        .filter((entry) => entry.date >= selection.start && entry.date <= selection.end)
        .map((entry) => ({
          member: entry.member,
          month: entry.date.slice(0, 7),
          clientSlug: entry.clientSlug,
          clientName: names.get(entry.clientSlug) || entry.clientSlug,
          minutes: entry.minutes,
        })),
    [entries, names, selection.start, selection.end]
  );
  const series = useMemo(() => {
    const built = monthlySeries(rows, span, asOf, (member: string) => personDisplayName(member, rates));
    const byName = new Map(built.map((person) => [person.name, person]));
    const ordered = people.map((name) => byName.get(name) || { name, months: emptyMonths(span, asOf) });
    if (mode === "person") return ordered.filter((person) => people.includes(person.name));
    const extras = built.filter((person) => !people.includes(person.name));
    return [...ordered, ...extras];
  }, [rows, span, asOf, rates, people, mode]);
  const shown = mode === "person" ? series.slice(0, 1) : series;
  const months = shown[0]?.months || emptyMonths(span, asOf);
  const max = Math.max(1, ...shown.flatMap((person) => person.months.map((month) => month.minutes)));

  return (
    <article className="pr-panel" aria-label="Monthly hours">
      <div className="tm-section">
        <h3>Monthly hours, {selection.label}</h3>
        <p>
          {mode === "person"
            ? "Each color is a client. Hours are time this person logged in Tempo, including shared projects, not only issues assigned to them."
            : `Hours logged in Tempo for ${selection.label}, including time on shared projects.`}
          {months.some((month) => month.label.includes("to date")) ? " The current month is marked to date." : ""}
        </p>
      </div>
      {mode === "person" ? (
        <PersonMonthChart months={shown[0]?.months || months} max={max} />
      ) : (
        <OverviewMonthChart
          people={shown}
          months={months}
          max={max}
          hrefFor={(slug) => teamHref(selection, slug)}
        />
      )}
      {mode === "person" ? (
        <div className="pr-table-wrap">
          <table className="pr-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Hours worked</th>
                <th>Top clients</th>
              </tr>
            </thead>
            <tbody>
              {(shown[0]?.months || months).map((month) => (
                <tr key={month.key}>
                  <td>{month.label}</td>
                  <td>{hoursNumber(month.minutes)}h</td>
                  <td>{topClientLabel(month.clients)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="pr-table-wrap">
          <table className="pr-table tm-month-table">
            <thead>
              <tr>
                <th>Person</th>
                {months.map((month) => (
                  <th key={month.key}>{month.label}</th>
                ))}
                <th>Hours worked</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((person) => {
                const total = person.months.reduce((sum, month) => sum + month.minutes, 0);
                const slug = peopleSlug(person.name);
                return (
                  <tr key={person.name}>
                    <td>
                      <Link to={teamHref(selection, slug)}>{person.name}</Link>
                    </td>
                    {person.months.map((month) => (
                      <td key={month.key}>{hoursNumber(month.minutes)}h</td>
                    ))}
                    <td>{hoursNumber(total)}h</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

function emptyMonths(span: { start: string; end: string }, asOf: string) {
  return spanMonths(span).map((key) => ({
    key,
    label: monthAxisLabel(key, asOf, span),
    toDate: monthAxisLabel(key, asOf, span).includes("to date"),
    minutes: 0,
    clients: [] as { slug: string; name: string; minutes: number }[],
  }));
}

function peopleSlug(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "member"
  );
}

function PersonMonthChart({
  months,
  max,
}: {
  months: { key: string; label: string; minutes: number; clients: { slug: string; name: string; minutes: number }[] }[];
  max: number;
}) {
  const ranked = new Map<string, { name: string; minutes: number }>();
  for (const month of months) {
    for (const client of month.clients) {
      const current = ranked.get(client.slug) || { name: client.name, minutes: 0 };
      current.minutes += client.minutes;
      ranked.set(client.slug, current);
    }
  }
  const [tip, setTip] = useState<string | null>(null);
  const usedColors = new Set<string>();
  const top = [...ranked.entries()]
    .sort((a, b) => b[1].minutes - a[1].minutes)
    .slice(0, 5)
    .map(([slug, client]) => [slug, client, colorForSlug(slug, usedColors)] as const);
  const topSet = new Set(top.map(([slug]) => slug));
  const otherTotal = months.reduce(
    (sum, month) => sum + month.clients.filter((client) => !topSet.has(client.slug)).reduce((inner, client) => inner + client.minutes, 0),
    0
  );
  return (
    <div>
      <ul className="tm-client-legend" aria-label="Clients in this chart">
        {top.map(([slug, client, color]) => (
          <li key={slug}>
            <i style={{ background: color }} />
            <span>{client.name}</span>
            <em>{hoursNumber(client.minutes)}h</em>
          </li>
        ))}
        {otherTotal > 0 ? (
          <li>
            <i style={{ background: "#64748b" }} />
            <span>Other clients</span>
            <em>{hoursNumber(otherTotal)}h</em>
          </li>
        ) : null}
      </ul>
      <div className="tm-month-chart">
        <div className="tm-month-axis">Hours worked</div>
        <div className="tm-trend" style={{ minWidth: Math.max(months.length * 72, 320) }}>
          {months.map((month) => {
            const segments = top
              .map(([slug, client, color]) => ({
                key: slug,
                name: client.name,
                minutes: month.clients.find((item) => item.slug === slug)?.minutes || 0,
                color,
              }))
              .filter((segment) => segment.minutes > 0);
            const other = month.clients
              .filter((client) => !topSet.has(client.slug))
              .reduce((sum, client) => sum + client.minutes, 0);
            if (other > 0) segments.push({ key: "other", name: "Other clients", minutes: other, color: "#64748b" });
            const active = segments.find((segment) => tip === `${month.key}:${segment.key}`);
            return (
              <div className="tm-trend-col" key={month.key}>
                <div className={`tm-seg-tip ${active ? "is-on" : ""}`} role="tooltip">
                  {active ? `${active.name}: ${hoursNumber(active.minutes)}h` : ""}
                </div>
                <span>{hoursNumber(month.minutes)}h</span>
                <div className="tm-trend-plot">
                  <div
                    className="tm-trend-stack"
                    style={{ height: `${month.minutes > 0 ? Math.max((month.minutes / max) * 100, 8) : 0}%` }}
                  >
                    {segments.map((segment) => (
                      <span
                        key={segment.key}
                        style={{ flexGrow: segment.minutes, flexBasis: 0, background: segment.color }}
                        tabIndex={0}
                        aria-label={`${month.label}, ${segment.name}, ${hoursNumber(segment.minutes)} hours`}
                        onMouseEnter={() => setTip(`${month.key}:${segment.key}`)}
                        onMouseLeave={() => setTip(null)}
                        onFocus={() => setTip(`${month.key}:${segment.key}`)}
                        onBlur={() => setTip(null)}
                        onClick={() => setTip((current) => (current === `${month.key}:${segment.key}` ? null : `${month.key}:${segment.key}`))}
                      />
                    ))}
                  </div>
                </div>
                <span>{month.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function OverviewMonthChart({
  people,
  months,
  max,
  hrefFor,
}: {
  people: { name: string; months: { key: string; label: string; minutes: number }[] }[];
  months: { key: string; label: string }[];
  max: number;
  hrefFor: (slug: string) => string;
}) {
  return (
    <div className="tm-spark" aria-label="Hours worked by team member and month">
      <div className="tm-spark-row tm-spark-head">
        <span>Person</span>
        <div className="tm-spark-months">
          {months.map((month) => (
            <span key={month.key}>{month.label}</span>
          ))}
        </div>
        <span>Hours worked</span>
      </div>
      {people.map((person) => {
        const total = person.months.reduce((sum, month) => sum + month.minutes, 0);
        return (
          <div className="tm-spark-row" key={person.name}>
            <Link to={hrefFor(peopleSlug(person.name))}>{person.name}</Link>
            <div className="tm-spark-bars">
              {person.months.map((month) => (
                <span key={month.key} title={`${person.name}, ${month.label}: ${hoursNumber(month.minutes)} hours worked`}>
                  <i style={{ height: `${month.minutes > 0 ? Math.max((month.minutes / max) * 100, 8) : 0}%` }} />
                </span>
              ))}
            </div>
            <strong>{hoursNumber(total)}h</strong>
          </div>
        );
      })}
    </div>
  );
}

function hoursLabel(minutes: number) {
  const rounded = Math.round((minutes / 60) * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${text}h`;
}

function changeLabel(current: number, previous: number | null) {
  if (previous == null) return "—";
  const delta = Math.round((current - previous) / 60);
  if (delta === 0) return "No change";
  return `${delta > 0 ? "+" : "−"}${Math.abs(delta)}h`;
}

function TimeLog({
  entries,
  names,
  selection,
  reportSlugs,
  client,
  clientName,
  onClearClient,
}: {
  entries: { date: string; clientSlug: string; minutes: number; description: string; member: string }[];
  names: Map<string, string>;
  selection: Selection;
  reportSlugs: Set<string>;
  client?: string;
  clientName?: string;
  onClearClient: () => void;
}) {
  const [query, setQuery] = useState("");
  const [clientFilter, setClientFilter] = useState(client || "");
  useEffect(() => {
    setClientFilter(client || "");
  }, [client]);
  const clients = useMemo(() => {
    const slugs = [...new Set(entries.map((entry) => entry.clientSlug))];
    return slugs
      .map((slug) => ({ slug, name: names.get(slug) || slug }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [entries, names]);
  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries
      .filter((entry) => (clientFilter ? entry.clientSlug === clientFilter : true))
      .filter((entry) => {
        if (!needle) return true;
        const name = names.get(entry.clientSlug) || entry.clientSlug;
        return name.toLowerCase().includes(needle) || entry.description.toLowerCase().includes(needle);
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.minutes - a.minutes);
  }, [entries, clientFilter, query, names]);

  return (
    <article className="pr-panel">
      <div className="pr-panel-head">
        <h3>Time entries</h3>
        <p className="pr-note">{selection.label}. Time this person logged in Tempo.</p>
        <div className="tm-log-tools">
          <select aria-label="Filter by client" value={clientFilter} onChange={(event) => setClientFilter(event.target.value)}>
            <option value="">All clients</option>
            {clients.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
          <input
            className="tm-search"
            value={query}
            placeholder="Search notes"
            aria-label="Search notes"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      {client && clientName ? (
        <p className="tm-note">
          Opened from {clientName}.{" "}
          <button type="button" onClick={onClearClient}>
            Show all clients
          </button>
        </p>
      ) : null}
      <div className="pr-table-wrap tm-log">
        <table className="pr-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Client</th>
              <th>Hours</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((entry, index) => (
              <tr key={`${entry.date}-${entry.clientSlug}-${index}`}>
                <td>{formatEntryDate(entry.date)}</td>
                <td>
                  {reportSlugs.has(entry.clientSlug) ? (
                    <Link to={profitHref(entry.clientSlug, selection.id)}>{names.get(entry.clientSlug) || entry.clientSlug}</Link>
                  ) : (
                    <span className="tm-project">{names.get(entry.clientSlug) || entry.clientSlug}</span>
                  )}
                </td>
                <td className="pr-duration">{formatHoursMinutes(entry.minutes)}</td>
                <td className="tm-note-cell" title={entry.description}>
                  {entry.description}
                </td>
              </tr>
            ))}
            {!shown.length ? (
              <tr>
                <td className="pr-empty" colSpan={4}>
                  No time entries in this period.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </article>
  );
}
