// DRAFT: NOT DEPLOYED. Turns the owner's spoken orders into dashboard actions.
// Reads only what the signed-in owner's own page sends. Never touches the database except the daily counter.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "https://joeyturner742-afk.github.io",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Vary": "Origin",
};
const respond = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return respond({ error: "Not allowed" }, 405);
  const authorization = request.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return respond({ error: "Sign in first" }, 401);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: user, error: userError } = await db.auth.getUser(authorization.slice(7));
  if (userError || !user.user) return respond({ error: "Sign in first" }, 401);

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return respond({ error: "The AI is not set up yet" }, 503);

  const text = await request.text();
  if (text.length > 300_000) return respond({ error: "Too much at once" }, 413);
  let messages: { role: string; content: string }[];
  try {
    messages = JSON.parse(text).messages;
    const good = Array.isArray(messages) && messages.length > 0 && messages.length <= 8 &&
      messages.every((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content);
    if (!good) throw new Error("shape");
    messages = messages.map(({ role, content }) => ({ role, content }));
  } catch {
    return respond({ error: "Bad request" }, 400);
  }

  // The database decides who is the owner (including the two-step rule) and counts the day's use.
  const { data: allowed, error: allowError } = await db.rpc("turner_ai_allow");
  if (allowError) return respond({ error: "Not allowed" }, 403);
  if (!allowed) return respond({ error: "Daily limit reached" }, 429);

  try {
    const reply = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: Deno.env.get("TURNER_AI_MODEL") ?? "claude-haiku-5-5", max_tokens: 12000, messages }),
      signal: AbortSignal.timeout(100_000),
    });
    if (!reply.ok) {
      console.error("AI service answered", reply.status);
      return respond({ error: "The AI did not answer" }, reply.status === 429 ? 429 : 502);
    }
    const body = await reply.json();
    const said = (body.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
    return respond(JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1)));
  } catch (error) {
    console.error("AI request failed", (error as Error).name);
    return respond({ error: "The AI did not answer" }, 502);
  }
});
