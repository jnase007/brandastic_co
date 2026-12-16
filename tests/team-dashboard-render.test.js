import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

const data = {
  clients: [
    {
      slug: "acme",
      name: "Acme Schools",
      budgetAmount: 1000,
      allocatedHours: 10,
      billableRate: 150,
      renewalKind: "mtm",
      renewalDate: null,
      renewalMonth: 1,
      renewalLabel: "Month to month",
      contractStart: "2026-01-01",
      contractEnd: "2026-12-31",
    },
  ],
  directory: [{ slug: "acme", name: "Acme Schools" }],
  entries: [
    {
      id: "1",
      clientSlug: "acme",
      date: "2026-12-02",
      member: "Alex Rivera",
      taskId: "t1",
      task: "Design",
      description: "Homepage",
      minutes: 120,
      cost: 80,
    },
  ],
  bounds: {
    asOf: "2026-12-16",
    quarterStart: "2026-10-01",
    monthStart: "2026-12-01",
  },
  coverage: {
    projectCount: 1,
    entryCount: 1,
    describedCount: 1,
    costedCount: 1,
    allocatedCount: 1,
  },
  costRates: [
    { name: "Alex Rivera", hourly: 40, workerType: "employee", weeklyCapacity: 40 },
    { name: "Sam Lee", hourly: 40, workerType: "employee", weeklyCapacity: 40 },
  ],
  monthlyOverhead: null,
  payingAllocatedHours: 10,
  roster: ["Alex Rivera", "Sam Lee"],
  reportSlugs: ["acme"],
};

function page(TeamDashboard, view, member, entry) {
  return renderToString(
    React.createElement(
      MemoryRouter,
      { initialEntries: [entry] },
      React.createElement(TeamDashboard, {
        data,
        view,
        member,
        range: "month",
      })
    )
  );
}

test("team hours pages render the month range", { timeout: 60000 }, async () => {
  // Sam Lee has no logged hours, so the month axis is built by spanMonths and
  // monthAxisLabel. Those calls used to throw and blank the team pages.
  const server = await createServer({
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
  });
  const originalError = console.error;
  console.error = (...args) => {
    const text = args.map((item) => String(item)).join(" ");
    if (text.includes("useLayoutEffect")) return;
    originalError(...args);
  };
  try {
    const mod = await server.ssrLoadModule("/src/components/TeamDashboard.tsx");
    const overview = page(mod.TeamDashboard, "overview", undefined, "/profitability/team");
    const withHours = page(mod.TeamDashboard, "person", "alex-rivera", "/profitability/team/alex-rivera");
    const withoutHours = page(mod.TeamDashboard, "person", "sam-lee", "/profitability/team/sam-lee");
    const year = page(mod.TeamDashboard, "overview", undefined, "/profitability/team?range=last-12");

    for (const html of [overview, withHours, withoutHours, year]) {
      assert.equal(html.includes("spanMonths is not defined"), false);
      assert.equal(html.includes("monthAxisLabel is not defined"), false);
      assert.match(html, /Monthly hours/);
      assert.match(html, /This month/);
      assert.match(html, /Showing /);
    }

    assert.match(overview, /Dec to date/);
    assert.match(overview, /Sam Lee/);
    assert.match(overview, /Alex Rivera/);
    assert.match(withHours, /Alex Rivera/);
    assert.match(withHours, /Dec to date/);
    assert.match(withoutHours, /Sam Lee/);
    assert.match(withoutHours, /Dec to date/);
    assert.match(year, /Last 12 months/);
    assert.match(year, /Jan/);
  } finally {
    console.error = originalError;
    await server.close();
  }
});
