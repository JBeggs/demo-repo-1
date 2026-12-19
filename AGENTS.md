<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project lessons

See [LESSONS.md](./LESSONS.md) for onboarding, commerce, Vercel/backend pitfalls, and env conventions.

## UI styling (always)

Follow `.cursor/rules/ui-styling.mdc`. Theme tokens via CSS variables (`var(--surface)`, `var(--foreground)`, `var(--muted)`, `var(--border)`, `var(--accent)`). No `bg-white` / `text-gray-*` / `slate-*` in components or app routes. Use shared `ConfirmDialog`, `Input`, `Textarea`, `Button`, `Card`, and category `ProductCategorySelect`. WCAG AA in light and dark; no horizontal scroll at 360px. Run `npm run test:ui-styling` before shipping UI changes.
