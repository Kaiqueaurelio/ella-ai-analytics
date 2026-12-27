#!/usr/bin/env bash
# Desenvolvimento local: backend Rust (porta 8080) + frontend Vite (5173).
# Exige backend/.env com DATABASE_URL (Postgres), NVIDIA_API_KEY e GOOGLE_CLIENT_ID.
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Ella Ribeiro — Decode Analytics"
echo "[1/2] Backend Rust em http://localhost:8080"
(cd "$DIR/backend" && cargo run) &
BACKEND_PID=$!

echo "[2/2] Frontend em http://localhost:5173"
(cd "$DIR" && npm run dev) &
FRONTEND_PID=$!

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true; exit" INT TERM EXIT
wait
