---
'@digital-kickoff-labs/nonono-jose-server': minor
---

API keys of the form `name:reply=key` can also resolve or reopen a thread (`PATCH /threads/<id>` with `{"resolved": true | false}`). Creating or deleting a thread is still refused (403), and `name=key` keys stay read-only.
