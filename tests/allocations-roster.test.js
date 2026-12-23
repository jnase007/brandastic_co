import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { BRAND_CARE_SEED } from "../src/lib/brandCareSeed.js";
import {
  allocationsFromRoster,
  loadAllocations,
  loadBrandCareRosterRows,
  payingAllocatedHours,
} from "../server/teamPerformanceData.js";

const RETAINER_SHEET_ID = "1boM2Noiiwyrxby2li49DoHxY_Jbkim0FsTKnjRX1GUI";

test("roster rows map onto the retainer allocation shape", () => {
  const allocations = allocationsFromRoster([
    {
      client: "CalOps",
      jira: "10445",
      allocated: "120",
      rate: "$150",
      renewal: "6/10/2027",
    },
    {
      client: "Brandastic",
      jira: "10251",
      allocated: "170",
      rate: "",
      renewal: "MTM",
    },
    {
      client: "No Jira Yet",
      jira: "",
      allocated: "10",
      rate: "$175",
      renewal: "1/1/2027",
    },
  ]);

  assert.equal(allocations.size, 2);
  assert.deepEqual(allocations.get("10445"), {
    name: "CalOps",
    hours: 120,
    renewal: { kind: "date", date: "2027-06-10" },
    billableRate: 150,
  });
  assert.deepEqual(allocations.get("10251"), {
    name: "Brandastic",
    hours: 170,
    renewal: { kind: "mtm" },
    billableRate: null,
  });
  assert.equal(payingAllocatedHours(allocations), 120);
});

test("duplicate Jira ids combine names and hours the same way the sheet loader did", () => {
  const allocations = allocationsFromRoster([
    { client: "Nordic Sauna PPC", jira: "13370", allocated: "10", rate: "$175", renewal: "" },
    { client: "Nordic Extra", jira: "13370", allocated: "4", rate: "$180", renewal: "4/3/2027" },
  ]);

  assert.equal(allocations.size, 1);
  assert.deepEqual(allocations.get("13370"), {
    name: "Nordic Sauna PPC / Nordic Extra",
    hours: 14,
    renewal: { kind: "date", date: "2027-04-03" },
    billableRate: 175,
  });
});

test("hours, money, and two-digit renewal years keep the previous parsing rules", () => {
  const allocations = allocationsFromRoster([
    { client: "Hours Co", jira: "1", allocated: "12.5", rate: "$1,200", renewal: "4/1/27" },
    { client: "Zero Hours", jira: "2", allocated: "0", rate: "0", renewal: "not a date" },
    { client: "Blank", jira: "3", allocated: "", rate: "", renewal: "  mtm  " },
  ]);

  assert.deepEqual(allocations.get("1"), {
    name: "Hours Co",
    hours: 12.5,
    renewal: { kind: "date", date: "2027-04-01" },
    billableRate: 1200,
  });
  assert.deepEqual(allocations.get("2"), {
    name: "Zero Hours",
    hours: null,
    renewal: { kind: "unknown" },
    billableRate: null,
  });
  assert.deepEqual(allocations.get("3"), {
    name: "Blank",
    hours: null,
    renewal: { kind: "mtm" },
    billableRate: null,
  });
});

test("every seeded Brand Care client currently has a Jira project id", () => {
  const missing = BRAND_CARE_SEED.filter((row) => !String(row.jira || "").trim()).map((row) => row.client);
  assert.deepEqual(missing, []);
  const allocations = allocationsFromRoster(BRAND_CARE_SEED);
  assert.equal(allocations.size, BRAND_CARE_SEED.length);
  assert.equal(allocations.get("10445")?.name, "CalOps");
  assert.equal(allocations.get("10445")?.hours, 120);
  assert.equal(allocations.get("10445")?.billableRate, 150);
});

test("loadAllocations reads roster rows instead of a spreadsheet", async () => {
  const allocations = await loadAllocations({}, "token", async () => [
    { client: "Friar Tux", jira: "10047", allocated: "55", rate: "$153", renewal: "4/10/2027" },
  ]);
  assert.equal(allocations.get("10047")?.name, "Friar Tux");
  assert.equal(allocations.get("10047")?.hours, 55);
  assert.equal(allocations.get("10047")?.billableRate, 153);
});

test("roster reads fail closed without a session or Supabase config", async () => {
  await assert.rejects(() => loadBrandCareRosterRows({}, "token"), /not configured/);
  await assert.rejects(
    () => loadBrandCareRosterRows({ VITE_SUPABASE_URL: "https://example.supabase.co", VITE_SUPABASE_ANON_KEY: "anon" }, ""),
    /Sign in required/
  );
});

test("the retainer Google Sheet is no longer referenced by app code", () => {
  const roots = ["api", "server", "src", "vite.config.js"];
  const hits = [];
  const walk = (path) => {
    const stats = readdirSync(path, { withFileTypes: true });
    for (const entry of stats) {
      const next = join(path, entry.name);
      if (entry.isDirectory()) walk(next);
      else if (/\.(js|jsx|ts|tsx)$/.test(entry.name) && readFileSync(next, "utf8").includes(RETAINER_SHEET_ID)) {
        hits.push(next);
      }
    }
  };
  for (const root of roots) {
    if (root.endsWith(".js")) {
      if (readFileSync(root, "utf8").includes(RETAINER_SHEET_ID)) hits.push(root);
    } else walk(root);
  }
  assert.deepEqual(hits, []);
});
