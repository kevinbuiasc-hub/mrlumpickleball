# Redirects — MR LỤM Pickleball

## Hosting behavior

Production hosting is GitHub Pages (custom domain: `mrlumpickleball.com`). GitHub Pages does not read the Netlify/Cloudflare-style `_redirects` file and does not expose per-path server-side 301 rules for a plain static site.

The old-path folders in this repository therefore contain static HTML fallback pages. Each page uses:
- `<meta http-equiv="refresh" content="0;url=...">` for immediate navigation;
- `window.location.replace(...)` as a JavaScript fallback;
- a canonical URL pointing at the destination;
- `noindex,follow` and a normal clickable link if automatic navigation is unavailable.

These are client-side/static HTML redirects, **not HTTP 301**. The `_redirects` file is kept only as a route inventory for a future host that supports it.

## Legacy route inventory

| Legacy path | Destination |
|---|---|
| `/4-bai-tap-tu-cam-nhan-diem-tiep-xuc-bong-va-kiem-soat-mat-vot-tai-nha/` | `/kien-thuc.html` |
| `/4-nguyen-tac-di-chuyen-dong-bo-trong-danh-doi-soi-day-vo-hinh-1-5-2-m/` | `/bai-viet/4-nguyen-tac-di-chuyen-dong-bo-trong-danh-doi-soi-day-vo-hinh-1-5-2/` |
| `/5-loi-thuong-gap-voi-nguoi-moi-choi-pickleball-va-cach-sua-tan-goc/` | `/kien-thuc.html` |
| `/cam-nang-luat-giao-bong-cach-goi-diem-3-so-trong-danh-doi-chuan-quoc/` | `/bai-viet/cam-nang-luat-giao-bong-cach-goi-diem-3-so-trong-danh-doi-chuan-quoc-te/` |
| `/dink-chien-thuat-counter-phan-cong-nghe-thuat-kien-nhan-tren-luoi/` | `/kien-thuc.html` |
| `/drive-vs-third-shot-drop-khi-nao-tan-cong-khi-nao-kiem-soat/` | `/kien-thuc.html` |
| `/lam-chu-khu-vuc-non-volley-zone-kitchen-luat-2-nay-chuan-xac/` | `/kien-thuc.html` |
| `/vuot-qua-transition-zone-ky-thuat-reset-hoa-giai-bong-tan-cong/` | `/kien-thuc.html` |
| `/pickleball-la-gi-huong-dan-tim-hieu-mon-the-thao-pickleball/` | `/bai-viet/pickleball-la-gi-huong-dan-tim-hieu-mon-the-thao-pickleball/` |
| `/cam-nang-luat-giao-bong-cach-goi-diem-3-so-trong-danh-doi-chuan-quoc-te/` | `/bai-viet/cam-nang-luat-giao-bong-cach-goi-diem-3-so-trong-danh-doi-chuan-quoc-te/` |
| `/4-nguyen-tac-di-chuyen-dong-bo-trong-danh-doi-soi-day-vo-hinh-1-5-2/` | `/bai-viet/4-nguyen-tac-di-chuyen-dong-bo-trong-danh-doi-soi-day-vo-hinh-1-5-2/` |

## Live verification after deployment

1. Open each legacy URL in a private/incognito window. It should arrive at the destination article/page without a 404.
2. Confirm the destination page loads and its address bar shows the canonical path.
3. In DevTools → Network, enable **Preserve log**, reload the legacy URL, and inspect the first document request:
   - On GitHub Pages, expect a normal static document response (usually HTTP 200) followed by navigation to the destination.
   - Do not expect HTTP 301 from GitHub Pages.
4. To test server-side 301 after a CDN/edge redirect is configured, use:
   `curl -I https://mrlumpickleball.com/legacy-path/`
   A true permanent redirect should return `301` and a `Location:` header pointing to the destination. Repeat for each old path.
5. In Google Search Console, inspect the canonical destination URLs and resubmit `https://mrlumpickleball.com/sitemap.xml` after the deployment is live.

## Upgrade path for true 301

If true HTTP 301 responses are required, configure an edge service in front of the domain (such as Cloudflare Redirect Rules or a Worker). This requires DNS/proxy and TLS configuration at the domain provider; it is not activated by committing `_redirects` to this GitHub Pages repository. Test the apex and `www` host behavior before enabling redirects, and avoid redirect chains or loops.
