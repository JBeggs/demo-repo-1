#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
FIXTURE_REL="${E2E_SITE_CONFIG_FIXTURE:-e2e/fixtures/site-config.json}"
cp "$ROOT/$FIXTURE_REL" "$ROOT/site-config.json"
export NODE_ENV=production
export VERCEL=1
export MOCK_API=false
export NEXT_PUBLIC_MOCK_API=false
export AI_USAGE_BACKEND=true
export SHOW_DEBUG_ERRORS=true
export AI_API_KEY="${AI_API_KEY:-e2e-invalid-ai-key}"
export AI_BASE_URL="${AI_BASE_URL:-http://127.0.0.1:59247/unreachable}"
export NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-https://3pillars.pythonanywhere.com/api}"
export PORT="${PORT:-3011}"
# shellcheck source=e2e/ensure-e2e-build.sh
source "$ROOT/e2e/ensure-e2e-build.sh"
ensure_e2e_build "$ROOT"
exec npm start -- -p "$PORT"