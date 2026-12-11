# @digital-kickoff-labs/nonono-jose-client

## 0.6.1

### Patch Changes

- Web: pins no longer anchor to generated ids (Headless UI, Radix…) and threads already placed on them are found again; a thread whose element is missing opens from the panel. "All threads" leads to the thread on its page ("View on page") and lets you reply; a reply shows up without waiting for the real-time update.

## 0.6.0

### Minor Changes

- `useOverlay` now takes an options object: `useOverlay({ signedIn, storage, isAdmin })`. On mobile, a tool picked before storage finishes loading is no longer overwritten by the previous value.

## 0.5.0

### Minor Changes

- The selected tool (comment or AI) persists: it is kept in the widget storage and no longer resets to "Comment" on close. Only admins get the AI tool.

## 0.4.0

### Minor Changes

- "Page threads" panel: the threads of the current page, open ones first. A click scrolls to the thread pin and opens it. Admins open it from the comment tool counter, other users from a toolbar button.

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-js@0.4.0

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
  - @digital-kickoff-labs/nonono-jose-js@0.3.0

## 0.2.0

### Minor Changes

- Admin page served at the server root: feedback from every project, grouped by project. `GET /threads` (admin) lists every thread, `Conversations` accepts a missing `project` and offers to sign in when signed out.

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-js@0.2.0
