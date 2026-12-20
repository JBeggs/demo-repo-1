# Lessons learned (site-builder + 3pillars)

Operational notes from shipping onboarding, commerce, and storefront auth. Read this before debugging production or standing up a fresh test deploy.

## Sitemap & public API lists

- Public product/category endpoints sometimes return `{ results: [...] }`, `{ data: [...] }`, or a bare array.
- Always normalize with `normalizeApiList()` before iterating (see `src/lib/server/normalize-api-list.ts`).
- `sitemap.ts` must not assume an array at build time; use the same normalization and tolerate empty/malformed responses so `next build` succeeds on Vercel.

## Onboarding UI

- **Web Speech / mic:** Do not read `window` / `speechSynthesis` only in `useState` initializers — SSR leaves `supported: false` forever. Run capability checks in `useEffect` after hydration.
- **Language-first gate:** Chat language must be chosen before scripted/AI turns. Old `localStorage` onboarding transcripts may predate the gate — sanitize/resume via `language-gate.ts` and `onboarding-chat-sanitize.ts`.
- **Passwords:** Never echo passwords in chat or duplicate password prompts. Use masked fields (`account_password` phase) and `onboarding-chat-sanitize` to scrub legacy copy.
- **Single greeting:** Dedupe opening messages so resume does not replay “Welcome” / password instructions (`test:onboarding-greeting`).
- **Admin tasks (3pillars):** Owner `POST {API}/v1/admin/tasks/request/` with JWT + `X-Company-Id`. Kinds: `custom_domain_dns` (`metadata.domain`), `news_setup`, `custom` (title-only notes). **201** created / **200** duplicate. Vercel + Yoco + PayFast tasks are **auto-created** on site-builder registration — do not duplicate; optional `custom` title records payment *preference* only. See `src/lib/server/admin-task-request.ts` and backend `docs/ADMIN_TASKS.md`.
- **News / magazine sites:** Choose **News / magazine site** in onboarding for publication coverage, sections, and editors, then reuse logo/banner flow. `site-config.json` sets `siteMode: "news"` and `news` settings; articles use `/news/articles/` on 3pillars (mock when `MOCK_API=1`). Template mirrors **JBeggs/riverside-herald** (public): homepage lead + latest + breaking bar, `/articles/[slug]`, category/author pages, RSS (`/feed.xml`), Google News sitemap (`/news-sitemap.xml`), owner **Newsroom** at `/news`. **News publisher plan:** `AI_PLANS.news` in `ai-allowances.ts` (R1,298/mo, 2,500 AI edits). Launch creates `news_setup` admin task with plan metadata. `river-side-herald-content` was not accessible; Herald app repo informed routes and article shape.
- **Brand images (logo + hero banner):** On launch, commit uploaded or AI-generated images into the **site GitHub repo** (same `GITHUB_TOKEN` / `publishFilesToMainRepo` flow as `site-config.json`), under `public/images/brand/logo.<ext>` and `public/images/brand/hero-banner.<ext>` (Riverside Herald pattern: static assets on `main`, served by Vercel). Set `site-config.json` `logoUrl` to `/images/brand/logo.<ext>` and `seo.ogImageUrl` to `/images/brand/hero-banner.<ext>` — not backend media URLs. See `src/lib/server/brand-assets-repo.ts`.

## Deploy & environment

- **Free plan URL:** Free-tier sites go live on the **Vercel deployment hostname** (e.g. `*.vercel.app`) for the single linked project — not a separate per-owner subdomain product. Do **not** promise footer “Powered by 3Pillars” branding; it is not implemented and is not an onboarding consent item.
- **Vercel preview URLs** are often behind **Deployment Protection** — automated browsers and webhooks may get login pages, not the app. Test on production URL or disable protection for the test project.
- **`MOCK_API` / `NEXT_PUBLIC_MOCK_API`:** Must be **off** in production. Mocks are for local QA and `npm run` screenshot scripts only.
- **`AI_USAGE_BACKEND=true`:** Points owner AI allowance counters at 3pillars (`GET/PATCH` company AI usage). Keep in sync with backend PR #11 contract.
- **`SITE_BUILDER_REGISTRATION_SECRET`** (site-builder) must match **`X-Site-Builder-Secret`** on 3pillars register for auto-approve flows.

## Backend (3pillars)

- After merging ecommerce/API changes, run **`python manage.py migrate`** and **reload** the PythonAnywhere app.
- **`WEBCRM_PUBLIC_BASE_URL`:** Set once on the backend (public API base) — required for PayFast notify URL generation.
- **PayFast** credentials are **per-tenant** in Django admin → company integration settings (not only site-builder env vars).
- **Storefront public API** (guest cart / checkout): send **`X-Company-Slug`** or **`X-Company-Id`**, **`X-Guest-Cart-Token`**, and optional **`Authorization: Bearer`** for logged-in shoppers. Customer profile/address APIs return **403** for company owners.

## Storefront template

- **`StorefrontFrame`** is baked into every published site — header Login/Account, footer Owner login, guest checkout, owner `/login?next=` guards. No per-site toggle; redeploy updates all `site-config.json` tenants.
- Guest cart token: **`localStorage`** key per `companyId`; proxied through `/api/store/*` to `/api/v1/public/storefront/`.

## Blank builder bootstrap

- Do **not** commit `site-config.json`, `onboarding-draft.json`, or `/data/ai-usage.json` — absence of `site-config.json` (or `configured: false`) shows onboarding on `/`.
- Use **MOCK_API** locally; point **`NEXT_PUBLIC_API_URL`** at staging/production 3pillars when testing live commerce.