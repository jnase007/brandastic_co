import { getTeamPerformance } from "../server/teamPerformanceData.js";
import { assertHoursAccess } from "../server/teamAccess.js";

function bearer(req) {
  return String(req.headers.authorization || req.headers.Authorization || "").replace(/^Bearer\s+/i, "");
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
    res.status(204).end();
    return;
  }
  if (req.method !== "GET") {
    res.status(405).end();
    return;
  }
  const gate = await assertHoursAccess(process.env, bearer(req));
  if (!gate.ok) {
    res.setHeader("Cache-Control", "private, no-store");
    res.status(gate.status).json({ error: gate.error });
    return;
  }
  try {
    const from = typeof req.query?.from === "string" ? req.query.from : "";
    const data = await getTeamPerformance(process.env, from, bearer(req));
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Vary", "Authorization");
    res.status(200).json(data);
  } catch (error) {
    res.setHeader("Cache-Control", "private, no-store");
    res.status(500).json({ error: error.message || "Tempo could not be loaded." });
  }
}

export const config = { maxDuration: 60 };
