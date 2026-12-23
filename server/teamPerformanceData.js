import { createClient } from "@supabase/supabase-js";
import { clampSpan, isMonthKey, trailingMonths } from "../src/lib/teamMonths.js";
import { collapseWorklogs, isTempoAppName } from "./worklogCollapse.js";

const TEMPO_BASE = "https://api.tempo.io";
const COST_SHEET_CSV =
  "https://docs.google.com/spreadsheets/d/15tea60E_4d04GauxU7Sb4RYYnCIAifj0GWNAx3hmEQM/export?format=csv";
const OTHER_TRACKED_SLUG = "other-tracked";
const CACHE_MS = 10 * 60 * 1000;
const MAX_MONTHS = 36;

const cache = new Map();

export function losAngelesDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
}

export function quarterStartDate(asOf) {
  const [year, month] = asOf.split("-").map(Number);
  const startMonth = Math.floor((month - 1) / 3) * 3 + 1;
  return `${year}-${String(startMonth).padStart(2, "0")}-01`;
}

function historyStartFor(asOf, fromMonth) {
  const trailing = trailingMonths(asOf, 12);
  const requested = isMonthKey(fromMonth) ? clampSpan({ start: fromMonth, end: asOf.slice(0, 7) }, asOf, MAX_MONTHS).start : trailing.start;
  return requested < trailing.start ? `${requested}-01` : `${trailing.start}-01`;
}

export async function getTeamPerformance(env, fromMonth, token) {
  const asOf = losAngelesDate();
  const historyStart = historyStartFor(asOf, fromMonth);
  const key = `${historyStart}|${asOf}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  const data = await loadTeamPerformance(env, asOf, historyStart, token);
  cache.set(key, { at: Date.now(), data });
  return data;
}

async function loadTeamPerformance(env, asOf, historyStart, token) {
  const bounds = {
    asOf,
    quarterStart: quarterStartDate(asOf),
    monthStart: `${asOf.slice(0, 7)}-01`,
  };
  const [teams, allocations, costSheet, worklogs] = await Promise.all([
    tempoOffset(env, "/4/teams"),
    loadAllocations(env, token),
    loadCostSheet(),
    tempoOffset(env, `/4/worklogs?from=${historyStart}&to=${asOf}`),
  ]);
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
  const sheetByJira = sheetClients(allocations);
  const tempoIssues = new Map();

  const seen = new Set();
  const uniqueLogs = [];
  for (const worklog of worklogs) {
    const id = worklog.tempoWorklogId;
    if (id != null && seen.has(id)) continue;
    if (id != null) seen.add(id);
    if (!worklog.startDate || worklog.startDate < historyStart || worklog.startDate > asOf) continue;
    uniqueLogs.push(worklog);
  }

  const unresolved = [];
  const seenIssues = new Set();
  for (const worklog of uniqueLogs) {
    const issueId = worklog.issue?.id ? String(worklog.issue.id) : "";
    if (!issueId || seenIssues.has(issueId) || tempoIssues.has(issueId)) continue;
    seenIssues.add(issueId);
    unresolved.push(issueId);
  }
  const jiraIssues = await lookupJiraIssues(env, unresolved);

  const names = new Map();
  const nameRank = new Map();
  const remember = (slug, name, rank) => {
    if ((nameRank.get(slug) || 0) > rank) return;
    nameRank.set(slug, rank);
    names.set(slug, name);
  };
  for (const client of sheetByJira.values()) remember(client.slug, client.name, 3);

  const authors = await lookupJiraWorklogAuthors(env, uniqueLogs, memberNames);
  const collapsed = collapseWorklogs(uniqueLogs.map((worklog) => toCollapseLog(worklog, memberNames, authors)));
  const entries = [];
  const monthly = new Map();
  for (const worklog of collapsed) {
    const issueId = worklog.issueId || "";
    let project = issueId ? tempoIssues.get(issueId) : undefined;
    let rank = project ? 3 : 0;
    if (!project && issueId) {
      const jira = jiraIssues.get(issueId);
      const sheet = jira ? sheetByJira.get(jira.projectId) : undefined;
      if (sheet) {
        project = sheet;
        rank = 3;
      } else if (jira) {
        project = { slug: projectKeySlug(jira.key), name: jira.name || jira.key };
        rank = 2;
      }
    }
    if (!project) {
      project = namedFromNote(worklog.description || "");
      rank = project.slug === OTHER_TRACKED_SLUG ? 2 : 1;
    }
    remember(project.slug, project.name, rank);
    const description = (worklog.description || "").trim().slice(0, 300);
    const minutes = (Number(worklog.seconds) || 0) / 60;
    const member = worklog.member || "Unassigned";
    const month = worklog.date.slice(0, 7);
    const bucketKey = `${member}|${month}|${project.slug}`;
    const bucket = monthly.get(bucketKey) || {
      member,
      month,
      clientSlug: project.slug,
      clientName: project.name,
      minutes: 0,
    };
    bucket.minutes += minutes;
    bucket.clientName = project.name;
    monthly.set(bucketKey, bucket);
    entries.push({
      id: `team-${worklog.id}`,
      clientSlug: project.slug,
      date: worklog.date,
      member,
      taskId: issueId || "—",
      task: issueId ? "Jira issue" : "Untagged time",
      description: description || "No description in Tempo",
      minutes,
      cost: 0,
    });
  }

  const clients = clientsFromSheet(allocations);
  for (const [slug, name] of names) {
    if (clients.some((client) => client.slug === slug)) continue;
    clients.push(emptyClient(slug, name, historyStart, asOf));
  }
  clients.sort((a, b) => a.name.localeCompare(b.name));
  const reportSlugs = clientsFromSheet(allocations).map((client) => client.slug);

  return {
    clients,
    directory: clientsFromSheet(allocations).map((client) => ({ slug: client.slug, name: client.name })),
    entries,
    bounds,
    coverage: {
      projectCount: clients.length,
      entryCount: entries.length,
      describedCount: entries.filter((entry) => entry.description && entry.description !== "No description in Tempo").length,
      costedCount: 0,
      allocatedCount: clients.filter((client) => client.allocatedHours != null).length,
    },
    costRates: costSheet.rates,
    monthlyOverhead: costSheet.monthlyOverhead,
    payingAllocatedHours: payingAllocatedHours(allocations),
    roster,
    reportSlugs,
    monthly: {
      from: historyStart.slice(0, 7),
      to: asOf.slice(0, 7),
      rows: [...monthly.values()],
    },
    generatedAt: new Date().toISOString(),
  };
}

function sheetClients(allocations) {
  const used = new Set();
  const byJira = new Map();
  for (const [jiraId, allocation] of allocations) {
    const name = allocation.name || jiraId;
    let slug = slugify(name) || jiraId;
    if (used.has(slug)) slug = `${slug}-${jiraId}`;
    used.add(slug);
    byJira.set(jiraId, { slug, name });
  }
  return byJira;
}

function clientsFromSheet(allocations) {
  const clients = [];
  const used = new Set();
  for (const [jiraId, allocation] of allocations) {
    const name = allocation.name || jiraId;
    let slug = slugify(name) || jiraId;
    if (used.has(slug)) slug = `${slug}-${jiraId}`;
    used.add(slug);
    const renewal = allocation.renewal || { kind: "unknown" };
    const renewalDate = renewal.kind === "date" ? renewal.date || null : null;
    clients.push({
      slug,
      name,
      budgetAmount: 0,
      allocatedHours: allocation.hours ?? null,
      billableRate: allocation.billableRate ?? null,
      renewalKind: renewal.kind,
      renewalDate,
      renewalMonth: renewalDate ? Number(renewalDate.slice(5, 7)) : 0,
      renewalLabel: renewal.kind === "mtm" ? "MTM" : renewalDate || "—",
      contractStart: "",
      contractEnd: "",
    });
  }
  clients.sort((a, b) => a.name.localeCompare(b.name));
  return clients;
}

function emptyClient(slug, name, from, to) {
  return {
    slug,
    name,
    budgetAmount: 0,
    allocatedHours: null,
    billableRate: null,
    renewalKind: "unknown",
    renewalDate: null,
    renewalMonth: 0,
    renewalLabel: "—",
    contractStart: from,
    contractEnd: to,
  };
}

function namedFromNote(description) {
  const match = description.match(/work item\s+([A-Z][A-Z0-9]{1,12})-\d+/i);
  if (!match) return { slug: OTHER_TRACKED_SLUG, name: "Other tracked time" };
  const key = match[1].toUpperCase();
  return { slug: projectKeySlug(key), name: key };
}

function projectKeySlug(key) {
  return `key-${String(key || "").toLowerCase()}`;
}

export function payingAllocatedHours(allocations) {
  let total = 0;
  for (const allocation of allocations.values()) {
    if (allocation.hours != null && allocation.hours > 0 && allocation.billableRate != null && allocation.billableRate > 0) {
      total += allocation.hours;
    }
  }
  return total;
}

/** Map Brand Care roster rows onto the allocation shape Profitability already uses. */
export function allocationsFromRoster(rows) {
  const allocations = new Map();
  for (const row of rows || []) {
    const name = String(row?.client || "").trim();
    const projectId = String(row?.jira || "").trim();
    const parsedHours = Number.parseFloat(row?.allocated || "");
    const hours = Number.isFinite(parsedHours) && parsedHours > 0 ? parsedHours : null;
    const rate = parseMoney(row?.rate || "");
    const renewal = parseRenewal(String(row?.renewal || ""));
    if (!projectId) continue;
    const existing = allocations.get(projectId);
    if (!existing) {
      allocations.set(projectId, { name: name || projectId, hours, renewal, billableRate: rate });
      continue;
    }
    const names = [existing.name, name].filter(Boolean);
    const combined = (existing.hours || 0) + (hours || 0);
    allocations.set(projectId, {
      name: [...new Set(names)].join(" / "),
      hours: combined > 0 ? combined : null,
      renewal: existing.renewal.kind === "unknown" ? renewal : existing.renewal,
      billableRate: existing.billableRate ?? rate,
    });
  }
  return allocations;
}

export async function loadBrandCareRosterRows(env, token) {
  if (!token) throw new Error("Sign in required");
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const anon = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("Brand Care roster is not configured");
  const supabase = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await supabase
    .from("brand_care_roster")
    .select("client, jira, allocated, rate, renewal, sort_order, created_at")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message || "Could not load the Brand Care roster");
  return data || [];
}

export async function loadAllocations(env, token, loadRows = loadBrandCareRosterRows) {
  const rows = await loadRows(env, token);
  return allocationsFromRoster(rows);
}

export async function loadCostSheet() {
  try {
    const response = await fetch(COST_SHEET_CSV, { redirect: "follow" });
    if (!response.ok) return { rates: [], monthlyOverhead: null };
    const rates = [];
    let monthlyOverhead = null;
    for (const row of parseCsv(await response.text())) {
      const name = (row[0] || "").trim();
      const hourly = parseMoney(row[1] || "");
      if (name && hourly != null) rates.push({ name, hourly });
      const overhead = parseMoney(row[4] || "");
      if (monthlyOverhead == null && overhead != null && /overhead/i.test(row[3] || "")) monthlyOverhead = overhead;
    }
    return { rates, monthlyOverhead };
  } catch {
    return { rates: [], monthlyOverhead: null };
  }
}

function parseMoney(value) {
  const amount = Number.parseFloat(String(value).replace(/[$,]/g, ""));
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

function parseRenewal(value) {
  const text = value.trim();
  if (/^mtm$/i.test(text)) return { kind: "mtm" };
  const match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!match) return { kind: "unknown" };
  const month = Number(match[1]);
  const day = Number(match[2]);
  let year = Number(match[3]);
  if (year < 100) year += 2000;
  if (month < 1 || month > 12 || day < 1 || day > 31) return { kind: "unknown" };
  return { kind: "date", date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` };
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else quoted = false;
      } else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export function slugify(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function tempoGet(env, path) {
  const token = env.TEMPO_API_TOKEN;
  if (!token) throw new Error("TEMPO_API_TOKEN is not set");
  const response = await fetch(path.startsWith("http") ? path : `${TEMPO_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Tempo request failed (${response.status})`);
  return response.json();
}

export async function tempoOffset(env, path, limit = 1000) {
  const items = [];
  let offset = 0;
  while (offset <= 50000) {
    const separator = path.includes("?") ? "&" : "?";
    const page = await tempoGet(env, `${path}${separator}offset=${offset}&limit=${limit}`);
    const rows = page.results || [];
    items.push(...rows);
    if (rows.length < limit) break;
    offset += limit;
  }
  return items;
}

const JIRA_BATCH = 100;
const MIN_GAP_MS = 500;

function toCollapseLog(worklog, memberNames, authors) {
  const tempoAccount = worklog.author?.accountId || "";
  const jiraAuthor = authors.get(String(worklog.jiraWorklogId || "")) || authors.get(fallbackAuthorKey(worklog));
  const direct = memberNames.get(tempoAccount);
  let member = direct || "Unassigned";
  let tempoApp = false;
  if (!direct && jiraAuthor?.accountId && memberNames.has(jiraAuthor.accountId)) {
    member = memberNames.get(jiraAuthor.accountId);
    tempoApp = true;
  } else if (!direct) {
    tempoApp = !tempoAccount || isTempoAppName(jiraAuthor?.displayName) || Boolean(jiraAuthor && jiraAuthor.accountId !== tempoAccount);
  }
  return {
    id: worklog.tempoWorklogId,
    jiraWorklogId: worklog.jiraWorklogId || null,
    issueId: worklog.issue?.id ? String(worklog.issue.id) : "",
    date: worklog.startDate,
    startTime: worklog.startTime || "",
    seconds: Number(worklog.timeSpentSeconds) || 0,
    description: worklog.description || "",
    member,
    tempoApp,
    createdAt: worklog.createdAt || "",
  };
}

function fallbackAuthorKey(worklog) {
  const issueId = worklog.issue?.id ? String(worklog.issue.id) : "";
  return `issue:${issueId}|${worklog.startDate}|${Number(worklog.timeSpentSeconds) || 0}|${String(worklog.description || "").replace(/\s+/g, " ").trim().toLowerCase()}`;
}

async function lookupJiraWorklogAuthors(env, worklogs, memberNames) {
  const authors = new Map();
  const needs = worklogs.filter((log) => !memberNames.has(log.author?.accountId || ""));
  const ids = [...new Set(needs.map((log) => Number(log.jiraWorklogId)).filter((id) => id > 0))];
  const cloud = env.JIRA_CLOUD_ID;
  const email = env.JIRA_EMAIL;
  const token = env.JIRA_API_TOKEN;
  if (!cloud || !email || !token) return authors;
  const auth = Buffer.from(`${email}:${token}`).toString("base64");
  for (let index = 0; index < ids.length; index += 1000) {
    const chunk = ids.slice(index, index + 1000);
    try {
      const response = await fetch(`https://api.atlassian.com/ex/jira/${cloud}/rest/api/3/worklog/list`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ids: chunk }),
      });
      if (!response.ok) break;
      const rows = await response.json();
      for (const row of Array.isArray(rows) ? rows : []) {
        const accountId = row.author?.accountId || "";
        const displayName = row.author?.displayName || "";
        if (!row.id || !accountId || isTempoAppName(displayName)) continue;
        authors.set(String(row.id), { accountId, displayName });
      }
    } catch {
      break;
    }
  }
  const unresolvedIssues = [...new Set(needs.filter((log) => !authors.has(String(log.jiraWorklogId || "")) && log.issue?.id).map((log) => String(log.issue.id)))].slice(0, 120);
  for (let index = 0; index < unresolvedIssues.length; index += 4) {
    const chunk = unresolvedIssues.slice(index, index + 4);
    await Promise.all(chunk.map(async (issueId) => {
      let startAt = 0;
      while (startAt < 500) {
        const response = await fetch(`https://api.atlassian.com/ex/jira/${cloud}/rest/api/3/issue/${issueId}/worklog?startAt=${startAt}&maxResults=100`, {
          headers: { Authorization: `Basic ${auth}`, Accept: "application/json" },
        });
        if (!response.ok) return;
        const body = await response.json();
        const logs = body.worklogs || [];
        for (const row of logs) {
          const accountId = row.author?.accountId || "";
          const displayName = row.author?.displayName || "";
          if (!accountId || isTempoAppName(displayName)) continue;
          const started = String(row.started || "").slice(0, 10);
          const description = plainWorklogText(row.comment);
          const key = `issue:${issueId}|${started}|${Number(row.timeSpentSeconds) || 0}|${description.replace(/\s+/g, " ").trim().toLowerCase()}`;
          if (!authors.has(key)) authors.set(key, { accountId, displayName });
          if (row.id) authors.set(String(row.id), { accountId, displayName });
        }
        startAt += logs.length;
        if (!logs.length || startAt >= (body.total || 0)) return;
      }
    }));
  }
  return authors;
}

function plainWorklogText(comment) {
  if (!comment) return "";
  if (typeof comment === "string") return comment;
  const parts = [];
  const walk = (node) => {
    if (!node) return;
    if (typeof node.text === "string") parts.push(node.text);
    for (const child of node.content || []) walk(child);
  };
  walk(comment);
  return parts.join(" ");
}

export async function lookupJiraIssues(env, issueIds) {
  const found = new Map();
  const email = env.JIRA_EMAIL;
  const token = env.JIRA_API_TOKEN;
  const cloud = env.JIRA_CLOUD_ID;
  const ids = [...new Set(issueIds.filter((id) => /^\d+$/.test(id)))];
  if (!email || !token || !cloud || ids.length === 0) return found;
  const auth = Buffer.from(`${email}:${token}`).toString("base64");
  let lastCall = 0;
  const pace = async () => {
    const wait = MIN_GAP_MS - (Date.now() - lastCall);
    if (wait > 0) await delay(wait);
    lastCall = Date.now();
  };
  try {
    for (let index = 0; index < ids.length; index += JIRA_BATCH) {
      const chunk = ids.slice(index, index + JIRA_BATCH);
      const issues = await fetchJiraBatch(cloud, auth, chunk, pace);
      if (issues === "stop") break;
      for (const issue of issues) {
        const project = issue.fields?.project;
        const key = project?.key || issue.key?.split("-")[0] || "";
        if (!issue.id || !key) continue;
        found.set(issue.id, {
          projectId: String(project?.id || ""),
          key,
          name: (project?.name || key).trim(),
        });
      }
    }
  } catch (error) {
    console.error("Jira issue lookup failed", error instanceof Error ? error.message : "request failed");
  }
  return found;
}

async function fetchJiraBatch(cloud, auth, ids, pace, attempt = 0) {
  await pace();
  const response = await fetch(`https://api.atlassian.com/ex/jira/${cloud}/rest/api/3/issue/bulkfetch`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ issueIdsOrKeys: ids, fields: ["project", "key"] }),
  });
  if (response.status === 429) {
    if (attempt > 0) return "stop";
    const header = Number(response.headers.get("retry-after"));
    const wait = Number.isFinite(header) && header > 0 ? Math.min(header * 1000, 10000) : 2000;
    await delay(wait);
    return fetchJiraBatch(cloud, auth, ids, pace, attempt + 1);
  }
  if (response.status === 401 || response.status === 403) return "stop";
  if (!response.ok) return [];
  const body = await response.json();
  return body.issues || [];
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function earliestMonth(asOf, fromMonth) {
  return historyStartFor(asOf, fromMonth).slice(0, 7);
}
