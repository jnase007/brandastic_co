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
      name: "Acme",
      budgetAmount: 0,
      allocatedHours: 10,
      billableRate: 150,
      renewalKind: "mtm",
      renewalDate: null,
      renewalMonth: 0,
      renewalLabel: "MTM",
      contractStart: "2026-01-01",
      contractEnd: "2026-12-21",
    },
  ],
  directory: [{ slug: "acme", name: "Acme" }],
  entries: [],
  bounds: { asOf: "2026-11-13", quarterStart: "2026-10-01", monthStart: "2026-11-01" },
  coverage: { projectCount: 1, entryCount: 0, describedCount: 0, costedCount: 0, allocatedCount: 1 },
  costRates: [],
  monthlyOverhead: null,
  payingAllocatedHours: 10,
  roster: [],
};

test("a failed refresh shows the cached as-of date on the retainers page", { timeout: 60000 }, async () => {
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
    const mod = await server.ssrLoadModule("/src/components/ProfitabilityDashboard.tsx");
    const html = renderToString(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/profitability"] },
        React.createElement(mod.ProfitabilityDashboard, {
          extra: React.createElement(
            "p",
            { className: "pr-stale", role: "status" },
            "Could not load profitability. Showing cached data through Nov 13, 2026."
          ),
          data,
          view: "client",
          slug: "acme",
          range: "month",
        })
      )
    );
    assert.match(html, /pr-stale/);
    assert.match(html, /Showing cached data through Nov 13, 2026/);
    assert.match(html, /Nov 1, 2026/);
    assert.match(html, /Nov 13, 2026/);
  } finally {
    console.error = originalError;
    await server.close();
  }
});
