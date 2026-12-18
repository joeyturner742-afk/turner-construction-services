import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://joeyturner742-afk.github.io";
const bucket = "tcs-shared-documents";
const ownerEmail = "joeyturner742@gmail.com";

function reply(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
      "Vary": "Origin",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  if (origin !== allowedOrigin) return new Response("Forbidden", { status: 403 });
  if (req.method === "OPTIONS") return reply({ ok: true });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const rawKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
    const serviceKey = rawKeys ? JSON.parse(rawKeys).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return reply({ error: "Secure document sharing is temporarily unavailable." }, 503);
    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const body = await req.json();

    if (body?.action === "create") {
      const token = (req.headers.get("authorization") || "").replace(/^Bearer\\s+/i, "");
      if (!token) return reply({ error: "Owner sign-in is required to create a document link." }, 401);
      const { data: userData, error: authError } = await admin.auth.getUser(token);
      if (authError || userData.user?.email?.toLowerCase() !== ownerEmail) return reply({ error: "Only the Turner account can create customer document links." }, 403);
      const path = String(body.path || "");
      if (!/^customer-documents\\/[0-9a-f-]{36}\\.html$/i.test(path)) return reply({ error: "The document path is invalid." }, 400);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await admin.from("tcs_document_shares").insert({ storage_path: path, expires_at: expiresAt }).select("id").single();
      if (error || !data?.id) {
        console.error("Share link creation failed:", error?.message || "No share id returned");
        return reply({ error: "A secure customer link could not be created." }, 500);
      }
      return reply({ shareId: data.id, expiresAt });
    }

    if (body?.action === "resolve") {
      const shareId = String(body.shareId || "");
      if (!/^[0-9a-f-]{36}$/i.test(shareId)) return reply({ error: "This document link is invalid." }, 400);
      const { data: share, error } = await admin.from("tcs_document_shares").select("storage_path,expires_at").eq("id", shareId).gt("expires_at", new Date().toISOString()).maybeSingle();
      if (error || !share) return reply({ error: "This document link has expired or is invalid. Contact Turner Construction Services for a new copy." }, 404);
      const { data: signed, error: signError } = await admin.storage.from(bucket).createSignedUrl(share.storage_path, 15 * 60);
      if (signError || !signed?.signedUrl) return reply({ error: "The secure document could not be opened. Please contact Turner Construction Services." }, 503);
      return reply({ url: signed.signedUrl });
    }

    return reply({ error: "Unknown document-link action." }, 400);
  } catch (error) {
    console.error("Document-share function failed:", error instanceof Error ? error.message : "unknown");
    return reply({ error: "The secure document service encountered an error." }, 500);
  }
});
