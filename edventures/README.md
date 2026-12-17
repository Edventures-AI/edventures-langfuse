# Edventures deployment files

Everything Edventures-specific that is not a patch to Langfuse's own code lives here, so upstream merges never conflict with it.

- `docker-compose.yml`: the production stack on edventures-prod (stock images, external Postgres, shared network `edventures-shared`). Project name is pinned to `edventures-langfuse`: do not rename it, the data volumes are named after it.
- `deploy_langfuse.sh`: pulls secrets from Infisical, pulls the images and restarts. Run on the server: `~/apps/edventures-langfuse/edventures/deploy_langfuse.sh`.
- `clickhouse-config.d/`: turns off ClickHouse debug logs that filled the disk on 2026-11-12.

Branches: `main` mirrors `langfuse/langfuse` exactly (never commit there). `prod` is upstream's latest release tag merged in, plus this folder and the nested-prompt-name patch (`web/src/features/prompts/server/handlers/promptNameHandler.ts`, `web/src/pages/api/public/v2/prompts/[promptName]/[subPromptName]/index.ts`, `web/Dockerfile` memory flag). The running containers use stock images, so the patch only takes effect if an image is built from `prod`.

Upgrade: `git fetch upstream --tags`, merge the new tag into `prod`, resolve, push. Moving from Langfuse 3 to 4 needs its own plan (database migrations); set `LANGFUSE_IMAGE_TAG` only then.
