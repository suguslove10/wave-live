#!/bin/sh
set -e

echo "==> Ensuring PostgreSQL database is up-to-date..."
cd /app/apps/api
npx prisma db push --skip-generate || true

echo "==> Checking and running seed script if needed..."
node dist/prisma/seed.js || npx ts-node prisma/seed.ts || true

echo "==> Starting WaveLive NestJS API..."
cd /app
exec node apps/api/dist/src/main.js
