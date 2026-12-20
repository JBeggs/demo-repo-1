# Paid site reset (R500 once-off)

Site-builder owners who already launched can request a **site_reset** admin task. Platform admin approves payment, then the frontend executes the reset.

## Owner APIs (3pillars — required)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/v1/admin/tasks/request/` | `kind: "site_reset"`, `metadata: { fee_zar: 500, remove_products, company_slug, github_repo }` |
| GET | `/api/v1/admin/tasks/owner/?kind=site_reset` | Latest `site_reset` task for `X-Company-Id` (status + metadata). Must return the **newest** task for that company (so a new approved reset after an earlier one is not hidden). |
| POST | `/api/v1/admin/tasks/owner/site-reset/applied/` | **Claim** one approved reset — see below |

### Claim endpoint (`site-reset/applied/`)

Site-builder sends:

```json
{ "task_id": "<uuid of the site_reset task being executed>" }
```

Headers: `Authorization: Bearer <owner jwt>`, `X-Company-Id: <company uuid>`.

**Required behaviour (3pillars-backend):**

1. Load the admin task by `task_id` for the company in `X-Company-Id`.
2. Reject with **409** if the task is missing, not `kind=site_reset`, not `status=done`, or `metadata.approved` is not true.
3. If `metadata.reset_applied` is already true for **this** task, return **200** with the task JSON and do not change state (idempotent for the same id).
4. Otherwise set `metadata.reset_applied: true` on **only that task** (not “latest approved” for the company).
5. Response body: the task object (or `{ "task": { ... } }`) including `id`, `metadata.reset_applied`, etc.

Do **not** claim a different approved task when a newer `site_reset` exists — the `task_id` in the body is the source of truth.

## Site-builder proxies

- `POST /api/onboarding/reset-request` — owner JWT; blocks duplicate pending tasks
- `GET /api/onboarding/reset-status` — pending / approved / progress / complete
- `POST /api/onboarding/reset-run` — runs the reset workflow for the approved task from GET owner lookup

## Reset behaviour

- Sets `site-config.json` `configured: false` (keeps `companyId`, `companySlug`, `billingPlanId`, account/plan/domain on backend)
- Clears onboarding draft; commits repo files when `GITHUB_TOKEN` set
- Deletes products via `DELETE /v1/products/{id}/` only when `remove_products: true`
- Does **not** delete company, auth, or admin auto-tasks

MOCK: `src/lib/server/site-reset-tasks.ts` + `mockApproveSiteReset()` in tests.