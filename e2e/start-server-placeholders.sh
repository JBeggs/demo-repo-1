#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export E2E_PLACEHOLDER_SITE=1
export NODE_ENV=production
export VERCEL=1
export AI_USAGE_BACKEND=true
export MOCK_API=true
export NEXT_PUBLIC_MOCK_API=true
export SHOW_DEBUG_ERRORS=true
export AI_API_KEY="${AI_API_KEY:-e2e-invalid-ai-key}"
export AI_MODEL="${AI_MODEL:-gemini-2.5-flash}"
export AI_BASE_URL="${AI_BASE_URL:-http://127.0.0.1:59247/unreachable}"
export E2E_TEST_HELPERS=true
export NEXT_PUBLIC_E2E_TEST_HELPERS=true
export GITHUB_TOKEN="${GITHUB_TOKEN:-mock-token}"
export GITHUB_REPO="${GITHUB_REPO:-JBeggs/site-builder-testing}"
# shellcheck source=e2e/ensure-e2e-build.sh
source "$ROOT/e2e/ensure-e2e-build.sh"
ensure_e2e_build "$ROOT"
export PORT="${PORT:-3014}"
exec npm start -- -p "$PORT"