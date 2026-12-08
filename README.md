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
- `_redirects` preserves legacy article URLs and routes them to canonical article paths.
- Shared responsive styles are in `responsive.css`.

## Deployment
Deploy the repository root with a static hosting provider that supports the `_redirects` file, or configure equivalent 301 redirects on the chosen host.
