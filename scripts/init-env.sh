#!/bin/sh
# Creates .env from .env.example with a freshly generated password.
# Usage: ./scripts/init-env.sh [--force]
set -eu
cd "$(dirname "$0")/.."

if [ -f .env ] && [ "${1:-}" != "--force" ]; then
  echo ".env already exists. Use --force to overwrite (the database password stored in an existing volume will NOT change)." >&2
  exit 1
fi

# 32 alphanumeric characters: safe in .env files, URLs and shells (no quoting needed).
password=$(head -c 256 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 32)
[ "${#password}" -eq 32 ] || { echo "Could not generate a password." >&2; exit 1; }

sed "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=${password}/" .env.example > .env
chmod 600 .env
echo "Created .env with a generated database password."
