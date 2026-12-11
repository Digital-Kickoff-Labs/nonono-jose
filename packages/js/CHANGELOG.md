# @digital-kickoff-labs/nonono-jose-js

## 0.4.0

### Minor Changes

- React Native: `overlayContainer` renders the widget above native modals (`FullWindowOverlay` on iOS), `captureScreen` captures the whole window without the widget, and each tap records the app element under the finger (components, `testID`, text) for AI annotations and comments (`Anchor.label`, stored by the server). "Screen threads" panel, opened from the comment tool counter for admins and from a toolbar button for other users.
- "Page threads" panel: the threads of the current page, open ones first. A click scrolls to the thread pin and opens it. Admins open it from the comment tool counter, other users from a toolbar button.

## 0.3.0

### Minor Changes

- Feedback from the first production rollout:
  - AI annotations (web): a toolbar button sends the annotations of every page in one click, then clears the batch.
  - Condensed webhook: `{ project, markdown, sentBy }`, with one line per annotation. `notes` is removed and `sentBy` becomes `Name <email>`.
  - `AI_WEBHOOK_URL` accepts one URL per project (`project=url`).
  - A message screenshot is hidden behind "View screenshot", which opens it full screen.
  - Resolve, Reopen and Delete become icon buttons (web).

## 0.2.0

### Minor Changes

- Admin page served at the server root: feedback from every project, grouped by project. `GET /threads` (admin) lists every thread, `Conversations` accepts a missing `project` and offers to sign in when signed out.
