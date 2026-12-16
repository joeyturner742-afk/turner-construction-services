import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush";

const allowedOrigin = "https://joeyturner742-afk.github.io";
const bucket = "turner-customer-uploads";
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const maxFiles = 5;
const maxFileBytes = 8 * 1024 * 1024;
function hasValidImageSignature(type: string, bytes: Uint8Array): boolean {
  if (type === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
  if (type === "image/webp") return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP";
  if (type === "image/heic" || type === "image/heif") {
    if (bytes.length < 12 || String.fromCharCode(...bytes.slice(4,8)) !== "ftyp") return false;
    const brand = String.fromCharCode(...bytes.slice(8,12)).toLowerCase();
    return ["heic","heix","hevc","hevx","heim","heis","mif1","msf1","hevm","hevs"].includes(brand);
  }
  return false;
}
function assessRequest(name: string, phone: string, email: string, details: string, location: string): string[] {
  const text = [name, phone, email, details, location].join(" ");
  const reasons: string[] = [];
  const urls = text.match(/(?:https?:\/\/|www\.)[^\s<>()]+/gi) || [];
  if (urls.length) reasons.push("Contains external link(s); verify destination before opening.");
  if (urls.some(u => /bit\.ly|tinyurl|t\.co|is\.gd|cutt\.ly|rb\.gy|shorturl/i.test(u))) reasons.push("Uses a URL-shortening service.");
  if (/\b(verify (your )?(account|password)|reset (your )?password|wire transfer|gift cards?|crypto(currency)?|seed phrase|one[- ]time code|login credentials|urgent payment)\b/i.test(text)) reasons.push("Contains common phishing or payment-scam language.");
  if (/[\r\n]/.test(email) || (email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email))) reasons.push("Email address is malformed or contains header-like characters.");
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) reasons.push("Contains unusual control characters.");
  return [...new Set(reasons)];
}


const VAPID_PUBLIC_KEY = "BJsVb4SeiRcSPsLbvfewZSXtr7QfADrnjj1bhO-tnluL2HiPg8MCuFXYvrw13xTolNfZbET6hXRvrueEOMWEFpU";
function b64urlToBytes(value: string): Uint8Array {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const raw = atob(value.replace(/-/g, "+").replace(/_/g, "/") + padding);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
function bytesToB64url(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function vapidJwks(publicKey: string, privateKey: string) {
  const rawPublic = b64urlToBytes(publicKey);
  if (rawPublic.length !== 65 || rawPublic[0] !== 4) throw new Error("Invalid VAPID public key.");
  const x = bytesToB64url(rawPublic.slice(1, 33));
  const y = bytesToB64url(rawPublic.slice(33, 65));
  const d = bytesToB64url(b64urlToBytes(privateKey));
  return {
    publicKey: { kty: "EC", crv: "P-256", alg: "ES256", x, y, key_ops: ["verify"], ext: true },
    privateKey: { kty: "EC", crv: "P-256", alg: "ES256", x, y, d, key_ops: ["sign"], ext: true },
  };
}
async function sendOwnerPush(admin: ReturnType<typeof createClient>, payload: {title:string;body:string;url:string;tag?:string}) {
  const { data: privateKey, error: secretError } = await admin.rpc("get_tcs_vapid_private_key");
  if (secretError || !privateKey) {
    console.error("The server-only VAPID signing key is unavailable in Supabase Vault:", secretError?.message || "secret missing");
    return;
  }
  const { data: rows, error } = await admin.from("tcs_push_subscriptions").select("id,endpoint,keys");
  if (error || !rows?.length) { if (error) console.error("Could not load owner push subscriptions:", error.message); return; }
  try {
    const vapidKeys = await webpush.importVapidKeys(vapidJwks(VAPID_PUBLIC_KEY, privateKey), { extractable: false });
    const appServer = await webpush.ApplicationServer.new({ contactInformation: "mailto:joeyturner742@gmail.com", vapidKeys });
    for (const row of rows) {
      try {
        const subscriber = appServer.subscribe({
          endpoint: row.endpoint,
          keys: { p256dh: bytesToB64url(b64urlToBytes(row.keys.p256dh)), auth: bytesToB64url(b64urlToBytes(row.keys.auth)) },
        });
        await subscriber.pushTextMessage(JSON.stringify(payload), {});
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error("Push delivery failed:", error, JSON.stringify({type:error?.constructor?.name,name:error?.name,message,status:error?.status,statusCode:error?.statusCode,responseStatus:error?.response?.status,cause:error?.cause,ownKeys:error?Object.getOwnPropertyNames(error):[]}));
        if (error?.response?.status === 404 || error?.response?.status === 410 || /404|410|gone|expired/i.test(message)) await admin.from("tcs_push_subscriptions").delete().eq("id", row.id);
      }
    }
  } catch (error) {
    console.error("Push service initialization failed:", error instanceof Error ? error.message : "unknown");
  }
}


function json(data: unknown, status = 200, origin = allowedOrigin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
      "Vary": "Origin",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}


async function readBodyWithinLimit(req: Request, maxBytes: number): Promise<Uint8Array> {
  const reader = req.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('REQUEST_BODY_TOO_LARGE');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  return body;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  if (origin !== allowedOrigin) return new Response("Forbidden", { status: 403 });

  if (req.method === "OPTIONS") return json({ ok: true }, 200, origin);
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);

  try {
    const maxRequestBytes = 45 * 1024 * 1024;
    const declaredLengthHeader = req.headers.get('content-length');
    if (declaredLengthHeader && (!/^\d+$/.test(declaredLengthHeader) || Number(declaredLengthHeader) > maxRequestBytes)) {
      return json({ error: 'Please keep the total request and photo uploads under 45 MB.' }, 413, origin);
    }
    const url = Deno.env.get('SUPABASE_URL');
    const secretKeysRaw = Deno.env.get('SUPABASE_SECRET_KEYS');
    const secretKey = secretKeysRaw
      ? JSON.parse(secretKeysRaw)['default']
      : Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !secretKey) {
      console.error('Required Supabase server environment is unavailable.');
      return json({ error: 'The request service is not ready yet. Please call instead.' }, 503, origin);
    }

    const admin = createClient(url, secretKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const clientIp = req.headers.get('cf-connecting-ip')
      ?? req.headers.get('x-real-ip')
      ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      ?? 'unknown';
    const ipDigest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(clientIp));
    const ipHash = Array.from(new Uint8Array(ipDigest), b => b.toString(16).padStart(2, '0')).join('');
    const { data: allowed, error: limitError } = await admin.rpc('tcs_consume_rate_limit', {
      p_key_hash: ipHash,
      p_action: 'estimate_request',
      p_limit: 5,
      p_window_seconds: 21600,
    });
    if (limitError) {
      console.error('Estimate request rate-limit check failed:', limitError.message);
      return json({ error: 'The request service is temporarily unavailable. Please call 334-322-6149.' }, 503, origin);
    }
    if (!allowed) {
      return new Response(JSON.stringify({ error: 'For security, please wait before sending another estimate request. You can also call 334-322-6149.' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Retry-After': '21600', 'Vary': 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
      });
    }

    let form: FormData;
    try {
      const body = await readBodyWithinLimit(req, maxRequestBytes);
      form = await new Request(req.url, { method: 'POST', headers: req.headers, body }).formData();
    } catch (bodyError) {
      if (bodyError instanceof Error && bodyError.message === 'REQUEST_BODY_TOO_LARGE') {
        return json({ error: 'Please keep the total request and photo uploads under 45 MB.' }, 413, origin);
      }
      return json({ error: 'The request form could not be read. Please try again.' }, 400, origin);
    }
    if (String(form.get('company_website') ?? '').trim() !== '') {
      return json({ ok: true }, 200, origin);
    }

    const customerName = String(form.get('name') ?? '').trim();
    const phone = String(form.get('phone') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    const location = String(form.get('location') ?? '').trim();
    const projectType = String(form.get('type') ?? '').trim();
    const details = String(form.get('details') ?? '').trim();
    const photos = form.getAll('photos').filter((item): item is File => item instanceof File && item.size > 0);

    if (customerName.length < 2 || customerName.length > 120 || phone.length < 7 || phone.length > 30 || details.length > 4000) {
      return json({ error: 'Please check your name and phone number. Project details are optional and may be up to 4,000 characters.' }, 400, origin);
    }
    if (email.length > 200 || location.length > 200 || projectType.length > 100) {
      return json({ error: 'One of the fields is too long. Please shorten it and try again.' }, 400, origin);
    }
    if (photos.length > maxFiles) {
      return json({ error: 'Please attach no more than five photos.' }, 400, origin);
    }
    for (const photo of photos) {
      if (!allowedTypes.has(photo.type) || photo.size > maxFileBytes) {
        return json({ error: 'Photos must be JPG, PNG, WebP or HEIC files, no larger than 8 MB each.' }, 400, origin);
      }
    }

    const securityReasons = assessRequest(customerName, phone, email, details, location);
    for (const photo of photos) {
      const signature = new Uint8Array(await photo.slice(0, 16).arrayBuffer());
      if (!hasValidImageSignature(photo.type, signature)) return json({ error: "An uploaded photo does not match its claimed image format. Please choose a normal photo file." }, 400, origin);
    }
    if (photos.length) securityReasons.push("Photo attachment passed file-signature checks but has not received antivirus scanning; keep it quarantined until manually reviewed.");
    const securityStatus = securityReasons.length ? "flagged" : "clear";
    const uploadedPaths: string[] = [];

    for (const photo of photos) {
      const ext = ({
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/heic": "heic",
        "image/heif": "heif",
      } as Record<string, string>)[photo.type];
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await admin.storage.from(bucket).upload(path, photo, {
        contentType: photo.type,
        upsert: false,
      });
      if (error) {
        if (uploadedPaths.length) await admin.storage.from(bucket).remove(uploadedPaths);
        console.error("Photo upload failed:", error.message);
        return json({ error: "A photo could not be uploaded. Please try again or send your request without photos." }, 500, origin);
      }
      uploadedPaths.push(path);
    }

    const { error: insertError } = await admin.from("turner_customer_requests").insert({
      customer_name: customerName,
      phone,
      email: email || null,
      project_location: location || null,
      project_type: projectType || null,
      details,
      photo_paths: uploadedPaths,
      security_status: securityStatus,
      security_reasons: securityReasons,
      security_checked_at: new Date().toISOString(),
    });

    if (insertError) {
      if (uploadedPaths.length) await admin.storage.from(bucket).remove(uploadedPaths);
      console.error("Request save failed:", insertError.message);
      return json({ error: "Your request could not be saved. Please call 334-322-6149." }, 500, origin);
    }

    await sendOwnerPush(admin, {
      title: securityStatus === "flagged" ? "⚠ Request needs security review" : "New Turner estimate request",
      body: securityStatus === "flagged" ? "A customer request was held for your review. Do not open its links or photos until checked." : "A new request"+(customerName ? " from "+customerName : "")+(uploadedPaths.length ? " includes "+uploadedPaths.length+" customer photo(s)." : " is waiting in your Owner Dashboard."),
      url: "https://joeyturner742-afk.github.io/turner-construction-services/owner.html",
      tag: "tcs-request-"+Date.now(),
    });
    return json({ ok: true, message: "Your project request was sent to Turner Construction Services." }, 200, origin);
  } catch (error) {
    console.error("Request handler error:", error instanceof Error ? error.message : "unknown");
    return json({ error: "Something went wrong. Please try again or call 334-322-6149." }, 500, origin);
  }
});
