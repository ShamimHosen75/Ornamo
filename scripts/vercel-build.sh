#!/usr/bin/env bash
# Vercel runs this instead of `npm run build`. It brings the database schema up
# to date and loads the demo shop once (only when the database has no shops yet).
set -euo pipefail
npx prisma generate
if [ -n "${DATABASE_URL:-}" ]; then
  # Migrations need a direct connection; Neon provides one as DATABASE_URL_UNPOOLED.
  DIRECT="${DATABASE_URL_UNPOOLED:-$DATABASE_URL}"
  # Skip Prisma's advisory lock: a lock taken through a connection pooler can outlive the
  # build and block every later migration. Vercel runs one production build at a time.
  PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK=1 DATABASE_URL="$DIRECT" npx prisma migrate deploy
  DATABASE_URL="$DIRECT" npx tsx prisma/seed-if-empty.ts
else
  echo "DATABASE_URL is not set: skipping migrations and demo data."
fi
npx next build
