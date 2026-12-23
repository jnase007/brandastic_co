import { createClient } from "@supabase/supabase-js";
import { hasAreaAccess } from "../src/lib/pageAccess.js";
import {
  loadAllocations,
  loadCostSheet,
  losAngelesDate,
  payingAllocatedHours,
  quarterStartDate,
  slugify,
  tempoOffset,
} from "./teamPerformanceData.js";

const CACHE_MS = 5 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const cache = new Map();

export async function assertProfitabilityAccess(env, token) {
  if (!token) return { ok: false, status: 401, error: "Sign in required" };
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const anon = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY;
  if (!url || !anon) return { ok: false, status: 500, error: "Profitability is not configured" };
  const supabase = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return { ok: false, status: 401, error: "Sign in required" };
  const { data: profile } = await supabase
    .from("profiles")
    .select("email, role, page_access")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!hasAreaAccess({ email: data.user.email }, profile, "profitability")) {
    return { ok: false, status: 403, error: "forbidden" };
  }
  return { ok: true };
}

export async function getProfitability(env, token) {
  const asOf = losAngelesDate();
  const key = `all|${asOf}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  const data = await loadProfitability(env, asOf, "", token);
  cache.set(key, { at: Date.now(), data });
  return data;
}

/** Client pages can ask for one slug. A warm full report is filtered instead of re-fetched. */
export async function getProfitabilityForSlug(env, slug, token) {
  const wanted = String(slug || "").trim();
  const asOf = losAngelesDate();
  const full = cache.get(`all|${asOf}`);
  if (full && Date.now() - full.at < CACHE_MS) {
    const filtered = filterProfitData(full.data, wanted);
    if (filtered.clients.length > 0) return filtered;
  }
  const key = `slug|${wanted}|${asOf}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  try {
    const data = await loadProfitability(env, asOf, wanted, token);
    cache.set(key, { at: Date.now(), data });
    return data;
  } catch {
    const data = await getProfitability(env, token);
    return filterProfitData(data, wanted);
  }
}

async function loadProfitability(env, asOf, slug = "", token) {
  const bounds = profitBounds(asOf);
  const [projects, teams, allocations, costSheet] = await Promise.all([
    tempoOffset(env, "/4/projects"),
    tempoOffset(env, "/4/teams"),
    loadAllocations(env, token),
    loadCostSheet(),
  ]);
  const { memberNames, roster } = await loadEmployeeRoster(env, teams);
  if (allocations.size === 0) {
    throw new Error("The Brand Care roster did not return any Jira project ids.");
  }
  let jiraIds = [...allocations.keys()];
  if (slug) {
    jiraIds = allocationIdsForSlug(allocations, slug);
    if (jiraIds.length === 0) throw new Error(`No retainer row matched slug "${slug}"`);
  }
  const projectByJira = indexProjects(projects);
  const rows = await mapPool(jiraIds, 8, async (jiraId) => {
    const project = projectByJira.get(jiraId);
    const allocation = allocations.get(jiraId);
    const renewal = allocation?.renewal ?? { kind: "unknown" };
    const renewalDate = renewal.kind === "date" ? renewal.date ?? null : null;
    const window = contractYearWindow(renewal.kind, renewalDate, asOf);
    const from = [bounds.quarterStart, bounds.monthStart, window?.start].filter(Boolean).sort()[0];
    const [labor, worklogs] = await Promise.all([
      project?.laborActuals?.self ? tempoOffset(env, project.laborActuals.self) : Promise.resolve([]),
      tempoOffset(env, `/4/worklogs?projectId=${jiraId}&from=${from}&to=${asOf}`),
    ]);
    return { jiraId, project, allocation, labor, worklogs };
  });
  return buildProfitabilityReport({ asOf, allocations, costSheet, roster, memberNames, rows });
}

async function loadEmployeeRoster(env, teams) {
  const employeeTeam =
    teams.find((team) => team.status === "ACTIVE" && /employee/i.test(team.name) && /dashboard/i.test(team.name)) ||
    teams.find((team) => team.status === "ACTIVE" && /employee/i.test(team.name));
  if (!employeeTeam) throw new Error("Tempo has no active Employees team.");
  const employeeMembers = await tempoOffset(env, `/4/teams/${employeeTeam.id}/members`);
  const memberNames = new Map(
    employeeMembers.flatMap((row) => {
      const accountId = row.member?.accountId || "";
      const name = row.memberships?.active?.role?.name || "";
      return accountId && name ? [[accountId, name]] : [];
    })
  );
  const roster = [...new Set(memberNames.values())].sort((a, b) => a.localeCompare(b));
  return { memberNames, roster };
}

function indexProjects(projects) {
  const projectByJira = new Map();
  for (const project of projects) {
    const jiraId = project.scope?.source?.reference;
    if (!jiraId) continue;
    const current = projectByJira.get(jiraId);
    if (!current || (project.status === "IN_PROGRESS" && current.status !== "IN_PROGRESS")) {
      projectByJira.set(jiraId, project);
    }
  }
  return projectByJira;
}

export function allocationIdsForSlug(allocations, slug) {
  const wanted = String(slug || "").trim().toLowerCase();
  return [...allocations.keys()].filter((jiraId) => {
    const allocation = allocations.get(jiraId);
    const name = allocation?.name || "";
    const idSlug = slugify(name) || jiraId;
    return idSlug === wanted || idSlug.startsWith(`${wanted}-`) || name.toLowerCase().includes(wanted.replace(/-/g, " "));
  });
}

export function profitBounds(asOf) {
  return {
    asOf,
    quarterStart: quarterStartDate(asOf),
    monthStart: `${asOf.slice(0, 7)}-01`,
  };
}

export function buildProfitabilityReport({ asOf, allocations, costSheet, roster, memberNames, rows }) {
  const bounds = profitBounds(asOf);
  const names = memberNames || new Map();
  const costByWorklog = new Map();
  for (const row of rows) {
    for (const labor of row.labor || []) {
      if (labor.worklogId) {
        costByWorklog.set(labor.worklogId, (costByWorklog.get(labor.worklogId) || 0) + (labor.cost?.value || 0));
      }
    }
  }

  const clients = [];
  const entries = [];
  const usedSlugs = new Set();
  let describedCount = 0;
  let costedCount = 0;

  for (const row of rows) {
    const sourceName = row.allocation?.name || (row.project ? shortName(row.project.name) : row.jiraId);
    let slug = slugify(sourceName) || row.jiraId;
    if (usedSlugs.has(slug)) slug = `${slug}-${row.jiraId}`;
    usedSlugs.add(slug);
    const renewal = row.allocation?.renewal ?? { kind: "unknown" };
    const renewalDate = renewal.kind === "date" ? renewal.date ?? null : null;
    const window = contractYearWindow(renewal.kind, renewalDate, asOf);
    clients.push({
      slug,
      name: sourceName,
      jiraId: String(row.jiraId || ""),
      jiraKey: String(row.project?.key || ""),
      budgetAmount: row.project?.budget?.amount?.value || 0,
      allocatedHours: row.allocation?.hours ?? null,
      renewalKind: renewal.kind,
      renewalDate,
      renewalMonth: renewalDate ? Number(renewalDate.slice(5, 7)) : 0,
      renewalLabel: renewalLabel(renewal.kind, renewalDate),
      contractStart: window?.start || "",
      contractEnd: window?.end || "",
      billableRate: row.allocation?.billableRate ?? null,
    });

    for (const worklog of row.worklogs || []) {
      if (!worklog.startDate || worklog.startDate > asOf) continue;
      const description = (worklog.description || "").trim().slice(0, 300);
      if (description) describedCount += 1;
      const cost = costByWorklog.get(worklog.tempoWorklogId) || 0;
      if (cost) costedCount += 1;
      const accountId = worklog.author?.accountId || "";
      const issueId = worklog.issue?.id ? String(worklog.issue.id) : "";
      entries.push({
        id: `${slug}-${worklog.tempoWorklogId}`,
        clientSlug: slug,
        date: worklog.startDate,
        member: names.get(accountId) || "Unassigned",
        taskId: issueId || "—",
        task: issueId ? "Jira issue" : "Untagged time",
        description: description || "No description in Tempo",
        minutes: (worklog.timeSpentSeconds || 0) / 60,
        cost,
      });
    }
  }

  clients.sort((a, b) => a.name.localeCompare(b.name));
  return {
    clients,
    directory: clientDirectory(allocations),
    entries,
    bounds,
    coverage: {
      projectCount: clients.length,
      entryCount: entries.length,
      describedCount,
      costedCount,
      allocatedCount: clients.filter((client) => client.allocatedHours != null).length,
    },
    costRates: costSheet?.rates || [],
    monthlyOverhead: costSheet?.monthlyOverhead ?? null,
    payingAllocatedHours: payingAllocatedHours(allocations),
    roster: roster || [],
  };
}

export function filterProfitData(data, slug) {
  const directory = data.directory?.length
    ? data.directory
    : data.clients.map((client) => ({ slug: client.slug, name: client.name }));
  const clients = data.clients.filter((client) => client.slug === slug);
  const entries = data.entries.filter((entry) => entry.clientSlug === slug);
  return {
    ...data,
    directory,
    clients,
    entries,
    coverage: {
      ...data.coverage,
      projectCount: clients.length,
      entryCount: entries.length,
      describedCount: entries.filter((entry) => entry.description && entry.description !== "No description in Tempo").length,
      costedCount: entries.filter((entry) => entry.cost > 0).length,
      allocatedCount: clients.filter((client) => client.allocatedHours != null).length,
    },
  };
}

export function contractYearWindow(kind, renewalDate, asOf) {
  if (kind === "mtm") return { start: shiftMonths(asOf, -11), end: asOf };
  if (kind === "date" && renewalDate) {
    const start = addDays(renewalDate, -365);
    return { start, end: renewalDate < asOf ? renewalDate : asOf };
  }
  return null;
}

function renewalLabel(kind, renewalDate) {
  if (kind === "mtm") return "MTM";
  if (kind === "date" && renewalDate) return formatSheetDate(renewalDate);
  return "—";
}

function formatSheetDate(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

function clientDirectory(allocations) {
  const usedSlugs = new Set();
  const directory = [];
  for (const [jiraId, allocation] of allocations) {
    const name = allocation.name || jiraId;
    let slug = slugify(name) || jiraId;
    if (usedSlugs.has(slug)) slug = `${slug}-${jiraId}`;
    usedSlugs.add(slug);
    directory.push({ slug, name, jiraId: String(jiraId) });
  }
  directory.sort((a, b) => a.name.localeCompare(b.name));
  return directory;
}

function shortName(name) {
  return String(name || "").replace(/\s*\(.*$/, "").replace(/\)+$/g, "").trim();
}

function addDays(iso, days) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function shiftMonths(iso, monthDelta) {
  const [year, month] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + monthDelta, 1));
  return date.toISOString().slice(0, 10);
}

async function mapPool(items, limit, fn) {
  const out = new Array(items.length);
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const current = index;
      index += 1;
      out[current] = await fn(items[current]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return out;
}
