---
'@digital-kickoff-labs/nonono-jose-server': minor
---

Read-only API keys: `API_KEYS` (comma-separated `name=key` pairs, at least 32 characters per key) lets scripts and agents authenticate with `Authorization: Bearer <key>` without an email code. Each key acts as the admin `api-<name>@<ADMIN_EMAIL_DOMAIN>`, can read every thread through `GET /threads`, and gets 403 on any write.
