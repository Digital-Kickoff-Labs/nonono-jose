---
'@digital-kickoff-labs/nonono-jose-server': minor
---

`ADMIN_EMAIL_DOMAIN` no longer defaults to a company domain: it is required when `NODE_ENV=production`, and `createServer` falls back to `example.com` otherwise (with a warning in production). In production, the server also warns when `ALLOWED_ORIGINS` accepts every origin. Startup checks are exposed as `productionConfigIssues(env)` and their messages are now in English.
