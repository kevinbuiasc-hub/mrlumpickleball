/**
 * MR LUM Pickleball - privacy-friendly article view counter
 * Cloudflare Worker route: mrlumpickleball.com/api/*
 * KV binding: VIEWS
 */
const ALLOWED_ORIGIN = "https://mrlumpickleball.com";
const VISITOR_COOKIE = "mrlum_vid";
const DEDUPE_SECONDS = 24 * 60 * 60;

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname !== "/api/views") {
      return response({ error: "Not found" }, 404);
    }

    if (request.headers.get("Origin") && request.headers.get("Origin") !== ALLOWED_ORIGIN) {
      return response({ error: "Origin not allowed" }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": ALLOWED_ORIGIN,
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400",
          "vary": "Origin",
        },
      });
    }

    if (request.method !== "GET" && request.method !== "POST") {
      return response({ error: "Method not allowed" }, 405, { allow: "GET, POST, OPTIONS" });
    }

    const slug = (url.searchParams.get("slug") || "").toLowerCase();
    if (!/^[a-z0-9-]{3,120}$/.test(slug)) {
      return response({ error: "Invalid article slug" }, 400);
    }
    if (!env.VIEWS) {
      return response({ error: "KV binding VIEWS is not configured" }, 503);
    }

    // GET reads the total without incrementing it; used by article listing cards.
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
  },
};
