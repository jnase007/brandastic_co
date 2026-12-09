import assert from "node:assert/strict";
import test from "node:test";
import {
  clampSpan,
  hoursNumber,
  lastYearMonths,
  monthAxisLabel,
  monthlySeries,
  presetFor,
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

test("the hours feed asks for the earlier of the trailing year and a custom start", () => {
  assert.equal(earliestMonth("2026-12-09", ""), "2026-01");
  assert.equal(earliestMonth("2026-12-09", "2026-06"), "2026-01");
  assert.equal(earliestMonth("2026-12-09", "2025-01"), "2025-01");
  assert.equal(quarterStartDate("2026-12-09"), "2026-10-01");
  assert.equal(quarterStartDate("2026-11-16"), "2026-10-01");
});
