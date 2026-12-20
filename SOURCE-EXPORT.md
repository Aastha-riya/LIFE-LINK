# LifeLink source export

This archive contains the LifeLink application source, configuration, tests, and database migrations.

## Local development

1. Install Bun, then run `bun install`.
2. Copy `.env.example` to `.env` and set the target project's public URL and publishable key values.
3. Run `bun run dev`. Run tests with `bunx vitest run --maxWorkers=2`.

The actual `.env`, Git history, dependencies, caches, and build output are intentionally excluded. No service-role key or other secret is included. The currently wired LifeLink screens use the publishable client; the unused server helper is included as source but is not part of those workflows.

The migration files are included for source completeness. This export does not include existing MySQL records or user identities.
