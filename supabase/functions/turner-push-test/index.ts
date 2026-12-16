import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush";

const allowedOrigin = "https://joeyturner742-afk.github.io";
const publicKey = "BJsVb4SeiRcSPsLbvfewZSXtr7QfADrnjj1bhO-tnluL2HiPg8MCuFXYvrw13xTolNfZbET6hXRvrueEOMWEFpU";
const headers = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Vary": "Origin",
};
function respond(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers });
}
function b64urlToBytes(value: string): Uint8Array {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const raw = atob(value.replace(/-/g, "+").replace(/_/g, "/") + padding);
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
function bytesToB64url(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function vapidJwks(privateKey: string) {
  const raw = b64urlToBytes(publicKey);
  if (raw.length !== 65 || raw[0] !== 4) throw new Error("The configured public VAPID key is invalid.");
  const x = bytesToB64url(raw.slice(1, 33));
  const y = bytesToB64url(raw.slice(33, 65));
  const d = bytesToB64url(b64urlToBytes(privateKey));
  return {
    publicKey: { kty: "EC", crv: "P-256", alg: "ES256", x, y, key_ops: ["verify"], ext: true },
    privateKey: { kty: "EC", crv: "P-256", alg: "ES256", x, y, d, key_ops: ["sign"], ext: true },
  };
}
function getServerKey(): string {
  try {
    const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
    if (raw) return JSON.parse(raw).default || "";
  } catch (_) {}
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (origin !== allowedOrigin) return new Response("Forbidden", { status: 403 });
  if (req.method === "OPTIONS") return respond({ ok: true });
  if (req.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  const auth = req.headers.get("Authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!token) return respond({ error: "Sign in required." }, 401);
  const url = Deno.env.get("SUPABASE_URL") || "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const serviceKey = getServerKey();
  if (!url || !anon || !serviceKey) return respond({ error: "Owner notification service is unavailable. Contact support." }, 503);

  try {
    const userClient = createClient(url, anon, {
      global: { headers: { Authorization: auth } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser(token);
    if (authError || !user || user.id !== "ddefae3b-2ef2-4138-82e2-968df3909c8f" ||
        user.email?.toLowerCase() !== "joeyturner742@gmail.com") {
      return respond({ error: "Owner access required." }, 403);
    }

    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: privateKey, error: secretError } = await admin.rpc("get_tcs_vapid_private_key");
    if (secretError || !privateKey) {
      console.error("The server-only VAPID signing key is unavailable in Supabase Vault:", secretError?.message || "secret missing");
      return respond({ error: "Phone push signing is not configured securely on the server." }, 503);
    }

    const { data: rows, error: rowsError } = await admin
      .from("tcs_push_subscriptions")
      .select("id, endpoint, keys")
      .eq("user_id", user.id)
      .limit(5);
    if (rowsError) {
      console.error("Could not read owner push subscription:", rowsError.message);
      return respond({ error: "The saved phone subscription could not be checked." }, 500);
    }
    if (!rows?.length) return respond({ error: "No phone subscription is registered for this owner login." }, 409);

    const vapidKeys = await webpush.importVapidKeys(vapidJwks(privateKey), { extractable: false });
    const appServer = await webpush.ApplicationServer.new({
      contactInformation: "mailto:joeyturner742@gmail.com",
      vapidKeys,
    });
    let delivered = 0;
    const failures: string[] = [];
    for (const row of rows) {
      try {
        const subscriber = appServer.subscribe({
          endpoint: row.endpoint,
          keys: {
            p256dh: bytesToB64url(b64urlToBytes(row.keys.p256dh)),
            auth: bytesToB64url(b64urlToBytes(row.keys.auth)),
          },
        });
        await subscriber.pushTextMessage(JSON.stringify({
          title: "Turner Owner",
          body: "Your Turner Construction Services phone alerts are working.",
          url: "https://joeyturner742-afk.github.io/turner-construction-services/owner.html",
          tag: "tcs-push-test-" + crypto.randomUUID(),
        }), {});
        delivered++;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Delivery failed";
        console.error("Owner push test delivery failed:", message);
        failures.push(message.slice(0, 180));
        if (/404|410|gone|expired/i.test(message)) {
          await admin.from("tcs_push_subscriptions").delete().eq("id", row.id);
        }
      }
    }
    if (delivered > 0) return respond({ ok: true, delivered, message: "The push provider accepted the test notification." });
    return respond({ error: "The push provider rejected the saved phone subscription. " + (failures[0] || "Delivery failed.") }, 502);
  } catch (error) {
    console.error("Owner push test failed:", error instanceof Error ? error.message : "unknown");
    return respond({ error: "The phone notification test failed on the server. Check the function logs." }, 500);
  }
});
