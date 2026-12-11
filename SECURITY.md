# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately through [GitHub security advisories](https://github.com/Digital-Kickoff-Labs/nonono-jose/security/advisories/new). Include the affected package and version, the steps to reproduce, and the impact you observed. We aim to acknowledge reports within 5 business days.

## Supported versions

Only the latest published version of each package receives security fixes.

## Security model and known limits

nonono-jose is a single-team, self-hosted review tool. Each instance trusts its own admin domain and nothing else. These behaviours are by design and are not vulnerabilities:

- Any e-mail address that receives a sign-in code gets a `user` account. Admins are the addresses on `ADMIN_EMAIL_DOMAIN`.
- A signed-in user can read the threads of a page when they know its project id and path. Listing a whole project or the whole server is reserved to admins.
- Screenshots and attachments are served at `/files/<uuid>` without authentication: the URL is the capability.
- There is no per-IP rate limiting. Sign-in codes expire after 10 minutes, allow 5 attempts, and can be requested once every 30 seconds per address. Put a reverse proxy or a WAF in front of the server if you need more.
- Presence is kept in memory: an instance is a single process.
- `ALLOWED_ORIGINS=*` is meant for development. Session tokens travel in an `Authorization` header, never in a cookie, but production instances should list the origins that embed the widget.

## Deployment checklist

- Serve the server over HTTPS only.
- Set `NODE_ENV=production`, `ADMIN_EMAIL_DOMAIN`, `RESEND_API_KEY`, `MAIL_FROM` and `ALLOWED_ORIGINS`.
- Keep `API_KEYS` and `AI_WEBHOOK_URL` on the server; generate API keys with at least 32 random characters (`openssl rand -hex 32`).
- Store `DB_PATH` on a persistent, backed-up volume.
