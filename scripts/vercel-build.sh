#!/usr/bin/env bash
# Vercel runs this instead of `npm run build`. It brings the database schema up
# to date and loads the demo shop once (only when the database has no shops yet).
set -euo pipefail
npx prisma generate
if [ -n "${DATABASE_URL:-}" ]; then
  # Migrations need a direct connection; Neon provides one as DATABASE_URL_UNPOOLED.
  DIRECT="${DATABASE_URL_UNPOOLED:-$DATABASE_URL}"
  DATABASE_URL="$DIRECT" npx prisma migrate deploy
  DATABASE_URL="$DIRECT" npx tsx prisma/seed-if-empty.ts
else
  echo "DATABASE_URL is not set: skipping migrations and demo data."
fi
npx next build
