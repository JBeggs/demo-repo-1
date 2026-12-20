#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
if [[ "${E2E_KEEP_SITE_CONFIG:-}" != "1" ]]; then
  cp "$ROOT/e2e/fixtures/site-config.json" "$ROOT/site-config.json"
fi
export NODE_ENV=production
export VERCEL=1
export AI_USAGE_BACKEND=true
export MOCK_API=true
export NEXT_PUBLIC_MOCK_API=true
export SITE_BUILDER_REGISTRATION_SECRET="${SITE_BUILDER_REGISTRATION_SECRET:-e2e-site-builder-registration-secret}"
export SHOW_DEBUG_ERRORS=true
export AI_API_KEY="${AI_API_KEY:-e2e-mock-ai-key}"
export AI_MODEL="${AI_MODEL:-gemini-2.5-flash}"
export AI_BASE_URL="${AI_BASE_URL:-http://127.0.0.1:3010/api/test/e2e/mock-ai-provider/v1beta/openai/}"
export E2E_TEST_HELPERS=true
export NEXT_PUBLIC_E2E_TEST_HELPERS=true
export E2E_ARTIFACTS_DIR="${E2E_ARTIFACTS_DIR:-/opt/cursor/artifacts}"
export GITHUB_TOKEN="${GITHUB_TOKEN:-mock-token}"
export GITHUB_REPO="${GITHUB_REPO:-JBeggs/site-builder-testing}"
# shellcheck source=e2e/ensure-e2e-build.sh
source "$ROOT/e2e/ensure-e2e-build.sh"
ensure_e2e_build "$ROOT"
export PORT=3010
exec npm start -- -p 3010