---
'@digital-kickoff-labs/nonono-jose-server': minor
---

Clés API en lecture seule : `API_KEYS` (paires `nom=clé` séparées par des virgules, 32 caractères minimum par clé) permet aux scripts et agents de s'authentifier en `Authorization: Bearer <clé>` sans code e-mail. Chaque clé agit comme l'admin `api-<nom>@<ADMIN_EMAIL_DOMAIN>`, peut lire tous les fils via `GET /threads`, et reçoit 403 sur toute écriture.
