/**
 * MR LUM Pickleball - article view counter
 * Calls the same-origin Cloudflare Worker and renders the total below article metadata.
 */
(function () {
  "use strict";

  function getArticleSlug() {
    const canonical = document.querySelector('link[rel="canonical"]');
    const source = canonical && canonical.href ? canonical.href : window.location.href;
    const path = new URL(source, window.location.origin).pathname;
    const parts = path.split("/").filter(Boolean);
    const slug = parts[parts.length - 1] || "";
    return /^[a-z0-9-]{3,120}$/i.test(slug) ? slug.toLowerCase() : "";
  }

  async function loadViewCount() {
    const meta = document.getElementById("post-meta-line");
    if (!meta || document.getElementById("mrlum-view-count")) return;

    const slug = getArticleSlug();
    if (!slug) return;

    const counter = document.createElement("span");
    counter.id = "mrlum-view-count";
    counter.setAttribute("aria-live", "polite");
    counter.style.cssText = "display:block;margin-top:5px;color:#C6EA54;font-size:11px;font-weight:600;letter-spacing:.02em";
    counter.textContent = "Đang tải lượt xem…";
    meta.insertAdjacentElement("afterend", counter);

    try {
      const response = await fetch("/api/views?slug=" + encodeURIComponent(slug), {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "accept": "application/json" }
      });
      if (!response.ok) throw new Error("Counter unavailable");
      const data = await response.json();
      if (!Number.isFinite(data.views)) throw new Error("Invalid counter response");
      counter.textContent = "Lượt xem: " + new Intl.NumberFormat("vi-VN").format(data.views);
    } catch (error) {
      counter.remove();
      // Counter failures should never affect article rendering or SEO.
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadViewCount, { once: true });
  } else {
    loadViewCount();
  }
})();
