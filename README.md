# demo-repo-1

Standalone **SiteBuilder** demo instance on **Next.js App Router + TypeScript + Tailwind**, deployed on a **single Vercel project** linked to this repo. The app **never** creates Vercel projects or new GitHub repositories—it only commits to `GITHUB_REPO` (`JBeggs/demo-repo-1`).

**`main` does not commit `site-config.json`** — a fresh deploy shows onboarding on `/` until launch writes config to the repo. See [LESSONS.md](./LESSONS.md).

## Modes

| Mode | When | Home page |
|------|------|-----------|
| **Onboarding** | No `site-config.json`, or `"configured": false` | AI chat wizard (summary panel, review, launch) |
| **Site** | Valid `site-config.json` with `"configured": true` | Public storefront (home, shop, cart/checkout, about, contact, blog) |

Owners can sign in at `/owner` for the **AI chat editor** (preview → Apply → API + GitHub publish) or the full setup wizard.

**One site per company account:** each owner/company gets a single published site in this product today. Multi-site agency workflows are not supported yet — plan limits and billing assume one storefront or news site per account.

**Free plan hosting:** Launched Free sites are served from the linked Vercel project's deployment URL (for example `your-site.vercel.app`). There is no optional “Powered by 3Pillars” footer or builder branding toggle. **Start** and higher plans can add a **custom domain** (via owner consent and admin DNS task) that replaces that default address.

### Free AI setup (Google Gemini)

1. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey) (free tier quotas apply).
2. Set on Vercel:

```bash
AI_API_KEY=your_gemini_key
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
AI_MODEL=gemini-2.5-flash
```

Without `AI_API_KEY`, onboarding uses a **scripted** flow in English, Afrikaans, and isiZulu (other chat languages need the key). The owner editor uses form-like commands in that case.

### Theme (light / dark)

The app follows `prefers-color-scheme` on first visit (light when unknown). A single header toggle switches light/dark; after the first click the choice is stored in `localStorage` as `sitebuilder-theme` (`light` or `dark`).

### Onboarding language & voice

- First step: pick chat language (quick replies). Review labels follow the language where static translations exist.
- **Stored** company/product/copy data stays **English** (AI translates answers server-side).
- Optional `preferredLanguage` / `preferredLanguageLabel` in `site-config.json` for a note on the storefront/blog.
- Mic button uses the browser **Web Speech API** (Chrome/Edge); optional speak-reply via `speechSynthesis`.

## Vercel environment variables

Set these on the **one** Vercel project Jody links to this repo:

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Yes | `https://3pillars.pythonanywhere.com/api` |
| `GITHUB_TOKEN` | Yes (prod) | PAT with **Contents: Read and write** on `JBeggs/demo-repo-1` only |
| `GITHUB_REPO` | Yes | `JBeggs/demo-repo-1` |
| `AI_API_KEY` | No | OpenAI-compatible key for onboarding chat, bilingual translation (UI language → English storage), and `/owner` AI editor |
| `AI_BASE_URL` | No | Default Gemini OpenAI-compatible `https://generativelanguage.googleapis.com/v1beta/openai/` — must match `AI_MODEL` |
| `AI_MODEL` | Yes when `AI_API_KEY` is set | e.g. `gemini-2.5-flash` (no runtime fallback). OpenAI: set **both** `AI_BASE_URL=https://api.openai.com/v1` and `AI_MODEL=gpt-4o-mini` |
| `ONBOARDING_SECRET` | No | Optional bypass secret when owner auth fails on **republish** only (first-time launch never requires it) |
| `SITE_BUILDER_REGISTRATION_SECRET` | No (recommended prod) | Server-only; sent as `X-Site-Builder-Secret` on register. Must match `SITE_BUILDER_REGISTRATION_SECRET` on the 3pillars backend for auto-approve + email verify |
| `MOCK_API` | No | Default `false`. Set `true` for mock 3pillars backend (local QA) |
| `NEXT_PUBLIC_MOCK_API` | No | Default `false`. Set `true` to mock public product lists in the browser |
| `NEXT_PUBLIC_SITE_URL` | Yes (commerce) | Canonical URL for sitemap and Yoco return URLs |
| `PAYFAST_*` | No | Dormant when `PAYFAST_GATEWAY_ENABLED` is false (UI is Yoco-only) |
| `RESEND_API_KEY` | No | Optional contact lead email (free tier) |
| `NEXT_PUBLIC_GA_ID` | No | Google Analytics |
| `ADMIN_EMAILS` | No | Comma-separated platform staff emails allowed to use **Request a change** (`/platform/change-requests`). If unset or empty, the feature is disabled for everyone (API returns 404). Matching is case-insensitive. |
| `CURSOR_API_KEY` | No | Server-only Cursor Cloud Agents API key for onboarding logo/banner agents (default) and platform **Request a change** (never expose to the browser) |
| `CURSOR_MODEL_ID` | No | Cloud agent model for brand images (default `composer-2.5`, same family as Riverside Herald when `CURSOR_MODEL_ID` is set there) |
| `CURSOR_BRAND_REPO_URL` | No | GitHub HTTPS URL agents commit `onboarding-brand/*` deliverables into (defaults to `https://github.com/${GITHUB_REPO}`) |
| `CURSOR_BRAND_REPO_BRANCH` | No | Branch agents push to (default `main`) |
| `AI_IMAGE_MODEL` | No | Used by mock/local image tests only; onboarding logo/banner uses Cursor agent (`CURSOR_API_KEY`) |

**GitHub token scopes:** classic PAT needs `repo` (or fine-grained: **Contents** read/write on this repository). Do **not** grant Vercel API tokens to this app.

## Local development

```bash
cp .env.example .env.local
npm install
npm run dev
```

## QA screenshots (mock API)

```bash
MOCK_API=true NEXT_PUBLIC_MOCK_API=true npm run dev
# separate terminal:
node scripts/onboarding-screenshots.mjs
node scripts/commerce-screenshots.mjs
```

Commerce, SEO, and owner panels are documented in [`docs/BACKEND_COMMERCE.md`](docs/BACKEND_COMMERCE.md) (what the 3pillars backend already exposes vs gaps).

### AI allowances & credits

Plans and credit pack prices are configured in [`src/config/ai-allowances.ts`](src/config/ai-allowances.ts). When `AI_API_KEY` is set, owner **generate** (Gemini) and **apply** actions and onboarding AI turns count against the company’s monthly allowance; credits are consumed after monthly quota. Usage is stored server-side in `data/ai-usage.json` until 3pillars company fields ship.

```bash
node scripts/ai-usage-screenshots.mjs
```

Screenshots are written to `/opt/cursor/artifacts/` when run on Cloud Agent.

## Publish flow

1. Chat fills typed onboarding state (`/api/onboarding/chat` — fully scripted for `en`/`af`/`zu`/`xh`, otherwise one LLM path with a clear error on failure). Answers sync to onboarding drafts and company fields when authenticated; resume via `GET /api/onboarding/progress`. Before the review panel, **Check my answers** (`/api/onboarding/answer-review`) runs rule checks and, when `AI_API_KEY` is set, one LLM review pass (errors surface instead of silent partial results).
2. **Launch** calls `/api/onboarding/confirm`: register/login → PATCH company → media → category + products → commit `site-config.json` (+ `content/about.md`) via branch → merge to `main`. If `GITHUB_TOKEN` / `GITHUB_REPO` are missing, launch stops with a clear owner message and opens an admin task (no silent mock publish).
3. Vercel auto-deploys; UI polls `/api/site-version?version=…` until live.

## Security

- Secrets stay server-side.
- First-time confirm needs no prior site config. Republish requires authenticated owner (matching `companyId`), or valid `X-Onboarding-Secret` when `ONBOARDING_SECRET` is set.
- Config is Zod-validated before commit.

## Scripts

- `npm run build` / `npm run lint`
- `npm run test:e2e` — mock backend, production build, `VERCEL=1`
- `npm run test:e2e:real-backend` — smoke against live 3pillars (no superuser creds)
- `npm run test:e2e:real-backend-owner` — superuser owner flows; requires `E2E_SUPERUSER_EMAIL` and `E2E_SUPERUSER_PASSWORD`. GitHub Actions: **Actions → Real backend superuser E2E → Run workflow** (repo secrets; `workflow_dispatch` only; does not deploy).
- `npm run verify:vercel-production` — production-like matrix; optional `VERCEL_VERIFY_READONLY=1` after build.
- `node scripts/onboarding-screenshots.mjs`