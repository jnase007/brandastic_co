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

export function topClientLabel(clients, limit = 3) {
  const shown = (clients || []).filter((client) => client.minutes > 0).slice(0, limit);
  if (!shown.length) return "—";
  return shown.map((client) => `${client.name} ${hoursNumber(client.minutes)}h`).join(", ");
}
