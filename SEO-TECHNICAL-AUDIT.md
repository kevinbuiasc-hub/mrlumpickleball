# Technical SEO Audit — MR LỤM Pickleball

**Audit date:** 2026-12-09  
**Scope:** Static source-code review of the GitHub Pages repository. This is not a live crawl and does not include Google Search Console or PageSpeed measurements.

## Changes in this implementation

- Shortened three article display titles while preserving their search intent:
  - Pickleball là gì? Luật chơi và cách bắt đầu
  - Luật giao bóng và cách gọi điểm Pickleball đôi
  - 4 nguyên tắc di chuyển đồng bộ khi đánh đôi
- Kept the article URL slugs unchanged.
- Set SEO titles to concise variants and shortened the generated brand suffix to `| MR LỤM`; the resulting title tags are within 60 characters for the audited article pages.
- Synchronized title data across the five standalone article templates and the knowledge hub.
- Corrected the Pickleball basics card image mapping to use its dedicated article thumbnail, and made the per-slug image map take priority over generic fallback images.
- Added dynamic Twitter title and description tags to article pages and static Twitter title/description tags to the main site pages.
- Added `CollectionPage` + `BreadcrumbList` to the knowledge hub.
- Added `ContactPage` + `BreadcrumbList` to the contact page.
- Added `Course` + `BreadcrumbList` to the two curriculum pages.
- Updated Article `dateModified` values and sitemap `lastmod` values for the content update.
- Added a preconnect hint for the repository image host where page images are served.

## Source checks passed

- Main pages and article pages declare Vietnamese as the document language.
- Audited pages have one canonical link and one page title.
- Audited pages have meta descriptions; article descriptions are within the 155-character implementation limit.
- `robots.txt` allows crawling and references the XML sitemap.
- The sitemap contains 10 canonical URLs and does not include the noindex `bai-viet.html` content engine.
- Article pages contain Article and BreadcrumbList JSON-LD. The knowledge hub, contact page and curriculum pages now contain page-appropriate structured data.
- Inline JavaScript and JSON-LD blocks parsed successfully in the source-level validation performed for this change.
- All inspected image elements have alt attributes. Content images in the curriculum pages use lazy loading; the homepage hero image is explicitly eager/high priority.

## Remaining risks and recommended next work

### P1 — Reduce JavaScript dependence in article rendering

The standalone article pages contain a duplicated `singlePostsData` content array and use JavaScript to render the article body, H1, metadata and related cards. This creates a maintenance risk: content changes must be synchronized across multiple HTML files. It also means the initial HTML response may contain less article content than the fully rendered page.

**Recommendation:** move article data into one canonical source and generate static, fully rendered HTML for each article during a build step. Keep the current URLs and canonical tags unchanged.

### P1 — Measure live Core Web Vitals

The repository includes large HTML documents, Tailwind's browser CDN runtime and third-party fonts/scripts. Source inspection alone cannot establish LCP, INP or CLS.

**Recommendation:** run PageSpeed Insights for the homepage, knowledge hub, both curriculum pages and representative article pages on mobile and desktop. Prioritize measured LCP/INP/CLS issues rather than applying speculative performance changes.

### P2 — Replace the Tailwind CDN runtime for production

Several pages load `https://cdn.tailwindcss.com`, which generates utility CSS in the browser.

**Recommendation:** introduce a controlled build process that compiles and minifies Tailwind CSS into a static asset, safelists any dynamically assembled classes, and removes unused utilities. Do not simply remove the CDN script before the compiled stylesheet is ready.

### P2 — Stabilize third-party article imagery

The curriculum pages reference images hosted on several external domains. Those images can change, become unavailable, or load slowly.

**Recommendation:** confirm usage rights, then self-host approved images in the repository, compress to WebP/AVIF, and provide intrinsic width/height to reduce layout shifts.

### P2 — Review legacy URL redirects

The project is hosted on GitHub Pages. GitHub Pages does not process the repository's `_redirects` file as HTTP 301 rules. Existing legacy folders use noindex HTML meta-refresh/JavaScript redirects.

**Recommendation:** keep the current fallback pages. If true server-side 301 redirects are required, configure a redirect-capable edge/CDN and verify each old URL returns HTTP 301 with a Location header. Avoid redirect chains.

### P1 — Validate after deployment

The source checks do not prove that the production host serves the latest files or that Google has processed the structured data.

**Post-deployment checklist:**
1. Test the five article URLs and the four main content/contact URLs on mobile and desktop.
2. Run Google Rich Results Test or Schema Markup Validator on the live URLs.
3. Run PageSpeed Insights and record mobile/desktop LCP, INP and CLS.
4. In Google Search Console, inspect canonical selection, indexing status and page experience.
5. Resubmit `https://mrlumpickleball.com/sitemap.xml` after deployment.

## Important limitation

No ranking, indexing, rich-result display or Core Web Vitals score is guaranteed by these source changes. Those outcomes require live testing and Search Console data.
