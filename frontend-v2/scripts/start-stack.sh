#!/usr/bin/env bash
set -e

# Bring up backend
echo "Starting backend..."
cd "$(dirname "$0")/../.." && docker compose up -d backend

# Wait for backend
echo "Waiting for backend on :8000..."
for i in {1..30}; do
  if curl -s http://localhost:8000/api/health > /dev/null 2>&1; then
    echo "Backend ready."
    break
  fi
  sleep 1
done

# Start frontend
echo "Starting frontend..."
cd "$(dirname "$0")" && npm run dev
