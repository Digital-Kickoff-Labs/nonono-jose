---
'@digital-kickoff-labs/nonono-jose-server': minor
---

API keys allowed to reply: an `API_KEYS` entry `name:reply=key` can also reply in a thread (`POST /threads/<id>/messages`). Creating, resolving or deleting a thread is still refused (403), and `name=key` keys stay read-only.
