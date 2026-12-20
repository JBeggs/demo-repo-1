#!/usr/bin/env bash
# Vercel ignoreCommand: exit 0 → skip deployment; exit 1 → build.
set -euo pipefail

is_draft_only_path() {
  local file="$1"
  case "$file" in
    onboarding-draft.json) return 0 ;;
    onboarding-drafts/*) return 0 ;;
    .data/onboarding-drafts/*) return 0 ;;
    *) return 1 ;;
  esac
}

if [ -n "${VERCEL_GIT_COMMIT_SHA:-}" ] && [ -n "${VERCEL_GIT_PREVIOUS_SHA:-}" ]; then
  RANGE="${VERCEL_GIT_PREVIOUS_SHA}..${VERCEL_GIT_COMMIT_SHA}"
elif git rev-parse HEAD^ >/dev/null 2>&1; then
  RANGE="HEAD^..HEAD"
else
  exit 1
fi

CHANGED="$(git diff --name-only "$RANGE" 2>/dev/null || true)"
if [ -z "$CHANGED" ]; then
  exit 1
fi

ONLY_DRAFT=1
while IFS= read -r line; do
  [ -z "$line" ] && continue
  if ! is_draft_only_path "$line"; then
    ONLY_DRAFT=0
    break
  fi
done <<< "$CHANGED"

if [ "$ONLY_DRAFT" -eq 1 ]; then
  exit 0
fi

HEAD_MSG="$(git log -1 --pretty=%B 2>/dev/null || true)"
case "$HEAD_MSG" in
  'chore: save onboarding draft'*)
  # Draft commit accidentally mixed with code — still deploy.
  exit 1
  ;;
esac

exit 1