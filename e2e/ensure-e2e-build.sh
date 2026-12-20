#!/usr/bin/env bash
# Rebuild when public env baked into the client bundle changes (e.g. mock vs real API).
ensure_e2e_build() {
  local root="$1"
  local stamp="$root/.next/e2e-build-stamp"
  local git_rev
  git_rev="$(git -C "$root" rev-parse --short HEAD 2>/dev/null || echo unknown)"
  local profile="rev=${git_rev}-mock=${MOCK_API:-}-${NEXT_PUBLIC_MOCK_API:-}-ai_backend=${AI_USAGE_BACKEND:-}-vercel=${VERCEL:-}-e2e_helpers=${E2E_TEST_HELPERS:-}-${NEXT_PUBLIC_E2E_TEST_HELPERS:-}-debug=${SHOW_DEBUG_ERRORS:-}"
  if [[ ! -f "$root/.next/BUILD_ID" ]] || [[ "$(cat "$stamp" 2>/dev/null || true)" != "$profile" ]]; then
    npm run build
    mkdir -p "$root/.next"
    printf '%s' "$profile" > "$stamp"
  fi
}