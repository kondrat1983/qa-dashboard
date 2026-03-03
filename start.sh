#!/usr/bin/env bash
# ============================================================
#  QA Dashboard v3 — Local Server (macOS / Linux)
# ============================================================
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIST_DIR="$SCRIPT_DIR/dist"
PORT=3031

echo ""
echo "  ╔══════════════════════════════════════════╗"
echo "  ║  QA Dashboard v3 — Command & Control     ║"
echo "  ╚══════════════════════════════════════════╝"
echo ""

if [ ! -d "$DIST_DIR" ]; then
  echo "  [INFO] No dist/ found — building…"
  cd "$SCRIPT_DIR"
  [ ! -d "node_modules" ] && npm install
  npm run build
fi

LAN_IP=$(ipconfig getifaddr en0 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}')
echo "  Local:   http://localhost:$PORT"
[ -n "$LAN_IP" ] && echo "  Network: http://$LAN_IP:$PORT"
echo "  Press Ctrl+C to stop."
echo ""

if command -v npx &>/dev/null; then
  cd "$DIST_DIR" && npx --yes serve -l "$PORT" -s .
elif command -v python3 &>/dev/null; then
  cd "$DIST_DIR" && python3 -m http.server "$PORT"
else
  echo "  [ERROR] Install Node.js or Python to serve the app."
  exit 1
fi
