# @digital-kickoff-labs/nonono-jose-server

## 0.5.0

### Minor Changes

- 5897f4a: `ADMIN_EMAIL_DOMAIN` no longer defaults to a company domain: it is required when `NODE_ENV=production`, and `createServer` falls back to `example.com` otherwise (with a warning in production). In production, the server also warns when `ALLOWED_ORIGINS` accepts every origin. Startup checks are exposed as `productionConfigIssues(env)` and their messages are now in English.
- 5897f4a: API keys of the form `name:reply=key` can also resolve or reopen a thread (`PATCH /threads/<id>` with `{"resolved": true | false}`). Creating or deleting a thread is still refused (403), and `name=key` keys stay read-only.
- 5897f4a: API keys allowed to reply: an `API_KEYS` entry `name:reply=key` can also reply in a thread (`POST /threads/<id>/messages`). Creating or deleting a thread is still refused (403), and `name=key` keys stay read-only.
- 5897f4a: Read-only API keys: `API_KEYS` (comma-separated `name=key` pairs, at least 32 characters per key) lets scripts and agents authenticate with `Authorization: Bearer <key>` without an email code. Each key acts as the admin `api-<name>@<ADMIN_EMAIL_DOMAIN>`, can read every thread through `GET /threads`, and gets 403 on any write.

## 0.4.3

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-react@0.5.0

## 0.4.2

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-react@0.4.2

## 0.4.1

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-react@0.4.1

## 0.4.0

### Minor Changes

- React Native: `overlayContainer` renders the widget above native modals (`FullWindowOverlay` on iOS), `captureScreen` captures the whole window without the widget, and each tap records the app element under the finger (components, `testID`, text) for AI annotations and comments (`Anchor.label`, stored by the server). "Screen threads" panel, opened from the comment tool counter for admins and from a toolbar button for other users.

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-js@0.4.0
  - @digital-kickoff-labs/nonono-jose-react@0.4.0

## 0.3.0

### Minor Changes

- Feedback from the first production rollout:
  - AI annotations (web): a toolbar button sends the annotations of every page in one click, then clears the batch.
  - Condensed webhook: `{ project, markdown, sentBy }`, with one line per annotation. `notes` is removed and `sentBy` becomes `Name <email>`.
  - `AI_WEBHOOK_URL` accepts one URL per project (`project=url`).
  - A message screenshot is hidden behind "View screenshot", which opens it full screen.
  - Resolve, Reopen and Delete become icon buttons (web).

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-react@0.3.0
  - @digital-kickoff-labs/nonono-jose-js@0.3.0

## 0.2.0

### Minor Changes

- Admin page served at the server root: feedback from every project, grouped by project. `GET /threads` (admin) lists every thread, `Conversations` accepts a missing `project` and offers to sign in when signed out.

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-react@0.2.0
  - @digital-kickoff-labs/nonono-jose-js@0.2.0
