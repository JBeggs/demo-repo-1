# Cal.com and custom domains — what is done vs what is still needed

This doc matches the site-builder onboarding / owner flows on branch `cursor/plan-product-limits-scroll-9e87`.

## Cal.com booking

### Done in site-builder

- Optional extra **Newsletter & Cal.com booking** on the multi-select **Optional extras** step; choice is persisted in onboarding progress (`optionalExtrasSelectedIds`, `featureConsent.calcom_bookings`).
- Dedicated **Cal.com URL** phase after extras when booking is selected (`calcom_url`); URL validated with the same HTTP URL rules as other owner inputs.
- On launch, `integrations.calcomUrl` is written into `site-config.json` when provided.
- Storefront can embed Cal.com when the feature is on and a URL exists (plan gating via feature consent).

### Still needed (platform / owner follow-up)

- **OAuth / managed Cal.com app** — today the owner supplies a **public booking link**, not an OAuth-connected Cal.com account.
- **Webhooks** (booking created/cancelled) — not wired; no owner inbox sync or analytics from Cal.com events.
- **Owner settings sync** — post-launch edits to Cal.com URL should stay in sync with backend site settings if 3pillars becomes source of truth (today: repo `site-config.json` + owner overlay).
- **Plan gating enforcement** on backend for Cal.com feature flag (UI gates on plan; confirm API agrees).
- **QA checklist**: embed renders on contact/booking page, mobile iframe height, and fallback when URL is empty.

## Custom domain

### Done in site-builder

- **Pricing config** (`src/config/domain-pricing.ts`): supplier prices + 20% markup → customer yearly ZAR (.co.za 118.80, .com 322.80, .online 36.00, .africa 238.80, .trade 142.80).
- Onboarding **domain name** step with quote; unsupported TLD returns a clear validation error (no silent fallback).
- Optional extra **Custom domain** on multi-select step; survives progress reload.
- **Plan checkout** may include `domain: { domain, tld }` (no `price_zar` — server prices per billing API).
- On publish, **`custom_domain_dns` AdminTask** metadata includes domain, tld, supplier price, markup, and quoted `price_zar` for ops.
- Owner **custom domain status** card describes requested/paid → in progress → live and DNS instructions (manual Vercel — **never** auto-create or reset Vercel projects from checkout).

### Still needed (ops / backend)

- **Yoco webhook** (backend PR #16) marks AdminTask `paid: true` and creates/updates DNS task — site-builder does not simulate production webhook beyond mock billing.
- **Manual Vercel domain attach** by ops when task is in progress (explicit product rule).
- **Registrar DNS** — owner adds records from email; status transitions on AdminTask must be reflected in a future owner API if not already on `GET` admin tasks.
- **Replace default `.vercel.app` host** only after DNS is live and verified.

## Related billing

- Site plan upgrades: `POST /api/v1/billing/plan-checkout/` with optional domain payload; `GET /api/v1/billing/plan/` for `pending_checkout` after Yoco return.
- One **site per company account**; agency multi-site is not supported yet (see `README.md` and `docs/PUBLISH_PIPELINE.md`).