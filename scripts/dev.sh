#!/usr/bin/env bash
# Dev preview entry point.
#
# The platform starts the current project's preview through this script, so it
# must bring up the whole application and keep serving on port 3000:
#   1. FastAPI backend on 127.0.0.1:8000 (TKCreator-api)
#   2. Next.js frontend on 0.0.0.0:3000 (TKCreator-web), which proxies
#      /api/v1, /uploads and /downloads to the backend so the browser only
#      ever talks to one origin (no cross-origin / third-party-cookie issues
#      inside the platform preview iframe).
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

# 2. Frontend dependencies.
if [ ! -x "$ROOT/TKCreator-web/node_modules/.bin/next" ]; then
  echo "[dev] installing frontend dependencies..."
  (cd "$ROOT/TKCreator-web" && npm install --no-audit --no-fund)
fi

# 3. Backend (idempotent: reuse an already healthy instance).
api_healthy() {
  curl -fsS "http://$API_HOST:$API_PORT/health" >/dev/null 2>&1
}
if api_healthy; then
  echo "[dev] reusing backend already listening on $API_HOST:$API_PORT"
else
  echo "[dev] starting backend, log: $LOG_DIR/api.log"
  cd "$ROOT/TKCreator-api"
  setsid nohup python3 -m uvicorn app.main:app --host "$API_HOST" --port "$API_PORT" \
    >"$LOG_DIR/api.log" 2>&1 </dev/null &
  cd "$ROOT"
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

# 4. Free the app port only when it is held by our own stale dev server.
if command -v ss >/dev/null 2>&1; then
  holder="$(ss -ltnp 2>/dev/null | awk -v p=":$APP_PORT" '$4 ~ p {print $0}' | head -1 || true)"
  if [ -n "$holder" ] && ! echo "$holder" | grep -q "next"; then
    echo "[dev] port $APP_PORT is held by: $holder" >&2
  fi
fi

# 5. Frontend in the foreground so the platform keeps this process alive.
cd "$ROOT/TKCreator-web"
export BACKEND_ORIGIN="http://$API_HOST:$API_PORT"
export NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-}"
echo "[dev] starting Next.js on 0.0.0.0:$APP_PORT (backend origin $BACKEND_ORIGIN)"
exec npx next dev --hostname 0.0.0.0 --port "$APP_PORT"
