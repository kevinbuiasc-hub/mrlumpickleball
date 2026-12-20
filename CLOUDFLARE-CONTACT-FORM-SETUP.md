# MR LỤM contact form anti-spam setup

The contact form now posts to the existing Cloudflare Worker at `/api/contact`. The existing `/api/views` counter is preserved.

## Required Cloudflare configuration

1. In Cloudflare Turnstile, create a Managed widget and allow hostname `mrlumpickleball.com`. Set its action to `contact`.
2. Replace `REPLACE_WITH_CLOUDFLARE_TURNSTILE_SITE_KEY` in `lien-he.html` with the widget's public site key.
3. From the `cloudflare` directory, configure Worker secrets:

```bash
wrangler secret put TURNSTILE_SECRET_KEY
wrangler secret put APPS_SCRIPT_URL
```

For `APPS_SCRIPT_URL`, paste this existing Google Apps Script Web App URL when Wrangler prompts for the value:\n\n```text\nhttps://script.google.com/macros/s/AKfycbxut9tp4UuuZrvZ35j1q0Q9ihhGNzjCALbH3kjVNR7HAaKj7TSSF37r9IDYkGsfDKA/exec\n```\n\nNever put the Turnstile secret in frontend code or commit it.
4. Deploy the existing Worker and confirm its route covers `mrlumpickleball.com/api/*`.

## Protection layers

- Browser and Worker validate Vietnamese mobile numbers: 10 digits, prefixes 03, 05, 07, 08 or 09. A `+84` prefix is normalized to `0`.
- Turnstile token is verified server-side with Siteverify; hostname and action are checked.
- Hidden honeypot rejects submissions that fill the off-screen field.
- Form timing rejects submissions faster than 3 seconds and stale form sessions older than 3 hours.
- Rate limit allows up to five attempts per IP in a fixed 10-minute window, using the existing `VIEWS` KV namespace with separate `contact-rate:` keys.

## Rate-limit limitation

Cloudflare KV is eventually consistent and does not provide atomic increments. This is a best-effort application limit. For stricter enforcement, add a Cloudflare WAF rate-limiting rule targeting `/api/contact`.

## Activation checklist

The code is prepared but production submissions will not work until the real site key is added and both Worker secrets are configured. Do not deploy with the placeholder site key.
