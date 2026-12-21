# lesstk.app

Official brand website and product hub for **lesstk** — small, deliberate native apps for iPhone, iPad, and Mac.

Live site: https://lesstk.app

## Architecture

This repository uses a **zero-dependency, data-driven static generator**:

- `content/site.json` — brand metadata, navigation, craft details, pricing philosophy, and maker note
- `content/apps/*.json` — one JSON manifest per app (`ai-server`, `pick`, `squeeze`, `paper`, etc.)
- `content/assets/<slug>/` — optional real app icons and screenshots copied into `public/assets/<slug>/`
- `src/` — shared stylesheet (`styles.css`) and client script (`app.js`)
- `scripts/validate.mjs` — schema + honesty guardrails validator
- `scripts/build.mjs` — builds `public/` (`index.html`, `/apps/<slug>/`, `/privacy/`, `/support/`, `/apps.json`, `/sitemap.xml`, `/404.html`)
- `docs/INTEGRATION.md` — specification for adding or updating apps in `lesstk.app`
- `docs/ADD_APP_PROMPT.md` — copy-paste AI prompts for integrating other project repositories

## Local Commands

```bash
# Print a task for the existing app agent, or run a new local Codex task
npm run --silent sync:app -- mood
npm run sync:app -- mood --codex

# Validate all manifests, rebuild public/ and verify generated pages
npm run check

# Preview generated site locally at http://localhost:8080
npm run dev
```

## Link previews

The homepage, support and privacy pages use the lesstk cover. Each app has
its own cover. SSH guides and tools reuse the Lesstk SSH cover. All eight
languages use 1200 × 600 JPEGs in `content/assets/share/<locale>/`.
These are separate from the screenshots displayed on product pages.

When adding an app or changing its icon, name, category, release status or
translated card copy, regenerate the covers on a Mac with Chrome, system
CJK fonts and access to Google Fonts. Playwright Core is only needed for
artwork export. Normal builds and CI use the checked-in images.

```bash
npm install --no-save --package-lock=false playwright-core
node scripts/render-cards.mjs               # all languages
# node scripts/render-cards.mjs en zh-Hans  # selected languages only
npm run check
```

Review the artwork at phone width and keep the bottom edge clear of text
for X's title overlay. Commit both the inputs and rebuilt `public/` files.
The build versions image URLs by content and checks both Twitter and Open
Graph tags against the local JPEGs. To preview after deployment, paste the
page URL into the X composer without publishing.

## CI/CD Setup (GitHub Actions → Cloudflare Pages)

Configure the following repository secrets in **Settings → Secrets and variables → Actions**:

- `CLOUDFLARE_ACCOUNT_ID` — your Cloudflare account ID
- `CLOUDFLARE_API_TOKEN` — a Cloudflare API token with **Account → Cloudflare Pages → Edit** permission

Every push to `main` validates manifests, rebuilds `public/`, and deploys to the `lesstk` Cloudflare Pages project.

## Referral and conversion reports

Open the private Cloudflare D1 Studio for `lesstk-site-metrics`. The schema for
new source reporting lives in `scripts/metrics.sql`. Apply it before deploying
the Pages Function. The previous `daily_metrics` and `daily_summary` reports
continue to count visits and App Store clicks.

- `daily_sources` groups engaged visits, deep visits, store clicks, visits with a store click, conversion percentage and X/Bluesky outbound clicks by Beijing date and entry source.
- `source_metrics` groups events by date, source, page or product, and destination. Download targets are `store` and `cn`. Social targets are `x` and `bluesky`. Visit milestones are attributed to the page where each threshold was reached.
- `conversion_pct` counts visits with at least one App Store click divided by engaged visits, multiplied by 100. It does not measure installs. For a longer period use the ratio of summed counts, not the average of daily percentages.

Share links such as `https://lesstk.app/apps/quaver/?utm_source=x` or
`https://lesstk.app/apps/quaver/?utm_source=bluesky`. Place the tag before
any fragment. The first page in a tab sets the source from the tag or the
referrer. Other supported categories are reddit, github, search, direct
(including missing referrers) and other. Only the category is submitted.
Visits reset after 30 minutes of inactivity or at Beijing midnight. If tab
storage is unavailable, deduplication is limited to a single page load.
