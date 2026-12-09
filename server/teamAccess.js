import { createClient } from "@supabase/supabase-js";

const HOURS_EMAILS = ["justin@brandastic.com", "sandy@brandastic.com"];

export function hoursEmailAllowed(...emails) {
  return emails.some((email) => HOURS_EMAILS.includes(String(email || "").trim().toLowerCase()));
}

export async function assertHoursAccess(env, token) {
  if (!token) return { ok: false, status: 403, error: "forbidden" };
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const anon = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY;
  if (!url || !anon) return { ok: false, status: 500, error: "Team hours are not configured" };
  const supabase = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return { ok: false, status: 403, error: "forbidden" };
  const { data: profile } = await supabase.from("profiles").select("email").eq("id", data.user.id).maybeSingle();
  if (!hoursEmailAllowed(data.user.email, profile?.email)) {
    return { ok: false, status: 403, error: "forbidden" };
  }
  return { ok: true, email: String(data.user.email || profile?.email || "").trim().toLowerCase() };
}
