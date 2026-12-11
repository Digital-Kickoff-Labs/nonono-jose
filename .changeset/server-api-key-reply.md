---
'@digital-kickoff-labs/nonono-jose-server': minor
---

Clés API autorisées à répondre : une entrée `nom:reply=clé` dans `API_KEYS` permet en plus de répondre dans un fil (`POST /threads/<id>/messages`). Créer, résoudre ou supprimer un fil reste refusé (403), et les clés `nom=clé` restent en lecture seule.
