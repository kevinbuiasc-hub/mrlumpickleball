# MR LỤM Pickleball

Static website for MR LỤM Pickleball coaching, learning programs and educational articles.

## Main pages
- `index.html` — homepage and coaching overview
- `giao-trinh-newbie.html` — beginner 10-session curriculum
- `giao-trinh-nang-cao.html` — advanced 12-session curriculum
- `kien-thuc.html` — Pickleball knowledge hub
- `lien-he.html` — contact and booking
- `bai-viet/` — standalone educational articles

## SEO and routing
- `sitemap.xml` lists canonical pages and articles.
- `robots.txt` references the sitemap.
- Legacy paths have static HTML fallback pages with an immediate meta refresh, JavaScript redirect, canonical URL and a clickable fallback link.
- `_redirects` is retained as a route map for hosts that support that format. **GitHub Pages does not process this file.**
- See `REDIRECTS.md` for the redirect inventory, GitHub Pages limitations and live verification steps.
- Shared responsive styles are in `responsive.css`.

## Deployment
The production host is GitHub Pages with the custom domain in `CNAME`. GitHub Pages serves static files and does not provide configurable per-path HTTP 301 rules. The legacy HTML pages preserve visitor navigation and provide an immediate redirect signal to crawlers, but they are not HTTP 301 responses.

For actual server-side 301 responses, put a redirect-capable edge/CDN in front of the domain (for example, Cloudflare Redirect Rules or a Worker) and configure the DNS/proxy and TLS deliberately. Do not assume the `_redirects` file is active on GitHub Pages.

## Contact form anti-spam
- See `CLOUDFLARE-CONTACT-FORM-SETUP.md` for Turnstile, Worker secrets and deployment steps.
