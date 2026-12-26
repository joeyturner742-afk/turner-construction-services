import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush";

const allowedOrigin = "https://joeyturner742-afk.github.io";
const bucket = "tcs-shared-documents";
const ownerId = "ddefae3b-2ef2-4138-82e2-968df3909c8f";
const consentText = "I have reviewed this estimate, including its scope of work, terms, and total price. I agree to the estimate shown and authorize Turner Construction Services to proceed subject to the stated terms.";

function reply(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: {
    "Content-Type": "application/json", "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Vary": "Origin", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"
  }});
}
async function contentHash(content: unknown) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(content || {})));
  return Array.from(new Uint8Array(bytes)).map((value) => value.toString(16).padStart(2, "0")).join("");
}
function validSignature(value: unknown) {
  return typeof value === "string" && value.length <= 180000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(value);
}
const pushKey = "BJsVb4SeiRcSPsLbvfewZSXtr7QfADrnjj1bhO-tnluL2HiPg8MCuFXYvrw13xTolNfZbET6hXRvrueEOMWEFpU";
const toBytes = (v: string) => Uint8Array.from(atob(v.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (v.length % 4)) % 4)), (c) => c.charCodeAt(0));
const toB64 = (v: Uint8Array) => btoa(String.fromCharCode(...v)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
// Dings the owner's phone. Never allowed to stop a customer from opening or signing.
async function tellOwner(admin: any, body: string) {
  try {
    const { data: secret } = await admin.rpc("get_tcs_vapid_private_key");
    const { data: rows } = await admin.from("tcs_push_subscriptions").select("endpoint,keys").limit(5);
    if (!secret || !rows?.length) return;
    const raw = toBytes(pushKey), part = { kty: "EC", crv: "P-256", alg: "ES256", x: toB64(raw.slice(1, 33)), y: toB64(raw.slice(33, 65)), ext: true };
    const vapidKeys = await webpush.importVapidKeys({ publicKey: { ...part, key_ops: ["verify"] }, privateKey: { ...part, d: toB64(toBytes(secret)), key_ops: ["sign"] } }, { extractable: false });
    const server = await webpush.ApplicationServer.new({ contactInformation: allowedOrigin + "/turner-construction-services/", vapidKeys });
    for (const row of rows) {
      try {
        await server.subscribe({ endpoint: row.endpoint, keys: { p256dh: toB64(toBytes(row.keys.p256dh)), auth: toB64(toBytes(row.keys.auth)) } })
          .pushTextMessage(JSON.stringify({ title: "Turner Construction", body, url: allowedOrigin + "/turner-construction-services/dashboard.html", tag: "tcs-paper-" + Date.now() }), {});
      } catch (error) { console.error("Paper alert was not delivered:", error instanceof Error ? error.message : "unknown"); }
    }
  } catch (error) { console.error("Paper alert failed:", error instanceof Error ? error.message : "unknown"); }
}
function later(work: Promise<unknown>) {
  const runtime = (globalThis as any).EdgeRuntime;
  if (runtime?.waitUntil) runtime.waitUntil(work);
}
async function noteOpened(admin: any, share: any) {
  try {
    const now = new Date().toISOString();
    const { data: first } = await admin.from("tcs_document_shares").update({ opened_at: now, last_opened_at: now, open_count: 1 }).eq("id", share.id).is("opened_at", null).select("id").maybeSingle();
    if (first) await tellOwner(admin, (String(share.customer_name || "").trim() || "Your customer") + (share.document_id ? " opened your estimate." : " opened what you sent."));
    else await admin.from("tcs_document_shares").update({ last_opened_at: now, open_count: Number(share.open_count || 0) + 1 }).eq("id", share.id);
  } catch (error) { console.error("Could not record an opened link:", error instanceof Error ? error.message : "unknown"); }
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
    if (!url || !serviceKey) return reply({ error: "Secure document service is temporarily unavailable." }, 503);
    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const body = await req.json();
    const action = String(body?.action || "");

    if (action === "create") {
      const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!token) return reply({ error: "Owner sign-in is required." }, 401);
      const { data: userData, error: authError } = await admin.auth.getUser(token);
      if (authError || userData.user?.id !== ownerId) return reply({ error: "Only the Turner owner can create customer links." }, 403);
      const path = String(body.path || ""), documentId = String(body.documentId || "");
      if (!/^customer-documents\/[0-9a-f-]{36}\.html$/i.test(path) || !/^[0-9a-f-]{36}$/i.test(documentId)) return reply({ error: "The document reference is invalid." }, 400);
      const { data: doc, error: docError } = await admin.from("turner_customer_documents").select("id,doc_type,content,status,updated_at").eq("id", documentId).is("request_id", null).maybeSingle();
      if (docError || !doc) return reply({ error: "The saved Turner document could not be found." }, 404);
      if (doc.doc_type !== "Estimate") {
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        const { data, error } = await admin.from("tcs_document_shares").insert({ storage_path: path, expires_at: expiresAt, customer_name: String(doc.content?.customer?.name || "").slice(0,160) }).select("id").single();
        if (error || !data?.id) return reply({ error: "A secure customer link could not be created." }, 500);
        return reply({ shareId: data.id, expiresAt });
      }
      const total = Number(doc.content?.total ?? 0);
      if (!Number.isFinite(total) || total < 0 || Math.round(total * 100) !== Math.round(Number(body.expectedTotal) * 100)) return reply({ error: "The estimate total changed. Reopen the estimate and create a new customer link." }, 409);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await admin.from("tcs_document_shares").insert({
        storage_path: path, expires_at: expiresAt, document_id: documentId, expected_total: total, document_updated_at: doc.updated_at, document_content_hash: await contentHash(doc.content),
        customer_name: String(doc.content?.customer?.name || "").slice(0,160)
      }).select("id").single();
      if (error || !data?.id) return reply({ error: "A secure signing link could not be created." }, 500);
      return reply({ shareId: data.id, expiresAt });
    }

    if (action === "resolve" || action === "customer-sign") {
      const shareId = String(body.shareId || "");
      if (!/^[0-9a-f-]{36}$/i.test(shareId)) return reply({ error: "This document link is invalid." }, 400);
      const { data: share, error } = await admin.from("tcs_document_shares").select("id,storage_path,expires_at,document_id,expected_total,customer_name,customer_signature,customer_signed_at,owner_signature,owner_signed_at,document_content_hash,open_count").eq("id", shareId).gt("expires_at", new Date().toISOString()).maybeSingle();
      if (error || !share) return reply({ error: "This secure document link has expired or is invalid." }, 404);
      if (!share.document_id) {
        if (action === "customer-sign") return reply({ error: "This document is view-only. Only estimate links support electronic signatures." }, 409);
        const { data: signed, error: signError } = await admin.storage.from(bucket).createSignedUrl(share.storage_path, 15 * 60);
        if (signError || !signed?.signedUrl) return reply({ error: "The secure document could not be opened." }, 503);
        if (body.owner !== true) later(noteOpened(admin, share));
        return reply({ url: signed.signedUrl });
      }
      const { data: doc } = await admin.from("turner_customer_documents").select("id,doc_type,content,title,updated_at").eq("id", share.document_id).maybeSingle();
      if (!doc || doc.doc_type !== "Estimate") return reply({ error: "The estimate associated with this link is unavailable." }, 404);
      if (action === "customer-sign") {
        if (await contentHash(doc.content) !== share.document_content_hash) return reply({ error: "This estimate was changed after the link was created. Ask Turner Construction Services for an updated estimate link." }, 409);
        if (share.customer_signature) return reply({ error: "This estimate has already been signed by the customer." }, 409);
        const name = String(body.name || "").trim().slice(0,160);
        const agreedTotal = Number(body.agreedTotal);
        if (name.length < 2 || !validSignature(body.signature) || !Number.isFinite(agreedTotal) ||
            Math.round(agreedTotal * 100) !== Math.round(Number(share.expected_total) * 100) ||
            body.consent !== true) return reply({ error: "Complete the name, signature, exact estimate total, and agreement checkbox before signing." }, 400);
        const signedAt = new Date().toISOString();
        const customerSignature = { name, signature: body.signature, agreed_total: Number(share.expected_total), consent_text: consentText, signed_at: signedAt, user_agent: String(req.headers.get("user-agent") || "").slice(0,300) };
        const { data: updated, error: updateError } = await admin.from("tcs_document_shares").update({ customer_name: name, customer_signature: customerSignature, customer_signed_at: signedAt }).eq("id", shareId).is("customer_signature", null).select("id").maybeSingle();
        if (updateError || !updated) return reply({ error: "This estimate was just signed or could not be saved. Refresh the page and check its status." }, 409);
        later(tellOwner(admin, name + " signed your estimate for $" + Number(share.expected_total).toLocaleString("en-US") + "."));
        return reply({ ok: true, customerSignedAt: signedAt });
      }
      const { data: signed, error: signError } = await admin.storage.from(bucket).createSignedUrl(share.storage_path, 15 * 60);
      if (signError || !signed?.signedUrl) return reply({ error: "The secure document could not be opened." }, 503);
      if (body.owner !== true) later(noteOpened(admin, share));
      return reply({ url: signed.signedUrl, estimateTotal: Number(share.expected_total), customerName: share.customer_name || doc.content?.customer?.name || "", customerSignature: share.customer_signature, customerSignedAt: share.customer_signed_at, ownerSignature: share.owner_signature, ownerSignedAt: share.owner_signed_at });
    }

    if (action === "owner-list") {
      const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!token) return reply({ error: "Owner sign-in is required." }, 401);
      const { data: userData, error: authError } = await admin.auth.getUser(token);
      if (authError || userData.user?.id !== ownerId) return reply({ error: "Only the Turner owner can see this." }, 403);
      const shareIds = (Array.isArray(body.shareIds) ? body.shareIds : []).filter((v: unknown) => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v)).slice(0, 200);
      if (!shareIds.length) return reply({ shares: [] });
      const { data, error } = await admin.from("tcs_document_shares").select("id,opened_at,last_opened_at,open_count,customer_signed_at,owner_signed_at,expires_at").in("id", shareIds);
      if (error) return reply({ error: "The list could not be loaded." }, 500);
      return reply({ shares: data || [] });
    }

    if (action === "owner-status" || action === "owner-sign") {
      const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!token) return reply({ error: "Owner sign-in is required." }, 401);
      const { data: userData, error: authError } = await admin.auth.getUser(token);
      if (authError || userData.user?.id !== ownerId) return reply({ error: "Only the Turner owner can countersign estimates." }, 403);
      const documentId = String(body.documentId || "");
      if (!/^[0-9a-f-]{36}$/i.test(documentId)) return reply({ error: "The estimate reference is invalid." }, 400);
      const { data: share } = await admin.from("tcs_document_shares").select("id,expected_total,customer_name,customer_signature,customer_signed_at,owner_signature,owner_signed_at,expires_at,document_updated_at,document_content_hash").eq("document_id", documentId).not("customer_signature", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!share) return reply({ error: "No customer-signed estimate is waiting for your signature." }, 404);
      const { data: currentDoc } = await admin.from("turner_customer_documents").select("content").eq("id", documentId).maybeSingle();
      if (!share.owner_signature && (!currentDoc || await contentHash(currentDoc.content) !== share.document_content_hash)) return reply({ error: "This estimate was changed after the customer signed it. Do not countersign it; send the customer a new estimate link for approval." }, 409);
      if (action === "owner-sign") {
        if (share.owner_signature) return reply({ error: "You have already countersigned this estimate." }, 409);
        if (!validSignature(body.signature)) return reply({ error: "Draw your signature before saving." }, 400);
        const signedAt = new Date().toISOString();
        const ownerSignature = { name: "Joey Turner", signature: body.signature, signed_at: signedAt };
        const { data: updated, error } = await admin.from("tcs_document_shares").update({ owner_signature: ownerSignature, owner_signed_at: signedAt }).eq("id", share.id).is("owner_signature", null).select("id").maybeSingle();
        if (error || !updated) return reply({ error: "The countersignature could not be saved. Refresh and check the document." }, 409);
        await admin.from("turner_customer_documents").update({ status: "Accepted", updated_at: signedAt }).eq("id", documentId).is("request_id", null);
        return reply({ ok: true, ownerSignedAt: signedAt });
      }
      return reply({ documentId, expectedTotal: Number(share.expected_total), customerName: share.customer_name, customerSignature: share.customer_signature, customerSignedAt: share.customer_signed_at, ownerSignature: share.owner_signature, ownerSignedAt: share.owner_signed_at });
    }
    return reply({ error: "Unknown document-signing action." }, 400);
  } catch (error) {
    console.error("Secure document signing failed:", error instanceof Error ? error.message : "unknown");
    return reply({ error: "The secure document service encountered an error." }, 500);
  }
});
