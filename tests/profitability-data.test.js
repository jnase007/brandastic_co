import assert from "node:assert/strict";
import test from "node:test";
import handler from "../api/profitability-data.js";
import {
  allocationIdsForSlug,
  assertProfitabilityAccess,
  buildProfitabilityReport,
  contractYearWindow,
  filterProfitData,
} from "../server/profitabilityData.js";

function mockRes() {
  return {
    statusCode: 0,
    headers: {},
    body: undefined,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end() {
      return this;
    },
  };
}

test("profitability bounds use the Los Angeles as-of date and the first of that month", () => {
  const report = buildProfitabilityReport({
    asOf: "2026-12-21",
    allocations: new Map(),
    costSheet: { rates: [{ name: "Clara", hourly: 40 }], monthlyOverhead: 12000 },
    roster: ["Clara"],
    memberNames: new Map(),
    rows: [],
  });
  assert.equal(report.bounds.asOf, "2026-12-21");
  assert.equal(report.bounds.monthStart, "2026-12-01");
  assert.equal(report.bounds.quarterStart, "2026-10-01");
  assert.equal(report.monthlyOverhead, 12000);
  assert.deepEqual(report.costRates, [{ name: "Clara", hourly: 40 }]);
  assert.deepEqual(report.roster, ["Clara"]);
});

test("a retainer row keeps contract dates, labor cost, and the roster name", () => {
  const allocations = new Map([
    ["100", { name: "CalOps", hours: 10, renewal: { kind: "mtm" }, billableRate: 150 }],
    ["200", { name: "Acme & Co", hours: 8, renewal: { kind: "date", date: "2026-06-01" }, billableRate: 200 }],
  ]);
  const report = buildProfitabilityReport({
    asOf: "2026-12-21",
    allocations,
    costSheet: { rates: [], monthlyOverhead: null },
    roster: ["Clara"],
    memberNames: new Map([["acc-1", "Clara"]]),
    rows: [
      {
        jiraId: "100",
        project: { key: "CALOPS", name: "CalOps (retainer)", budget: { amount: { value: 1500 } } },
        allocation: allocations.get("100"),
        labor: [{ worklogId: 9, cost: { value: 80 } }],
        worklogs: [
          {
            tempoWorklogId: 9,
            timeSpentSeconds: 3600,
            startDate: "2026-12-02",
            description: "Monthly report",
            issue: { id: 55 },
            author: { accountId: "acc-1" },
          },
          {
            tempoWorklogId: 10,
            timeSpentSeconds: 600,
            startDate: "2026-12-22",
            description: "After as-of",
            author: { accountId: "missing" },
          },
        ],
      },
      {
        jiraId: "200",
        project: null,
        allocation: allocations.get("200"),
        labor: [],
        worklogs: [],
      },
    ],
  });

  assert.equal(report.clients.length, 2);
  const calops = report.clients.find((client) => client.slug === "calops");
  assert.equal(calops.name, "CalOps");
  assert.equal(calops.jiraId, "100");
  assert.equal(calops.jiraKey, "CALOPS");
  assert.equal(calops.budgetAmount, 1500);
  assert.equal(calops.allocatedHours, 10);
  assert.equal(calops.billableRate, 150);
  assert.equal(calops.renewalKind, "mtm");
  assert.equal(calops.renewalLabel, "MTM");
  assert.deepEqual(contractYearWindow("mtm", null, "2026-12-21"), { start: "2026-01-01", end: "2026-12-21" });
  assert.equal(calops.contractStart, "2026-01-01");
  assert.equal(calops.contractEnd, "2026-12-21");

  const acme = report.clients.find((client) => client.slug === "acme-and-co");
  assert.equal(acme.jiraId, "200");
  assert.equal(acme.jiraKey, "");
  assert.equal(acme.renewalLabel, "Jun 1, 2026");
  assert.equal(acme.renewalMonth, 6);
  assert.equal(acme.contractStart, "2025-06-01");
  assert.equal(acme.contractEnd, "2026-06-01");

  assert.equal(report.entries.length, 1);
  assert.equal(report.entries[0].member, "Clara");
  assert.equal(report.entries[0].minutes, 60);
  assert.equal(report.entries[0].cost, 80);
  assert.equal(report.entries[0].taskId, "55");
  assert.equal(report.coverage.entryCount, 1);
  assert.equal(report.coverage.describedCount, 1);
  assert.equal(report.coverage.costedCount, 1);
  assert.equal(report.coverage.allocatedCount, 2);
  assert.equal(report.payingAllocatedHours, 18);
  assert.deepEqual(
    report.directory.map((client) => client.slug),
    ["acme-and-co", "calops"]
  );

  const filtered = filterProfitData(report, "calops");
  assert.equal(filtered.clients.length, 1);
  assert.equal(filtered.entries.length, 1);
  assert.equal(filtered.directory.length, 2);
  assert.equal(filtered.coverage.projectCount, 1);
  assert.deepEqual(allocationIdsForSlug(allocations, "calops"), ["100"]);
  assert.deepEqual(allocationIdsForSlug(allocations, "missing"), []);
});

test("profitability access fails closed without a session or Supabase config", async () => {
  assert.deepEqual(await assertProfitabilityAccess({}, ""), { ok: false, status: 401, error: "Sign in required" });
  assert.deepEqual(await assertProfitabilityAccess({}, "token"), {
    ok: false,
    status: 500,
    error: "Profitability is not configured",
  });
});

test("the profitability route requires a signed-in caller", async () => {
  const missing = mockRes();
  await handler({ method: "GET", headers: {}, query: {} }, missing);
  assert.equal(missing.statusCode, 401);
  assert.deepEqual(missing.body, { error: "Sign in required" });

  const options = mockRes();
  await handler({ method: "OPTIONS", headers: {}, query: {} }, options);
  assert.equal(options.statusCode, 204);

  const wrong = mockRes();
  await handler({ method: "POST", headers: {}, query: {} }, wrong);
  assert.equal(wrong.statusCode, 405);
});
