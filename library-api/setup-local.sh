#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")"

for command in node npm docker; do
  if ! command -v "$command" >/dev/null 2>&1; then
    echo "Error: $command is required. Install Node.js 20+ and Docker with Compose." >&2
    exit 1
  fi
done

node -e 'if (Number(process.versions.node.split(".")[0]) < 20) { console.error("Error: Node.js 20+ is required."); process.exit(1); }'
docker compose version >/dev/null
docker info >/dev/null

export DB_PORT="${DB_PORT:-5433}"
export PORT="${PORT:-3000}"
export DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/library"

echo "Installing backend dependencies..."
npm --prefix backend install

echo "Building backend..."
npm --prefix backend run build

echo "Starting PostgreSQL and waiting for the schema..."
docker compose up --build --detach --wait --wait-timeout 120 postgres

echo "Starting the API on port ${PORT}."
echo "Swagger UI: http://localhost:${PORT}/api-docs"
echo "Press Ctrl+C to stop the API. The database will remain running."
echo "To stop the database, run: docker compose down (from library-api/)."

cd backend
exec npm start
