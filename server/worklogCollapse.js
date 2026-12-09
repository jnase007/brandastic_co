/** Collapse Tempo worklogs so a person's hours count once. */

export function normalizeDescription(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function isTempoAppName(name) {
  return /tempo/i.test(String(name || ""));
}

function startMinute(log) {
  const match = String(log.startTime || "").match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function workIdentity(log) {
  return [
    log.issueId || "",
    log.date || "",
    log.startTime || "",
    Number(log.seconds) || 0,
    normalizeDescription(log.description),
  ].join("|");
}

function rank(log) {
  const named = log.member && log.member !== "Unassigned";
  if (named && !log.tempoApp) return 3;
  if (named) return 2;
  return 1;
}

function earlier(a, b) {
  const created = String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
  if (created) return created;
  return (Number(a.id) || 0) - (Number(b.id) || 0);
}

function prefer(a, b) {
  if (rank(a) !== rank(b)) return rank(b) - rank(a);
  return earlier(a, b);
}

function overlaps(appLog, humanLog) {
  if (!appLog.tempoApp || humanLog.tempoApp) return false;
  if (!appLog.issueId || appLog.issueId !== humanLog.issueId) return false;
  if (appLog.date !== humanLog.date) return false;
  if (normalizeDescription(appLog.description) !== normalizeDescription(humanLog.description)) return false;
  const a0 = startMinute(appLog);
  const b0 = startMinute(humanLog);
  if (a0 == null || b0 == null) return false;
  const a1 = a0 + (Number(appLog.seconds) || 0) / 60;
  const b1 = b0 + (Number(humanLog.seconds) || 0) / 60;
  return Math.min(a1, b1) - Math.max(a0, b0) > 0;
}

export function collapseWorklogs(logs) {
  const first = new Map();
  for (const log of logs || []) {
    if (!log || !(Number(log.seconds) > 0)) continue;
    const key = log.jiraWorklogId ? `jira:${log.jiraWorklogId}` : workIdentity(log);
    const existing = first.get(key);
    if (!existing || prefer(log, existing) < 0) first.set(key, log);
  }
  const byWork = new Map();
  for (const log of first.values()) {
    const key = workIdentity(log);
    const existing = byWork.get(key);
    if (!existing || prefer(log, existing) < 0) byWork.set(key, log);
  }
  const kept = [...byWork.values()];
  return kept.filter((log, index) => {
    if (!log.tempoApp) return true;
    return !kept.some((other, otherIndex) => otherIndex !== index && overlaps(log, other));
  });
}
