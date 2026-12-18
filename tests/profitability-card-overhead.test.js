import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

const bounds = {
  asOf: "2026-12-18",
  quarterStart: "2026-10-01",
  monthStart: "2026-12-01",
};

function client(partial) {
  return {
    budgetAmount: 0,
    allocatedHours: null,
    billableRate: null,
    renewalKind: "mtm",
    renewalDate: null,
    renewalMonth: 1,
    renewalLabel: "Month to month",
    contractStart: "2026-01-01",
    contractEnd: "2026-12-31",
    ...partial,
  };
}

const data = {
  clients: [
    client({
      slug: "northwind",
      name: "Northwind",
      allocatedHours: 10,
      billableRate: 175,
      budgetAmount: 1750,
    }),
    client({
      slug: "harbor",
      name: "Harbor Dental",
      allocatedHours: 20,
      billableRate: 180,
      budgetAmount: 3600,
    }),
    client({
      slug: "side-project",
      name: "Side Project",
      allocatedHours: 8,
      billableRate: null,
    }),
  ],
  directory: [
    { slug: "northwind", name: "Northwind" },
    { slug: "harbor", name: "Harbor Dental" },
    { slug: "side-project", name: "Side Project" },
  ],
  entries: [
    {
      id: "1",
      clientSlug: "northwind",
      date: "2026-12-04",
      member: "Alex Rivera",
      taskId: "t1",
      task: "Design",
      description: "Homepage",
      minutes: 180,
      cost: 120,
    },
    {
      id: "2",
      clientSlug: "harbor",
      date: "2026-12-08",
      member: "Alex Rivera",
      taskId: "t2",
      task: "Copy",
      description: "Landing page",
      minutes: 90,
      cost: 60,
    },
  ],
  bounds,
  coverage: {
    projectCount: 2,
    entryCount: 2,
    describedCount: 2,
    costedCount: 2,
    allocatedCount: 2,
  },
  costRates: [{ name: "Alex Rivera", hourly: 40, workerType: "employee", weeklyCapacity: 40 }],
  monthlyOverhead: 40000,
  payingAllocatedHours: 732,
  roster: ["Alex Rivera"],
};

function page(ProfitabilityDashboard, view, slug, range) {
  return renderToString(
    React.createElement(
      MemoryRouter,
      { initialEntries: [slug ? `/profitability/${slug}?range=${range}` : `/profitability?range=${range}`] },
      React.createElement(ProfitabilityDashboard, {
        data,
        view,
        slug,
        range,
      })
    )
  );
}

function cardBlock(html, name) {
  const start = html.indexOf(`<strong>${name}</strong>`);
  assert.notEqual(start, -1, `${name} card`);
  const end = html.indexOf("</a>", start);
  assert.notEqual(end, -1, `${name} card end`);
  return html.slice(start, end);
}

function labeledAmount(block, label) {
  const match = block.match(new RegExp(`<em>([^<]*)</em>\\s*${label}`));
  assert.ok(match, `${label} in ${block}`);
  return match[1];
}

function detailOverhead(html) {
  const match = html.match(/<span>\s*Overhead\s*<\/span>\s*<strong>([^<]*)<\/strong>/);
  assert.ok(match, "detail overhead");
  return match[1];
}

test("overview cards show the same overhead as the client detail", { timeout: 60000 }, async () => {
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
    const dashboard = await server.ssrLoadModule("/src/components/ProfitabilityDashboard.tsx");
    const profitLib = await server.ssrLoadModule("/src/lib/profitability.ts");
    const { ProfitabilityDashboard } = dashboard;
    const { directProfit, proratePeriodProfit, formatMoney } = profitLib;

    for (const range of ["month", "quarter", "year"]) {
      const overview = page(ProfitabilityDashboard, "overview", "", range);
      const detail = page(ProfitabilityDashboard, "client", "northwind", range);
      const card = cardBlock(overview, "Northwind");
      const raw = directProfit(
        [data.clients[0]],
        data.entries.filter((entry) => entry.clientSlug === "northwind"),
        data.costRates,
        range,
        bounds,
        data.monthlyOverhead,
        data.payingAllocatedHours
      );
      const expected = range === "year" ? raw : proratePeriodProfit(raw, range, bounds);
      const expectedMoney = formatMoney(expected.overhead);

      assert.equal(labeledAmount(card, "Overhead"), expectedMoney);
      assert.equal(detailOverhead(detail), expectedMoney);
      assert.equal(labeledAmount(card, "Profit"), expected.profit == null ? "—" : formatMoney(expected.profit));
      assert.match(card, /Margin/);
      assert.doesNotMatch(card, /allocated hours/);

      const missing = cardBlock(overview, "Side Project");
      assert.equal(labeledAmount(missing, "Overhead"), "—");
      assert.equal(labeledAmount(missing, "Profit"), "—");
      assert.match(missing, /Margin/);
    }

    const month = page(ProfitabilityDashboard, "overview", "", "month");
    assert.match(cardBlock(month, "Harbor Dental"), /Overhead/);
    const totalStart = month.indexOf("pr-card-total");
    const totalEnd = month.indexOf("</article>", totalStart);
    assert.notEqual(totalStart, -1);
    assert.match(month.slice(totalStart, totalEnd), /All Clients \(minus Brandastic\)/);
    assert.doesNotMatch(month.slice(totalStart, totalEnd), /Overhead/);
  } finally {
    console.error = originalError;
    await server.close();
  }
});
