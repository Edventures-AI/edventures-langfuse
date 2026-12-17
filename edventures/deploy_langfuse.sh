#!/bin/bash
# Deploy Langfuse on the production server. Run from anywhere; it works in its own folder.
# Secrets come from Infisical (.env and ca.pem are git-ignored); needs INFISICAL_TOKEN or a CLI login.
# SKIP_INFISICAL=1 reuses the .env and ca.pem already in this folder. Images are stock
# Langfuse images; the version is LANGFUSE_IMAGE_TAG (default 3).
set -euo pipefail
cd "$(dirname "$0")"

echo "Starting Langfuse deployment sequence..."

PROJECT_ID="e54d669b-3aa1-4a9c-b4c1-df456f82612a"

if [ "${SKIP_INFISICAL:-0}" = "1" ]; then
  # Explicit opt-in: reuse the .env and ca.pem already in this folder (no Infisical login on the server).
  [ -s .env ] && [ -s ca.pem ] || { echo "SKIP_INFISICAL=1 but .env or ca.pem is missing here, stopping"; exit 1; }
  echo "! Reusing existing .env and ca.pem (SKIP_INFISICAL=1)"
else
  # 1. Production secrets
  infisical export --env=prod --projectId="$PROJECT_ID" --path="/" --output-file=.env
  echo "✓ Production .env file generated for Langfuse stack."

  # 2. DB CA certificate
  infisical export --env=prod --projectId="$PROJECT_ID" --path="/" --format=json | python3 -c "
  import sys, json
  data = json.load(sys.stdin)
  cert = next((i['value'] for i in data if i['key'] == 'DB_CA_CERT'), '') if isinstance(data, list) else data.get('DB_CA_CERT', '')
  print(cert.replace('\\\\n', '\\n'))
  " > ca.pem
  [ -s ca.pem ] || { echo "ca.pem is empty, stopping"; exit 1; }
  echo "✓ Production DB CA Certificate hydrated at ./ca.pem"

fi

# 3. Pull and start (no --build: the images are not built from this repo)
docker compose pull langfuse-web langfuse-worker
docker compose up -d

echo "Deployment complete."
