import assert from "node:assert/strict";
import test from "node:test";
import {
  clampSpan,
  hoursNumber,
  lastYearMonths,
  monthAxisLabel,
  monthChipLabel,
  monthlySeries,
  presetFor,
  rangeLabel,
  recentMonthKeys,
  resolveTeamQuery,
  thisYearMonths,
  trailingMonths,
} from "../src/lib/teamMonths.js";
import { earliestMonth, quarterStartDate } from "../server/teamPerformanceData.js";

test("trailing 12 months ends on the current month", () => {
  const span = trailingMonths("2026-12-09");
  assert.deepEqual(span, { start: "2026-01", end: "2026-12" });
  assert.equal(presetFor(span, "2026-12-09"), "last-12");
  assert.deepEqual(thisYearMonths("2026-12-09"), span);
  assert.deepEqual(lastYearMonths("2026-12-09"), { start: "2025-01", end: "2025-12" });
});

test("a month that is not finished is marked to date", () => {
  const span = trailingMonths("2026-12-09");
  assert.equal(monthAxisLabel("2026-11", "2026-12-09", span), "Nov");
  assert.equal(monthAxisLabel("2026-12", "2026-12-09", span), "Dec to date");
  const cross = { start: "2025-03", end: "2026-02" };
  assert.equal(monthAxisLabel("2026-02", "2026-02-28", cross), "Feb ’26");
  assert.equal(monthAxisLabel("2026-03", "2026-03-04", { start: "2025-04", end: "2026-03" }), "Mar ’26 to date");
});

test("custom months stay inside the last 36 months", () => {
  assert.deepEqual(clampSpan({ start: "2020-01", end: "2026-12" }, "2026-12-09"), {
    start: "2024-01",
    end: "2026-12",
  });
});

test("monthly hours use the same display name as the week and month cards", () => {
  const rows = [
    { member: "Clara", month: "2026-12", clientSlug: "calops", clientName: "CalOps", minutes: 120 },
    { member: "Sandy O", month: "2026-12", clientSlug: "calops", clientName: "CalOps", minutes: 60 },
    { member: "Clara", month: "2026-11", clientSlug: "other", clientName: "Other", minutes: 30 },
  ];
  const names = new Map([
    ["Clara", "Clara"],
    ["Sandy O", "Sandy Ortiz"],
  ]);
  const series = monthlySeries(rows, trailingMonths("2026-12-09"), "2026-12-09", (member) => names.get(member) || member);
  const clara = series.find((person) => person.name === "Clara");
  const december = clara.months.find((month) => month.key === "2026-12");
  assert.equal(december.label, "Dec to date");
  assert.equal(december.minutes, 120);
  assert.equal(hoursNumber(december.minutes), "2");
  assert.equal(series.some((person) => person.name === "Sandy Ortiz"), true);
  assert.equal(series.some((person) => person.name === "Sandy O"), false);
});

test("one range resolves a month, the presets, and a custom day span", () => {
  const month = resolveTeamQuery({ range: "2026-11" }, "2026-12-14");
  assert.equal(month.start, "2026-11-01");
  assert.equal(month.end, "2026-11-30");
  assert.equal(month.label, "Nov 2026");
  assert.equal(month.fetchFrom, "2026-11");

  const current = resolveTeamQuery({ range: "month" }, "2026-12-14");
  assert.equal(current.start, "2026-12-01");
  assert.equal(current.end, "2026-12-14");
  assert.equal(current.label, "Dec 2026");

  const lastMonth = resolveTeamQuery({ range: "last-month" }, "2026-12-14");
  assert.equal(lastMonth.start, "2026-11-01");
  assert.equal(lastMonth.end, "2026-11-30");

  const quarter = resolveTeamQuery({ range: "quarter" }, "2026-12-14");
  assert.equal(quarter.start, "2026-10-01");
  assert.equal(quarter.end, "2026-12-14");

  const thisYear = resolveTeamQuery({ range: "this-year" }, "2026-12-14");
  assert.equal(thisYear.start, "2026-01-01");
  assert.equal(thisYear.fetchFrom, "2026-01");
  assert.notEqual(thisYear.id, "year");

  const lastYear = resolveTeamQuery({ range: "last-year" }, "2026-12-14");
  assert.equal(lastYear.start, "2025-01-01");
  assert.equal(lastYear.end, "2025-12-31");
  assert.equal(lastYear.fetchFrom, "2025-01");

  const last12 = resolveTeamQuery({ range: "last-12" }, "2026-12-14");
  assert.equal(last12.start, "2026-01-01");
  assert.equal(last12.end, "2026-12-14");
  assert.equal(last12.fetchFrom, "2026-01");

  const swapped = resolveTeamQuery({ range: "custom", from: "2026-11-20", to: "2026-11-10" }, "2026-12-14");
  assert.equal(swapped.start, "2026-11-10");
  assert.equal(swapped.end, "2026-11-20");
  assert.equal(swapped.label, "Nov 10, 2026 – Nov 20, 2026");
  assert.equal(rangeLabel("2026-11-01", "2026-11-30", "2026-11"), "Nov 2026");

  const chips = recentMonthKeys("2026-12-14");
  assert.equal(chips.length, 12);
  assert.deepEqual([chips[0], chips[10], chips[11]], ["2026-01", "2026-11", "2026-12"]);
  assert.equal(monthChipLabel("2026-11", "2026-12-14"), "Nov");
  assert.equal(monthChipLabel("2025-12", "2026-12-14"), "Dec ’25");
});

test("the hours feed asks for the earlier of the trailing year and a custom start", () => {
  assert.equal(earliestMonth("2026-12-09", ""), "2026-01");
  assert.equal(earliestMonth("2026-12-09", "2026-06"), "2026-01");
  assert.equal(earliestMonth("2026-12-09", "2025-01"), "2025-01");
  assert.equal(quarterStartDate("2026-12-09"), "2026-10-01");
  assert.equal(quarterStartDate("2026-11-16"), "2026-10-01");
});
