---
'@digital-kickoff-labs/nonono-jose-server': minor
---

Les clés API `nom:reply=clé` peuvent aussi résoudre ou rouvrir un fil (`PATCH /threads/<id>` avec `{"resolved": true | false}`). Créer ou supprimer un fil reste refusé (403), et les clés `nom=clé` restent en lecture seule.
