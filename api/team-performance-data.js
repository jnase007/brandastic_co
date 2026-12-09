import { getTeamPerformance } from "../server/teamPerformanceData.js";

const ALLOW = new Set([
  "https://brandastic.co",
  "https://www.brandastic.co",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

function originOf(req) {
  return String(req.headers.origin || req.headers.Origin || "");
}

export default async function handler(req, res) {
  const origin = originOf(req);
  if (req.method === "OPTIONS") {
    if (!ALLOW.has(origin)) {
      res.status(403).end();
      return;
    }
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.status(204).end();
    return;
  }
  if (req.method !== "GET") {
    res.status(405).end();
    return;
  }
  if (!ALLOW.has(origin)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }
  try {
    const from = typeof req.query?.from === "string" ? req.query.from : "";
    const data = await getTeamPerformance(process.env, from);
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Cache-Control", "public, max-age=120, s-maxage=600, stale-while-revalidate=1800");
    res.status(200).json(data);
  } catch (error) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.status(500).json({ error: error.message || "Tempo could not be loaded." });
  }
}

export const config = { maxDuration: 60 };
