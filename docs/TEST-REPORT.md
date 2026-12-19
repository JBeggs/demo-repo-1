# Verification test report

**Branch:** `cursor/plan-product-limits-scroll-9e87`  
**Integration:** `JBeggs/site-builder-testing` `main` @ `157128a78dae92f6a79d12d43e2773918274f524` (merge of `cursor/plan-product-limits-scroll-9e87` @ `3b8687a`)  
**Real backend API:** `https://3pillars.pythonanywhere.com/api`  
**Production URL (testing):** `https://site-builder-testing.vercel.app`

## Summary

**Tip SHA (feature branch):** `11e66971de8886c978c8deccc8e3343c46b96e27` on `cursor/plan-product-limits-scroll-9e87`.

**Box tree check (after `git am` dba9601 + 75f828f):** `git rev-parse HEAD^{tree}` = `4b55e2fc018b9fa6a8a5cca489c09db57dcca0b9` — **match**.

**Build:** `rm -rf node_modules .next && npm ci && npm run build` — **PASS**, exit 0, **0** `Warning:` lines.

| Suite | Result |
| --- | --- |
| `npm run test:ai-usage` | **14/14** pass |
| `npm run test:e2e` | **26/26** pass (includes N2 news list error, S1–S3 sitemap 503) |
| `npm run test:e2e:real-backend` | **4/4** pass (R4 ai/usage error surfacing) |
| `npm run verify:vercel-production` | **PASS** (includes news force-error helper off under `MOCK_API=false`) |

## Notable checks

- Article pages load HTML body from `/news/articles/{id}/` after list summary match.
- `/sitemap.xml` returns **503** plain text on site-config missing, product catalog failure, or article-list failure (no silent empty slug lists).
- News E2E force-error cookie only active when `MOCK_API` + `E2E_TEST_HELPERS` (verify confirms **404** arm + ignored cookie in production-like run).

## How to run

| Command | What it exercises |
| --- | --- |
| `npm run build` | Production Next.js build |
| `npm run test:e2e` | API debug audit, serverless + sitemap unit tests, mock Playwright |
| `npm run test:ai-usage` | AI usage HTTP client + refund + news assist metering |
| `npm run test:e2e:real-backend` | Real-backend smoke (`E2E_REAL_BACKEND_VERIFY=1`) |
| `npm run verify:vercel-production` | `MOCK_API=false`, `AI_USAGE_BACKEND=true` curl matrix |

## Production (Vercel)

- **GitHub status (157128a):** `success` — “Deployment has completed” (Vercel context).
- **Curl after deploy:** `GET /` → **200**; `POST /api/owner/seo/suggest` (no auth) → **401**.
- Build log lines were not available from this agent environment; local `npm run build` for this tree had **0** `Warning:` lines.

## Blocked / follow-up

- **Onboarding refund API** on 3pillars until PR #16 deploys.
- **H1 backend** owner site-reset permission — PR #15.