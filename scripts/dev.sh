#!/usr/bin/env bash
# Dev preview entry point.
#
# The platform starts the current project's preview through this script and
# serves it on the project's app port (3000). The ordering below is deliberate:
# the Next.js front-end owns 3000 *first* and only then does the FastAPI backend
# come up on 8000, so the preview stays pinned to the user-facing app rather than
# to the API helper process.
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

# ---------------------------------------------------------------- port helpers
http_code() {
  # Only the formatted status is meaningful. A refused connection makes curl
  # print "000" *and* exit non-zero, and appending a fallback would turn that
  # into "000000" -- which must never look like a live server.
  local code
  code="$(curl -s -o /dev/null -m 15 -w "%{http_code}" "http://127.0.0.1:$APP_PORT/" 2>/dev/null || true)"
  code="${code: -3}"
  case "$code" in
    [1-5][0-9][0-9]) printf '%s' "$code" ;;
    *) printf '000' ;;
  esac
}
# "answered" rather than "answered 200": Next.js replies 500 to the very first
# request while it finishes compiling, which must not look like a failed start.
app_responsive() {
  [ "$(http_code)" != "000" ]
}
app_healthy() {
  [ "$(http_code)" = "200" ]
}
port_holder() {
  ss -ltnp 2>/dev/null | awk -v p=":$APP_PORT" '$4 ~ p {print $0}' | head -1 || true
}
port_served_by_next() {
  local holder
  holder="$(port_holder)"
  [ -n "$holder" ] && printf '%s' "$holder" | grep -q "next"
}

# 3. Front-end owns the app port. A listener that is shutting down must not be
#    mistaken for a healthy one, so reuse requires two responsive probes plus a
#    listener that is actually one of our Next.js processes.
if app_responsive && port_served_by_next; then
  sleep 3
  if app_responsive && port_served_by_next; then
    echo "[dev] reusing front-end already listening on $APP_PORT"
    WEB_PID=""
  fi
fi

if [ -z "${WEB_PID:-}" ]; then
  holder="$(port_holder)"
  if [ -n "$holder" ] && printf '%s' "$holder" | grep -q "next"; then
    echo "[dev] stopping stale front-end holder on $APP_PORT"
    printf '%s' "$holder" | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2 | xargs -r kill
    sleep 3
  fi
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
# the platform's own readiness probe arrives. Next.js dev needs a moment to
# rebuild its client manifest after the first render, so this waits up to 90s.
for _ in $(seq 1 45); do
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

# 5. Stay alive as long as the front-end serves; restart our own front-end if it
#    dies (a preview that silently lost its app must not look healthy).
if [ -n "${WEB_PID:-}" ]; then
  wait "$WEB_PID"
else
  while true; do
    sleep 30
    if ! app_responsive; then
      echo "[dev] front-end stopped answering; exiting so the platform can restart it" >&2
      exit 1
    fi
  done
fi
