#!/usr/bin/env bash
# Dev preview entry point.
#
# The platform starts the current project's preview through this script and
# serves it on the project's app port (3000). The ordering below is deliberate:
# the Next.js front-end binds 3000 *first* and only then does the FastAPI
# backend come up on 8000, so the preview is pinned to the user-facing app
# rather than to the API helper process.
#
# The front-end proxies /api/v1, /uploads and /downloads to the backend, so the
# browser only ever talks to one origin (no cross-origin requests and no third
# party cookie requirements inside the platform preview iframe).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_PORT="${APP_PORT:-3000}"
API_PORT="${API_PORT:-8000}"
API_HOST="127.0.0.1"
LOG_DIR="$ROOT/.dev/logs"
mkdir -p "$LOG_DIR"

echo "[dev] root=$ROOT app_port=$APP_PORT api_port=$API_PORT"

# 1. Backend environment (never prints values).
if [ -f "$ROOT/.env.local" ]; then
  python3 "$ROOT/scripts/sync_api_env.py" "$ROOT/.env.local" "$ROOT/TKCreator-api/.env"
fi
if [ ! -f "$ROOT/TKCreator-api/.env" ]; then
  echo "[dev] ERROR: TKCreator-api/.env is missing and .env.local was not found." >&2
  exit 1
fi

# 2. Front-end dependencies.
if [ ! -x "$ROOT/TKCreator-web/node_modules/.bin/next" ]; then
  echo "[dev] installing front-end dependencies..."
  (cd "$ROOT/TKCreator-web" && npm install --no-audit --no-fund)
fi

# 3. Front-end first, so the preview's app port is the user-facing app.
#    Readiness is judged on "the server answered" rather than "the answer was
#    200": Next.js answers the very first request with a transient 500 while
#    it finishes compiling, which must not be mistaken for a failed start.
http_code() {
  curl -s -o /dev/null -m 15 -w "%{http_code}" "http://127.0.0.1:$APP_PORT/" 2>/dev/null || echo 000
}
app_responsive() {
  [ "$(http_code)" != "000" ]
}
app_healthy() {
  [ "$(http_code)" = "200" ]
}
if app_responsive; then
  echo "[dev] reusing front-end already listening on $APP_PORT"
  WEB_PID=""
else
  echo "[dev] starting Next.js on 0.0.0.0:$APP_PORT, log: $LOG_DIR/web.log"
  (
    cd "$ROOT/TKCreator-web"
    export BACKEND_ORIGIN="http://$API_HOST:$API_PORT"
    export NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-}"
    exec npx next dev --hostname 0.0.0.0 --port "$APP_PORT"
  ) >"$LOG_DIR/web.log" 2>&1 &
  WEB_PID=$!
  for _ in $(seq 1 90); do
    if app_responsive; then
      break
    fi
    sleep 1
  done
  if ! app_responsive; then
    echo "[dev] ERROR: front-end did not start; last log lines:" >&2
    tail -n 40 "$LOG_DIR/web.log" >&2 || true
    exit 1
  fi
fi

# Warm the first page so the transient compile-time 500 is out of the way before
# the platform's own readiness probe arrives.
for _ in $(seq 1 30); do
  if app_healthy; then
    break
  fi
  sleep 2
done
echo "[dev] front-end serving on http://127.0.0.1:$APP_PORT (http $(http_code))"

# 4. Backend (idempotent: reuse an already healthy instance).
api_healthy() {
  curl -fsS "http://$API_HOST:$API_PORT/health" >/dev/null 2>&1
}
if api_healthy; then
  echo "[dev] reusing backend already listening on $API_HOST:$API_PORT"
else
  echo "[dev] starting backend, log: $LOG_DIR/api.log"
  (
    cd "$ROOT/TKCreator-api"
    exec python3 -m uvicorn app.main:app --host "$API_HOST" --port "$API_PORT"
  ) >"$LOG_DIR/api.log" 2>&1 &
  API_PID=$!
  for _ in $(seq 1 60); do
    if api_healthy; then
      break
    fi
    sleep 1
  done
  if ! api_healthy; then
    echo "[dev] ERROR: backend did not become healthy; last log lines:" >&2
    tail -n 40 "$LOG_DIR/api.log" >&2 || true
    exit 1
  fi
fi
echo "[dev] backend healthy on http://$API_HOST:$API_PORT"

# 5. Keep this process alive as long as the front-end serves.
if [ -n "${WEB_PID:-}" ]; then
  wait "$WEB_PID"
else
  # The front-end was already running; follow its log so the entry point stays
  # alive the way the platform expects.
  tail -f "$LOG_DIR/web.log"
fi
