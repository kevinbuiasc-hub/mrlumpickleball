/**
 * MR LUM Pickleball - Cloudflare Worker
 * /api/views: article view counter; /api/contact: protected contact form gateway.
 * Uses the existing VIEWS KV namespace with a separate contact-rate key prefix.
 */
const ALLOWED_ORIGIN = "https://mrlumpickleball.com";
const VISITOR_COOKIE = "mrlum_vid";
const DEDUPE_SECONDS = 24 * 60 * 60;
const CONTACT_RATE_WINDOW_SECONDS = 10 * 60;
const CONTACT_RATE_MAX = 5;
const CONTACT_FORM_MIN_AGE_MS = 3000;
const CONTACT_FORM_MAX_AGE_MS = 3 * 60 * 60 * 1000;

function response(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": ALLOWED_ORIGIN,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "vary": "Origin",
      ...extraHeaders,
    },
  });
}

function readCookie(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return match ? match[1] : null;
}

function normalizeVietnameseMobilePhone(value) {
  let phone = String(value || "").replace(/[\s().-]/g, "");
  if (phone.startsWith("+84")) phone = "0" + phone.slice(3);
  return /^0[35789][0-9]{8}$/.test(phone) ? phone : "";
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

async function handleContact(request, env) {
  if (request.method !== "POST") return response({ success: false }, 405, { allow: "POST, OPTIONS" });
  if (request.headers.get("Origin") !== ALLOWED_ORIGIN) return response({ success: false }, 403);
  if (!env.VIEWS || !env.TURNSTILE_SECRET_KEY || !env.APPS_SCRIPT_URL) {
    return response({ success: false, error: "Contact service is not configured" }, 503);
  }
  if (Number(request.headers.get("Content-Length") || 0) > 12000) {
    return response({ success: false }, 413);
  }

  let data;
  try { data = await request.json(); }
  catch { return response({ success: false }, 400); }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return response({ success: false }, 400);
  }

  if (typeof data.website === "string" && data.website.trim()) {
    return response({ success: false, error: "Invalid submission" }, 400);
  }

  const loadedAt = Number(data.formLoadedAt);
  const age = Date.now() - loadedAt;
  if (!Number.isFinite(loadedAt) || age < CONTACT_FORM_MIN_AGE_MS || age > CONTACT_FORM_MAX_AGE_MS) {
    return response({ success: false, error: "Form timing check failed" }, 400);
  }

  const name = String(data.name || "").trim().slice(0, 100);
  const phone = normalizeVietnameseMobilePhone(data.phone);
  const level = String(data.level || "").trim().slice(0, 80);
  const goal = String(data.goal || "").trim().slice(0, 160);
  const format = String(data.format || "").trim().slice(0, 80);
  const source = String(data.source || "Website MR LỤM – Trang liên hệ").trim().slice(0, 120);
  const note = String(data.note || "").trim().slice(0, 1000);
  const token = String(data.turnstileToken || "");
  if (!name || !phone || !token || token.length > 2048) {
    return response({ success: false, error: "Missing or invalid required fields" }, 400);
  }

  // Best-effort rate limit; KV is eventually consistent and not an atomic counter.
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const bucket = Math.floor(Date.now() / (CONTACT_RATE_WINDOW_SECONDS * 1000));
  const rateKey = "contact-rate:" + await sha256Hex(ip) + ":" + bucket;
  const count = Number(await env.VIEWS.get(rateKey) || 0);
  if (count >= CONTACT_RATE_MAX) return response({ success: false, error: "Rate limit exceeded" }, 429);
  await env.VIEWS.put(rateKey, String(count + 1), { expirationTtl: CONTACT_RATE_WINDOW_SECONDS + 60 });

  const verifyBody = new FormData();
  verifyBody.append("secret", env.TURNSTILE_SECRET_KEY);
  verifyBody.append("response", token);
  if (ip !== "unknown") verifyBody.append("remoteip", ip);

  let verification;
  try {
    const verifyResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: verifyBody,
      signal: AbortSignal.timeout(8000)
    });
    verification = await verifyResponse.json();
  } catch {
    return response({ success: false, error: "Verification service unavailable" }, 503);
  }
  if (!verification.success || verification.hostname !== "mrlumpickleball.com" || verification.action !== "contact") {
    return response({ success: false, error: "Turnstile verification failed" }, 403);
  }

  const formBody = new URLSearchParams({ name, phone, level, goal, format, source, note });
  try {
    const upstream = await fetch(env.APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: formBody.toString(),
      redirect: "follow",
      signal: AbortSignal.timeout(12000)
    });
    if (!upstream.ok) return response({ success: false, error: "Registration destination rejected request" }, 502);
    return response({ success: true });
  } catch {
    return response({ success: false, error: "Registration destination unavailable" }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/views" && url.pathname !== "/api/contact") return response({ error: "Not found" }, 404);
    if (request.headers.get("Origin") && request.headers.get("Origin") !== ALLOWED_ORIGIN) return response({ error: "Origin not allowed" }, 403);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "access-control-allow-origin": ALLOWED_ORIGIN,
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "content-type",
        "access-control-max-age": "86400",
        "vary": "Origin"
      }});
    }
    if (url.pathname === "/api/contact") return handleContact(request, env);

    if (request.method !== "GET" && request.method !== "POST") {
      return response({ error: "Method not allowed" }, 405, { allow: "GET, POST, OPTIONS" });
    }
    const slug = (url.searchParams.get("slug") || "").toLowerCase();
    if (!/^[a-z0-9-]{3,120}$/.test(slug)) return response({ error: "Invalid article slug" }, 400);
    if (!env.VIEWS) return response({ error: "KV binding VIEWS is not configured" }, 503);

    if (request.method === "GET") {
      const views = Number(await env.VIEWS.get("count:" + slug) || 0);
      return response({ slug, views });
    }

    let visitorId = readCookie(request, VISITOR_COOKIE);
    let setCookie = false;
    if (!visitorId || !/^[a-f0-9-]{20,50}$/i.test(visitorId)) {
      visitorId = crypto.randomUUID();
      setCookie = true;
    }
    const seenKey = "seen:" + slug + ":" + visitorId;
    const countKey = "count:" + slug;
    const alreadyCounted = await env.VIEWS.get(seenKey);
    if (!alreadyCounted) {
      const current = Number(await env.VIEWS.get(countKey) || 0);
      await env.VIEWS.put(countKey, String(current + 1));
      await env.VIEWS.put(seenKey, "1", { expirationTtl: DEDUPE_SECONDS });
    }
    const count = Number(await env.VIEWS.get(countKey) || 0);
    const headers = setCookie
      ? { "set-cookie": VISITOR_COOKIE + "=" + visitorId + "; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax" }
      : {};
    return response({ slug, views: count }, 200, headers);
  }
};
