# Publish pipeline

**Scope (KISS):** one published site per company/owner account. This pipeline does not provision multiple independent sites under a single billing account; agency multi-site is not supported yet.

Each company gets a GitHub repo `{company-slug}{SITE_REPO_SUFFIX}` (default `everloom-website`) and a matching Vercel project. Collisions use `-2`, `-3` after the full name (`everloom-website-2`). Legacy `site-{slug}` and older bare-slug repos are renamed on publish. The builder calls `/api/publish` (managers only).

## Stored metadata

- **`company.website`** — live deployment URL (PATCH after publish).
- **`site-config.json`** in the company repo — layout, branding, `publish.githubRepo`, `publish.vercelProjectId`.

### Suggested backend fields (not implemented yet)

`github_repo`, `vercel_project_id`, `published_at` on `EcommerceCompany` for multi-device builder state and auditing.

## Template repo

Mark **`JBeggs/Website-builder`** as a GitHub template repository so `generate` works. If generate is still copying, publish waits (~60s). Empty repos (e.g. after a failed run) are **seeded automatically** from the template via the Git Data API on retry.

## Vercel

- Set `VERCEL_TOKEN` on the builder deployment. If `VERCEL_TEAM_ID` is omitted, publish auto-selects a team via `GET /v2/user` / `GET /v2/teams`.
- Use **Check connection** in Settings (publish panel) or `GET /api/publish/diagnose?repoName=…` (managers only) to verify team scope and GitHub app access.

## Auth

Publish routes verify the caller with `GET /v1/companies/me/` (company id must match `X-Company-Id`) and a `PATCH /v1/companies/{id}/` probe — same rules as `user_may_manage_company` on the backend. Expired tokens return 401.