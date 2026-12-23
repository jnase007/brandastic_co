/* eslint-env node */
import { assertProfitabilityAccess, getProfitability, getProfitabilityForSlug } from "../server/profitabilityData.js";

function bearer(req) {
  return String(req.headers.authorization || req.headers.Authorization || "").replace(/^Bearer\s+/i, "");
}

function slugFrom(req) {
  const raw = req.query?.slug;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === "string" ? value.trim() : "";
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
  const gate = await assertProfitabilityAccess(process.env, bearer(req));
  if (!gate.ok) {
    res.setHeader("Cache-Control", "private, no-store");
    res.status(gate.status).json({ error: gate.error });
    return;
  }
  try {
    const slug = slugFrom(req);
    const token = bearer(req);
    const data = slug ? await getProfitabilityForSlug(process.env, slug, token) : await getProfitability(process.env, token);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Vary", "Authorization");
    res.status(200).json(data);
  } catch (error) {
    res.setHeader("Cache-Control", "private, no-store");
    res.status(500).json({ error: error.message || "Tempo could not be loaded." });
  }
}

export const config = { maxDuration: 60 };
