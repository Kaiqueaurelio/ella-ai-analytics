#!/usr/bin/env bash
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"

echo "=========================================================="
echo "                   ELLA RIBEIRO                           "
echo "      Assistente de IA da Decode Analytics                "
echo "=========================================================="

echo "[1/2] Iniciando Backend Rust (Axum + SQLite + NVIDIA NIM)..."
cd "$DIR/backend"
cargo run &
BACKEND_PID=$!

echo "[2/2] Verificando dependências e iniciando Frontend React (Vite)..."
cd "$DIR/frontend"
if [ ! -d "node_modules" ]; then
  echo "Instalando dependências do frontend..."
  npm install
fi
npm run dev &
FRONTEND_PID=$!

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true; exit" INT TERM EXIT

echo ""
echo "✨ ELLA RIBEIRO está em execução!"
echo "👉 Frontend: http://localhost:5173"
echo "👉 Backend API: http://localhost:8080"
echo "Pressione Ctrl+C para encerrar."
echo ""

wait
