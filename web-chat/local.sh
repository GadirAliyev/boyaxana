#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
test -f ai-meslehetci/meslehetci.py || { echo "Əlavəni boyaxana qovluğuna yerləşdirin."; exit 1; }
VENV="$HOME/.venvs/boyaxana-chat"
python3 -m venv "$VENV"
"$VENV/bin/python" -m pip install -r web-chat/requirements.txt
if [ -z "${GEMINI_API_KEY:-}" ]; then
  printf "Gemini açarı (demo üçün Enter): "
  trap 'stty echo' EXIT INT TERM
  stty -echo
  read -r GEMINI_API_KEY
  stty echo
  printf '\n'
  export GEMINI_API_KEY
fi
echo 'http://127.0.0.1:8000'
if command -v open >/dev/null; then (sleep 3; open http://127.0.0.1:8000) & fi
exec "$VENV/bin/python" -m uvicorn app:app --app-dir web-chat --host 127.0.0.1 --port 8000
