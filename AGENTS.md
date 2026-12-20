# Nadeem Traders — Workspace Guidelines & Memory

## Daily Analytics, SEO & Ranking Workflow
- Every day, review all three live analytics sources configured in `.env.local` (never print or commit secret values):
  1. **Google Analytics 4 (GA4)**: `GA4_PROPERTY_ID` + `GSC_SERVICE_ACCOUNT` (`analyticsdata.googleapis.com/v1beta`), filtering to **Pakistan** alongside overall traffic to avoid Singapore/China/US bot noise. Check daily trend, bounce rate, landing pages (especially `(not set)`), organic/AI referrers (`google / organic`, `chatgpt.com / ai-assistant`), and funnel drop-offs (`view_item` -> `option_selected` -> `add_to_cart` -> `begin_checkout` -> `checkout_submitted`).
  2. **Google Search Console (GSC)**: `GSC_SERVICE_ACCOUNT` via `scripts/gsc-opportunities.mjs 28 --aeo` (`sc-domain:nadeemtraders.com`). Track impressions, clicks, CTR, average position, striking-distance queries (pos 5–20), legacy URL consolidation, and sitemap status.
  3. **PostHog**: `POSTHOG_PERSONAL_API_KEY` + `POSTHOG_PROJECT_ID` (`us.posthog.com`), checking Pakistan-only (`$geoip_country_code = 'PK'`) visitors, AI referrals (`chatgpt.com`, `perplexity.ai`, `claude.ai`, `gemini.google.com`), zero-result searches (`length(q) >= 3`), `whatsapp_clicked`, and abandoned/failed checkouts.
- Use findings to make targeted, verified improvements to titles, meta descriptions, `"Quick answer:"` intros, comparison tables, FAQs, internal links, Roman Urdu search synonyms, and GEO endpoints (`/llms.txt`, `/llms-full.txt`).
- After pushing SEO/GEO content updates or new guides, verify the live Vercel deployment, resubmit `sitemap.xml` to Google Search Console, and run `node scripts/ping-indexnow.mjs` so Bing and ChatGPT Search index updated URLs immediately (daily rate saves in Admin also ping IndexNow automatically).

## Important SEO Conventions
- **Keep `/login` allowed in `public/robots.txt`** so Google can crawl its `301` redirect to `/shop` and remove it from the index.
- Keep `posthog-js` dynamically imported (`import("posthog-js")`) out of the initial entry bundle, and ensure `trackPageView` runs before child route events (`product_viewed`, `category_viewed`).
