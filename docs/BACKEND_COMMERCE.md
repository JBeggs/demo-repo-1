# 3pillars backend — commerce integration map

This site-builder storefront reuses **JBeggs/3pillars-backend** APIs where they exist today. Do not fake missing server behaviour in production; use `MOCK_API=true` locally until the gaps below are shipped.

## Reuse today (implemented in site-builder)

| Feature | Backend routes | Notes |
|--------|----------------|-------|
| Public products / categories | `GET /api/v1/public/<company_slug>/products/` | Already used |
| Public company SEO | `GET /api/v1/public/<company_slug>/company/seo/` | Available |
| Contact form | `GET/POST /api/v1/forms/public/<slug>/contact/` + `.../submit/` | AllowAny — wired to `/api/store/contact` |
| Owner leads | `GET /api/v1/form-submissions/` | JWT + `X-Company-Id` |
| Owner orders | `GET /api/v1/orders/` | JWT + `X-Company-Id` |
| Guest cart & checkout | `/api/v1/public/storefront/...` | `X-Company-Slug` or `X-Company-Id`, `X-Guest-Cart-Token`; optional `Authorization` for logged-in shoppers ([3pillars PR #12](https://github.com/JBeggs/3pillars-backend/pull/12)) |
| Yoco checkout (storefront) | `POST /api/v1/public/storefront/yoco/orders/{id}/yoco-checkout/` | After `create-from-cart` |
| PayFast checkout (storefront) | `POST /api/v1/public/storefront/payfast/orders/{id}/payfast-checkout/` | Per-company credentials on backend |
| Yoco webhook | `POST /api/v1/yoco-webhooks/webhooks/yoco/` | HMAC verified server-side |
| Courier Guy | `POST /api/v1/carts/me/shipping-quote/` + `pudo-shipments` + courier webhooks | Keys per company integration settings |
| Sales analytics | `GET /api/v1/analytics/` | Owner JWT |

## Storefront customer accounts (wired in site-builder)

Tenant-scoped shoppers (separate from owner `/dashboard` auth — customer tokens live in `store_customer_*` localStorage keys).

| Feature | Backend route | Headers / body |
|--------|---------------|----------------|
| Customer sign-up | `POST /api/auth/register/` | `{ email, password, password_confirm, first_name, last_name, phone, company_slug }` — **no** `company_name` |
| Customer login | `POST /api/auth/login/` | `{ email, password, company_slug }` |
| Link existing user to tenant | `POST /api/auth/link-tenant/` | `{ email, password, company_slug }` |
| My orders | `GET /api/v1/orders/my-orders/` | `Authorization` + `X-Company-Id` |

Orders created while authenticated should set `Order.customer` to the user (send `Authorization` on `create-from-cart`). Guest checkout uses `X-Guest-Cart-Token` (stored in `localStorage` per tenant on the storefront).

| Customer profile | `GET/PATCH /api/v1/customers/me/` | Bearer + `X-Company-Id` (403 for company owner) |
| Address book | `/api/v1/customers/me/addresses/` CRUD | Same |

## Required backend changes (not faked)

1. **Newsletter public subscribe**  
   - `massmail` is admin/CRM oriented. Add e.g. `POST /api/v1/newsletter/public/<slug>/subscribe/` storing opt-ins per company.

## Site-builder flags

| Env | Purpose |
|-----|---------|
| `MOCK_API` / `NEXT_PUBLIC_MOCK_API` | Local cart, orders, leads without backend (in-memory guest carts) |
| `PAYFAST_*` | Server-only PayFast redirect + ITN (until backend owns PayFast) |
| `YOCO_*` | Prefer backend integration settings; optional direct env on backend |
| `RESEND_API_KEY` | Optional lead email notifications |
| `NEXT_PUBLIC_GA_ID` | Google Analytics |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs (sitemap, PayFast return URLs) |

## AI allowances & credits

Plans/pack **prices and monthly limits** are defined in site-builder [`src/config/ai-allowances.ts`](../src/config/ai-allowances.ts). **Usage counters** live on the company in 3pillars when `AI_USAGE_BACKEND=true` (set on the site-builder host).

### Company fields (3pillars)

| Field | Type | Purpose |
|-------|------|---------|
| `ai_plan_id` | `free` \| `start` \| `grow` \| `business` | Monthly allowance tier |
| `ai_period_key` | `YYYY-MM` | UTC month boundary for reset |
| `ai_monthly_used` | int | Edits consumed this period |
| `ai_credit_balance` | int | Top-up credits (non-expiring) |

Implements [3pillars-backend PR #11](https://github.com/JBeggs/3pillars-backend/pull/11).

### Auth

`Authorization: Bearer <access>`, `X-Company-Id: <tenant uuid>`. **Owner only**; members receive **403**.

### APIs (owner JWT + `X-Company-Id`)

#### `GET /api/v1/companies/me/ai-usage/`

200 — flat JSON:

```json
{
  "plan": "free",
  "period": "2026-12",
  "used": 2,
  "monthly_allowance": 10,
  "remaining": 52,
  "credits": 50
}
```

`remaining` = monthly allowance left this period **plus** credit balance.

#### `POST /api/v1/companies/me/ai-usage/consume/`

```json
{ "amount": 1 }
```

200 — usage snapshot plus `consumed_from` (e.g. `["monthly"]` or `["credits"]`):

```json
{
  "consumed_from": ["monthly"],
  "plan": "free",
  "period": "2026-12",
  "used": 3,
  "monthly_allowance": 10,
  "remaining": 49,
  "credits": 50
}
```

402:

```json
{ "error": "…", "code": "AI_ALLOWANCE_EXCEEDED" }
```

Site-builder calls **consume immediately before Gemini**. If Gemini fails after a committed consume, site-builder calls **`POST /api/v1/companies/me/ai-usage/refund/`** with `{ monthly_amount, credits_amount }` from the consume response (backend PR #16). Until that endpoint is live, refund returns **404** and the error is shown in `debugError` next to the AI failure.

#### `POST /api/v1/billing/ai-credits/checkout/`

```json
{
  "pack_id": "credits_100",
  "provider": "yoco",
  "success_url": "https://…",
  "cancel_url": "https://…"
}
```

| `pack_id` | Site-builder pack |
|-----------|-------------------|
| `credits_100` | 100 credits |
| `credits_500` | 500 credits |

Yoco 200: `{ "provider": "yoco", "checkout_id", "checkout_url" }` — redirect browser to `checkout_url`.

PayFast 200: `{ "provider": "payfast", "action_url", "fields" }` — site-builder **auto-submits** a POST form to `action_url`.

Webhooks credit the balance (backend only).

#### `POST /api/v1/billing/ai-plan/checkout/`

```json
{ "plan_id": "start|grow|business", "provider": "yoco|payfast", "success_url", "cancel_url" }
```

Same response shapes as credits checkout.

### Onboarding (no company yet)

| Endpoint | Response |
|----------|----------|
| `POST /api/v1/onboarding/ai-usage/session/` | **201** `{ "session_token" }` |
| `POST /api/v1/onboarding/ai-usage/consume/` | `{ "session_token", "amount" }` **or** header `X-Onboarding-AI-Token` |

Free cap **10** edits per period. Same **402** `AI_ALLOWANCE_EXCEEDED` code.

Site-builder stores `session_token` in httpOnly cookie `sb_ai_session_token` when `AI_USAGE_BACKEND=true`.

### Site-builder behaviour

| `AI_USAGE_BACKEND` | `MOCK_API` | Storage |
|--------------------|------------|---------|
| `false` | any | `data/ai-usage.json` / mock memory |
| `true` | `false` | 3pillars endpoints above |
| `true` | `true` | mock memory (tests/screenshots) |

### Metering order

1. **consume** (before Gemini).
2. On Gemini/apply failure → **refund** via backend endpoint when `backendCommitted`, else local file refund in dev/mock.
3. On onboarding scripted fallback (`usedAi: false`) → local refund only.

## Courier Guy

When `commerce.courierGuyRates` is enabled in owner settings, checkout shows a note and will call backend quote endpoints once public cart sessions work. Waybills remain backend-owned (`pudo-shipments`, courier webhooks).