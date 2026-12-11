# @digital-kickoff-labs/nonono-jose-react-native

## 0.2.5

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-client@0.6.1

## 0.2.4

### Patch Changes

- After a comment draft is closed, tapping the dock (including the button that closes nonono-jose) no longer opens a new comment.

## 0.2.3

### Patch Changes

- `useOverlay` now takes an options object: `useOverlay({ signedIn, storage, isAdmin })`. On mobile, a tool picked before storage finishes loading is no longer overwritten by the previous value.
- iOS and Android: tapping a button of the AI annotations panel (Copy, Send, Clear, Close) no longer opens a comment draft. The placement layer is no longer mounted under an open panel.
- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-client@0.6.0

## 0.2.2

### Patch Changes

- The selected tool (comment or AI) persists: it is kept in the widget storage and no longer resets to "Comment" on close. Only admins get the AI tool.
- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-client@0.5.0

## 0.2.1

### Patch Changes

- React Native: on iOS and Android, a thread opens in a dedicated, readable conversation screen (sticky header with status, Resolve/Reopen and Delete as icons, 16 px messages, highlighted first comment, scrolled to the bottom). The screenshot collapses behind "View screenshot" and opens full screen; the reply field stays pinned at the bottom, above the keyboard. react-native-web keeps the card.

## 0.2.0

### Minor Changes

- React Native: `overlayContainer` renders the widget above native modals (`FullWindowOverlay` on iOS), `captureScreen` captures the whole window without the widget, and each tap records the app element under the finger (components, `testID`, text) for AI annotations and comments (`Anchor.label`, stored by the server). "Screen threads" panel, opened from the comment tool counter for admins and from a toolbar button for other users.

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-js@0.4.0
  - @digital-kickoff-labs/nonono-jose-client@0.4.0

## 0.1.2

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-client@0.3.0
  - @digital-kickoff-labs/nonono-jose-js@0.3.0

## 0.1.1

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-client@0.2.0
  - @digital-kickoff-labs/nonono-jose-js@0.2.0
