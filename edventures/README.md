# Edventures deployment files

Everything Edventures-specific that is not a patch to Langfuse's own code lives here, so upstream merges never conflict with it.

- `docker-compose.yml`: the production stack on edventures-prod (stock images, external Postgres, shared network `edventures-shared`). Project name is pinned to `edventures-langfuse`: do not rename it, the data volumes are named after it.
- `deploy_langfuse.sh`: pulls secrets from Infisical, pulls the images and restarts. Run on the server: `~/apps/edventures-langfuse/edventures/deploy_langfuse.sh`.
- `clickhouse-config.d/`: turns off ClickHouse debug logs that filled the disk on 2026-11-12.

Branches: `main` mirrors `langfuse/langfuse` exactly (never commit there). `prod` is upstream's latest release tag merged in, plus this folder and nothing else: no Langfuse code is patched. Folder prompt names (`anna/general/general-coach`) work on stock Langfuse because the SDK sends the slash as `%2F`; the old `[subPromptName]` patch was removed on 2026-12-17 after a test showed stock 3.227.1 resolves names of every depth.

Upgrade: `git fetch upstream --tags`, merge the new release tag into `prod`, set the same version as the `LANGFUSE_IMAGE_TAG` default in `docker-compose.yml`, push, then `git pull` and run `deploy_langfuse.sh` on the server. Read the release notes first; take a `pg_dump` and a ClickHouse volume backup before any upgrade that runs migrations.

History: moved from 3.227.1 to 4.99.0 on 2026-12-17 via 4.82.0 (Langfuse's v3-to-v4 guide, default `events_only` write mode). Backups from before each step are in `~/backups/langfuse-v4-20261217/` on the server (Postgres dumps at 3.227.1 and 4.82.0, ClickHouse, MinIO and Redis volume tars). The v4 background migration `step_5_drop_pid_tid_sorting_tables` runs since `LANGFUSE_BACKGROUND_MIGRATION_V4_DROP_PID_TID_SORTING_TABLES` was set to `true` in `docker-compose.yml`.

4.99.0 to 4.101.0 on branch `chore/langfuse-4.101.0` (2026-12-18), with ClickHouse 26.6.2.81 to 26.6.8.7 (same 26.6 line, patch only). Six Postgres migrations run on start (AI gateway tables: MCP OAuth, gateway policies and their assignments, MCP client credentials, MCP access policies, a copy of the old model access rules into the new policies table; one nullable column on tracing readiness settings); no ClickHouse migration. No env change is required: the new `CLICKHOUSE_DISABLE_FINAL_ON_JOINED_TABLES` defaults to `auto`. Take a `pg_dump` and a ClickHouse volume backup before deploying it.
