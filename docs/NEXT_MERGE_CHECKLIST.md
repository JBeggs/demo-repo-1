# Next merge checklist

Companion notes for merging feature branches on **JBeggs/demo-repo-1** (standalone demo instance; no shared QA mirror repo).

## Go-live / owner setup

- Turn `SHOW_DEBUG_ERRORS` off in Vercel before going live.
- **Yoco & PayFast:** Each provider needs the owner's **own** merchant account created and verified, with its gateway keys added (deployment env or 3pillars integration settings), before online card payments will work. Until keys are in place, storefront checkout uses WhatsApp/email enquiry (no customer-facing payment errors).

## Vercel / draft saves

- Onboarding progress is **never** committed to GitHub. Resume uses the browser (`localStorage`) plus per-session server files (`/tmp` or `ONBOARDING_DRAFT_DIR`). Only **Generate site** / launch publishes `site-config.json` to `main`.
- `vercel.json` **`ignoreCommand`** (`scripts/vercel-should-build.sh`) still skips accidental deploys when a commit only touches legacy `onboarding-draft.json` paths.

## Pre-merge verify

- [ ] `npm run build`
- [ ] All `npm run test:*` scripts
- [ ] `npm run test:viewport-overflow` and `test:viewport-overflow-detection`
- [ ] Launch fails loudly when `GITHUB_TOKEN` / `GITHUB_REPO` are missing (no silent mock publish)
- [ ] Owner dashboard shows payment setup notice when card checkout is on but gateway keys are absent
- [ ] `npm run test:vercel-should-build`