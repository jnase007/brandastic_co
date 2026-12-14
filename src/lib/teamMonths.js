const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function isMonthKey(value) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(value || ""));
}

export function monthStart(key) {
  return `${key}-01`;
}

export function shiftMonth(key, delta) {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
}

export function trailingMonths(asOf, count = 12) {
  const end = asOf.slice(0, 7);
  return { start: shiftMonth(end, -(count - 1)), end };
}

export function thisYearMonths(asOf) {
  const year = asOf.slice(0, 4);
  const end = asOf.slice(0, 7);
  return { start: `${year}-01`, end };
}

export function lastYearMonths(asOf) {
  const year = String(Number(asOf.slice(0, 4)) - 1);
  return { start: `${year}-01`, end: `${year}-12` };
}

export function clampSpan(span, asOf, maxMonths = 36) {
  const current = asOf.slice(0, 7);
  let start = isMonthKey(span?.start) ? span.start : trailingMonths(asOf).start;
  let end = isMonthKey(span?.end) ? span.end : current;
  if (start > end) {
    const swap = start;
    start = end;
    end = swap;
  }
  if (end > current) end = current;
  const earliest = shiftMonth(current, -(maxMonths - 1));
  if (start < earliest) start = earliest;
  return { start, end };
}

export function spanMonths(span) {
  const months = [];
  let cursor = span.start;
  while (cursor <= span.end) {
    months.push(cursor);
    cursor = shiftMonth(cursor, 1);
  }
  return months;
}

export function coversSpan(loaded, span) {
  return Boolean(loaded && loaded.from <= span.start && loaded.to >= span.end);
}

function lastDay(key) {
  const [year, month] = key.split("-").map(Number);
  return String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, "0");
}

export function monthAxisLabel(key, asOf, span) {
  const [year, month] = key.split("-").map(Number);
  const name = MONTHS[month - 1] || key;
  const crossesYear = span.start.slice(0, 4) !== span.end.slice(0, 4);
  const base = crossesYear ? `${name} ’${String(year).slice(2)}` : name;
  const toDate = key === asOf.slice(0, 7) && asOf.slice(8, 10) !== lastDay(key);
  return toDate ? `${base} to date` : base;
}

export function hoursNumber(minutes) {
  const rounded = Math.round((minutes / 60) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function presetFor(span, asOf) {
  const trailing = trailingMonths(asOf);
  const year = thisYearMonths(asOf);
  const last = lastYearMonths(asOf);
  if (span.start === trailing.start && span.end === trailing.end) return "last-12";
  if (span.start === year.start && span.end === year.end) return "this-year";
  if (span.start === last.start && span.end === last.end) return "last-year";
  return "custom";
}

/**
 * Roll Tempo rows into one series per display name.
 * `displayName` must be the same person match the week/month/quarter cards use.
 */
export function monthlySeries(rows, span, asOf, displayName) {
  const byPerson = new Map();
  for (const row of rows || []) {
    if (!row || !isMonthKey(row.month) || row.month < span.start || row.month > span.end) continue;
    const name = displayName(row.member) || "Unassigned";
    if (!name || name.toLowerCase() === "unassigned") continue;
    let person = byPerson.get(name);
    if (!person) {
      person = new Map();
      byPerson.set(name, person);
    }
    let bucket = person.get(row.month);
    if (!bucket) {
      bucket = new Map();
      person.set(row.month, bucket);
    }
    const slug = row.clientSlug || "unknown";
    const current = bucket.get(slug) || { slug, name: row.clientName || slug, minutes: 0 };
    current.minutes += Number(row.minutes) || 0;
    if (row.clientName) current.name = row.clientName;
    bucket.set(slug, current);
  }

  const months = spanMonths(span);
  return [...byPerson.entries()]
    .map(([name, monthMap]) => ({
      name,
      months: months.map((key) => {
        const clients = [...(monthMap.get(key)?.values() || [])].sort(
          (a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name)
        );
        const minutes = clients.reduce((sum, client) => sum + client.minutes, 0);
        return {
          key,
          label: monthAxisLabel(key, asOf, span),
          toDate: monthAxisLabel(key, asOf, span).includes("to date"),
          minutes,
          clients,
        };
      }),
    }))
    .sort((a, b) => {
      const aMinutes = a.months.reduce((sum, month) => sum + month.minutes, 0);
      const bMinutes = b.months.reduce((sum, month) => sum + month.minutes, 0);
      return bMinutes - aMinutes || a.name.localeCompare(b.name);
    });
}

export function monthsFromEntries(entries, start, end, asOf, nameOf) {
  const span = { start: start.slice(0, 7), end: end.slice(0, 7) };
  const byMonth = new Map();
  for (const entry of entries || []) {
    if (!entry?.date || entry.date < start || entry.date > end) continue;
    const key = entry.date.slice(0, 7);
    if (!isMonthKey(key) || key < span.start || key > span.end) continue;
    let bucket = byMonth.get(key);
    if (!bucket) {
      bucket = new Map();
      byMonth.set(key, bucket);
    }
    const slug = entry.clientSlug || "unknown";
    const current = bucket.get(slug) || { slug, name: nameOf(slug) || slug, minutes: 0 };
    current.minutes += Number(entry.minutes) || 0;
    const named = nameOf(slug);
    if (named) current.name = named;
    bucket.set(slug, current);
  }
  return spanMonths(span).map((key) => {
    const clients = [...(byMonth.get(key)?.values() || [])].sort(
      (a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name)
    );
    return {
      key,
      label: monthAxisLabel(key, asOf, span),
      minutes: clients.reduce((sum, client) => sum + client.minutes, 0),
      clients,
    };
  });
}

export function topClientLabel(clients, limit = 3) {
  const shown = (clients || []).filter((client) => client.minutes > 0).slice(0, limit);
  if (!shown.length) return "—";
  return shown.map((client) => `${client.name} ${hoursNumber(client.minutes)}h`).join(", ");
}

export const RANGE_PRESETS = [
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "last-month", label: "Last month" },
  { id: "quarter", label: "Quarter" },
  { id: "this-year", label: "This year" },
  { id: "last-year", label: "Last year" },
  { id: "last-12", label: "Last 12 months" },
];

function monthEnd(key) {
  const [year, month] = key.split("-").map(Number);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${key}-${String(last).padStart(2, "0")}`;
}

function addIsoDays(iso, days) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function mondayOf(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() - (weekday === 0 ? 6 : weekday - 1));
  return date.toISOString().slice(0, 10);
}

function quarterStart(asOf) {
  const [year, month] = asOf.split("-").map(Number);
  const startMonth = Math.floor((month - 1) / 3) * 3 + 1;
  return `${year}-${String(startMonth).padStart(2, "0")}-01`;
}

function minIso(a, b) {
  return a < b ? a : b;
}

function prettyDay(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

export function rangeLabel(start, end, id = "") {
  if (!start || !end) return "";
  if (id === "custom") return start === end ? prettyDay(start) : `${prettyDay(start)} – ${prettyDay(end)}`;
  const [year, month] = start.split("-").map(Number);
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  if (sameMonth && start.endsWith("-01")) return `${MONTHS[month - 1]} ${year}`;
  if (start === end) return prettyDay(start);
  return `${prettyDay(start)} – ${prettyDay(end)}`;
}

export function recentMonthKeys(asOf, count = 12) {
  const end = asOf.slice(0, 7);
  const keys = [];
  for (let index = count - 1; index >= 0; index -= 1) keys.push(shiftMonth(end, -index));
  return keys;
}

export function monthChipLabel(key, asOf) {
  const [year, month] = key.split("-").map(Number);
  const name = MONTHS[month - 1];
  return year === Number(asOf.slice(0, 4)) ? name : `${name} ’${String(year).slice(2)}`;
}

function windowFor(id, asOf, from, to) {
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(id)) {
    const end = minIso(monthEnd(id), asOf);
    const start = `${id}-01`;
    return end < start ? null : { id, start, end: end < start ? start : end, compareLabel: "the previous month", fetchFrom: id };
  }
  if (id === "week") {
    return { id, start: mondayOf(asOf), end: asOf, compareLabel: "last week", fetchFrom: "" };
  }
  if (id === "month") {
    return { id, start: `${asOf.slice(0, 7)}-01`, end: asOf, compareLabel: "last month", fetchFrom: "" };
  }
  if (id === "last-month") {
    const key = shiftMonth(asOf.slice(0, 7), -1);
    return { id, start: `${key}-01`, end: monthEnd(key), compareLabel: "the month before", fetchFrom: key };
  }
  if (id === "quarter") {
    return { id, start: quarterStart(asOf), end: asOf, compareLabel: "last quarter", fetchFrom: "" };
  }
  if (id === "this-year") {
    return { id, start: `${asOf.slice(0, 4)}-01-01`, end: asOf, compareLabel: "last year", fetchFrom: `${asOf.slice(0, 4)}-01` };
  }
  if (id === "last-year") {
    const year = String(Number(asOf.slice(0, 4)) - 1);
    return { id, start: `${year}-01-01`, end: `${year}-12-31`, compareLabel: "the year before", fetchFrom: `${year}-01` };
  }
  if (id === "last-12") {
    const span = trailingMonths(asOf, 12);
    return { id, start: `${span.start}-01`, end: asOf, compareLabel: "the previous 12 months", fetchFrom: span.start };
  }
  if (id === "custom") {
    const start = /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : `${asOf.slice(0, 7)}-01`;
    const end = /^\d{4}-\d{2}-\d{2}$/.test(to) ? to : asOf;
    const ordered = start <= end ? { start, end } : { start: end, end: start };
    const clampedEnd = minIso(ordered.end, asOf);
    const earliest = addIsoDays(asOf, -366 * 3);
    const clampedStart = ordered.start < earliest ? earliest : ordered.start;
    return {
      id: "custom",
      start: clampedStart > clampedEnd ? clampedEnd : clampedStart,
      end: clampedEnd,
      compareLabel: "the previous period",
      fetchFrom: (clampedStart > clampedEnd ? clampedEnd : clampedStart).slice(0, 7),
    };
  }
  return null;
}

export function resolveTeamQuery(query, asOf) {
  const requested = windowFor(query?.range || "month", asOf, query?.from || "", query?.to || "");
  const selection = requested || windowFor("month", asOf, "", "");
  return {
    ...selection,
    label: rangeLabel(selection.start, selection.end, selection.id),
  };
}
