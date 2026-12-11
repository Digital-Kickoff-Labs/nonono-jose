# nonono-jose

<p align="center"><img src="https://i.makeagif.com/media/4-26-2023/1kn0r7.gif" alt="Nonono, José" width="360"></p>

![nonono-jose demo: sign in, comment an element, AI annotation, All threads](docs/images/demo.gif)

Self-hosted collaborative review for React (web) and React Native:

1. **Simple sign-in**: name, e-mail, then a 6-digit code sent by e-mail.
2. **Roles**: addresses on your admin domain (`ADMIN_EMAIL_DOMAIN`) are admins, every other address is a user.
3. **Pinned comments and threads**: a screenshot taken at click time, images and file attachments, replies, resolution, deletion by the author or an admin.
4. **Live cursors**: the mouse on the web, the finger on mobile.
5. **AI annotations (admin)**: collected across every page. On the web, the paper-plane button sends the batch to a webhook and removes what was sent; the panel keeps Copy and Clear. On React Native, sending stays in the panel.
6. **All threads (admin)**: one page that gathers a project's feedback, web and app together.
7. **Server admin page**: at the server root, the feedback of every project, project by project.

## Screenshots

| Sign in with an e-mail code | Comment an element |
| --- | --- |
| ![Sign in](docs/images/1-sign-in.png) | ![Comment composer](docs/images/2-comment.png) |
| **Pinned thread, with the screenshot taken at click time** | **AI annotations (admin)** |
| ![Pinned thread](docs/images/3-thread.png) | ![AI annotations panel](docs/images/4-ai-annotations.png) |
| **All threads (admin)** | **React Native (demo app, iPhone)** |
| ![All threads page](docs/images/5-all-threads.png) | <img src="docs/images/6-mobile.png" alt="React Native widget" width="260"> |

## How it works

```mermaid
flowchart LR
  Widget["Widget in your apps<br/>React · React Native"]
  Bots["Scripts and agents<br/>API_KEYS"]
  subgraph Server["nonono-jose server · self-hosted"]
    API["HTTP API + WebSocket"]
    DB[("SQLite<br/>threads, messages, files")]
  end
  Resend["Resend<br/>sign-in codes"]
  Webhook["Your AI webhook<br/>AI_WEBHOOK_URL"]
  Widget <-->|"comments, screenshots<br/>live cursors and updates"| API
  Bots -->|"read, reply, resolve"| API
  API --> DB
  API --> Resend
  API -->|"AI annotations"| Webhook
```

```mermaid
sequenceDiagram
  actor U as Reviewer
  participant W as Widget
  participant S as Server
  participant O as Other reviewers
  U->>W: Name + e-mail
  W->>S: Request a code
  S-->>U: 6-digit code by e-mail
  U->>W: Code
  W->>S: Verify, open the session
  U->>W: Click or touch an element, write a comment
  W->>W: Screenshot of the screen
  W->>S: Create the thread (element, page, screenshot)
  S-->>O: Pin and thread, live over WebSocket
  O->>S: Reply, resolve
  S-->>W: Update, live
```

You run the server yourself (Bun, SQLite, WebSocket). The only external service is [Resend](https://resend.com), to send sign-in codes.

> To have an AI assistant integrate the SDK into another project, give it [`INTEGRATION.md`](INTEGRATION.md).

## Getting started

### 1. Deploy the server

From a clone of this repository:

```sh
bun install
bun run server
```

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | HTTP and WebSocket port | `4000` |
| `DB_PATH` | SQLite file, keep it on a persistent volume | `nonono-jose.sqlite` |
| `RESEND_API_KEY`, `MAIL_FROM` | Sends the sign-in codes. Without them, codes are printed in the server log, and the server refuses to start in production. A Resend error (invalid key, unverified domain) is shown in the sign-in form | — |
| `ADMIN_EMAIL_DOMAIN` | Admin e-mail domain, e.g. `acme.com`. **Required in production** | `example.com` outside production |
| `ALLOWED_ORIGINS` | Browser origins allowed to call the server, comma-separated. `http://localhost` and `http://127.0.0.1` are equivalent. Set it in production: the server logs a warning when every origin is accepted | `*` |
| `API_KEYS` | Access keys for scripts and agents, **read-only** by default: comma-separated `name=key` pairs, 32 characters minimum per key (`ci-bot=$(openssl rand -hex 32)`). Sent as `Authorization: Bearer <key>`, each key acts as the admin `api-<name>@<ADMIN_EMAIL_DOMAIN>` (lower-cased name, printed at startup), without an e-mail code: you know who reads, and you revoke a key by removing its pair. Any non-`GET` request made with a key gets a 403, except for a key declared as `name:reply=key`, which may also reply in a thread (`POST /threads/<id>/messages`) and resolve or reopen it (`PATCH /threads/<id>`), nothing else: no creation, no deletion | — |
| `AI_WEBHOOK_URL` | Where AI annotations are sent: one URL for every project, or comma-separated `project=url` pairs, a bare URL serving the others (`shop=https://…,mobile=https://…`). Stays on the server, never in a bundle | — |

- In production: HTTPS (the WebSocket then uses `wss://`), `NODE_ENV=production`, `ADMIN_EMAIL_DOMAIN`, and `ALLOWED_ORIGINS` limited to the sites that embed the widget.
- Run a single server process (presence is kept in memory).
- The webhook receives `{ project, markdown, sentBy }`. `markdown` has one line per annotation, grouped by page: selector, start of the element's text, instruction. `sentBy` is `Name <e-mail>`.
- `GET /health` answers `{ "ok": true }`.
- With a key from `API_KEYS`, `GET /threads` returns every thread of every project, `GET /projects/<project>/threads` those of one project; each thread carries `resolved`. Example: `curl -H "Authorization: Bearer $NONONO_JOSE_API_KEY" https://review.example.com/threads`. A `:reply` key answers with `curl -X POST -H "Authorization: Bearer $NONONO_JOSE_API_KEY" -H 'Content-Type: application/json' -d '{"body":"…"}' https://review.example.com/threads/<id>/messages`; the reply shows under the key's account. It resolves a thread with `curl -X PATCH -H "Authorization: Bearer $NONONO_JOSE_API_KEY" -H 'Content-Type: application/json' -d '{"resolved":true}' https://review.example.com/threads/<id>` (`false` reopens it).
- `GET /` serves the admin page that gathers the feedback of **every** project (`https://review.example.com/`). You sign in with a code, as in the widget; only admin addresses see the threads. `bun run server` builds the widget stylesheet first: without it the API still starts, but the page answers 500.

### 2. Pick a project id

`project` is a free-form string, for example `my-app`. **Use the same one for the website and the app** to find all their feedback on a single "All threads" page (step 5). Different ids keep the feedback apart.

### 3. Install the packages

The packages are published on the public npm registry, no token needed:

```sh
npm install @digital-kickoff-labs/nonono-jose-react              # web
npx expo install @digital-kickoff-labs/nonono-jose-react-native  # mobile
```

The packages ship compiled JavaScript and their types: no bundler configuration is needed.

### 4a. Add the widget on the web (React, Next.js)

```tsx
import { NononoJose } from '@digital-kickoff-labs/nonono-jose-react'

<NononoJose serverUrl="https://review.example.com" project="my-app" />
```

- Add it once, in the root layout. The component is already `'use client'`.
- The import loads the widget stylesheet: Tailwind without Preflight (the host page is not reset), Lucide icons, Outfit and Fraunces fonts. Classes are prefixed with `nj:`.
- `path` is optional: it defaults to `location.pathname`, tracked even with a client-side router.
- Comments are attached to a DOM element, through a CSS selector and a relative position inside that element.
- The session is kept in `localStorage`; `storage` lets you provide another one.

### 4b. Add the widget on mobile (React Native, Expo)

```sh
npx expo install react-native-svg react-native-safe-area-context @react-native-async-storage/async-storage expo-clipboard react-native-view-shot expo-document-picker expo-image-picker
```

```tsx
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Clipboard from 'expo-clipboard'
import { getDocumentAsync } from 'expo-document-picker'
import { launchImageLibraryAsync } from 'expo-image-picker'
import { Slot, usePathname } from 'expo-router'
import { captureRef } from 'react-native-view-shot'
import { NononoJose } from '@digital-kickoff-labs/nonono-jose-react-native'

const screen = usePathname()

<NononoJose
  serverUrl="https://review.example.com"
  project="my-app"
  screen={screen}
  storage={AsyncStorage}
  copyToClipboard={Clipboard.setStringAsync}
  captureRef={captureRef}
  getDocumentAsync={getDocumentAsync}
  launchImageLibraryAsync={launchImageLibraryAsync}
>
  <Slot />
</NononoJose>
```

- Everything works in Expo Go: native modules come from the app, the SDK does not depend on them. Only `react-native-svg` and `react-native-safe-area-context` are required (the latter already ships with expo-router).
- Without `storage`, the session ends with the app.
- Without `copyToClipboard`, "Copy" opens the native share sheet.
- Without `captureRef` or `captureScreen`, comments are sent without a screenshot. The screenshot is taken at touch time, without the widget.
- `captureScreen` (react-native-view-shot) is preferred over `captureRef`: it captures the whole window, native modals included. The widget is hidden during the capture (two frames, then the capture), and the touch pulse starts right after.
- `overlayContainer` renders the widget layer inside the given component. On iOS, `FullWindowOverlay` from react-native-screens puts it above native modals (`presentation: 'fullScreenModal'`), provided it is made non-modal for VoiceOver (see the snippet below); the widget screens then open as full-screen views instead of a `Modal`. The SDK does not depend on react-native-screens.
- Only pass `captureScreen` or `captureRef` when the native module is in the binary: an OTA update can reach a binary built without it, and importing react-native-view-shot then fails at load time.
- On touch, the widget records the app element under the finger: component names, `testID`, `accessibilityLabel`, `nativeID` and text, for example `CheckoutScreen › CustomerPicker [testID=customer-picker]` "Select a customer". It is added to AI annotations and to the comment thread. It needs React Native 0.82 or later with the New Architecture; elsewhere only the position is kept. In production, minified names are ignored: put `testID`s on important elements. Known limits: children order wins (a sibling raised with `zIndex` is not seen on top), and only the `pointerEvents` prop counts, not `style.pointerEvents`.
- "Screen threads" lists the threads of the current screen, open ones first. An admin opens it from the blue counter of the comment tool, others from the toolbar button as soon as there is a thread.
- Without `getDocumentAsync`, files cannot be attached on iOS and Android.
- With `launchImageLibraryAsync`, a second button attaches screenshots or photos from the photo library.
- On iOS and Android, sign-in, a comment, a thread or an annotation open in a dedicated screen with a back button. A thread reads like a conversation: header with status and actions, large messages, screenshot behind "View screenshot" (full screen), reply box pinned above the keyboard. An animated glow runs around the screen while a tool is active; it stays still when "Reduce Motion" is on.
- Comments and touches are positioned relative to the screen size.

Above native modals, with full-screen capture:

```tsx
import type { ReactNode } from 'react'
import { Platform, TurboModuleRegistry } from 'react-native'
import { FullWindowOverlay } from 'react-native-screens'

// An OTA update can reach a binary without react-native-view-shot: only import it when it is there.
const viewShot = Platform.OS !== 'web' && TurboModuleRegistry.get('RNViewShot') ? (require('react-native-view-shot') as typeof import('react-native-view-shot')) : null

// FullWindowOverlay is modal for VoiceOver by default: the app underneath would become inaccessible.
// Declared at module level: a component recreated on every render would remount the whole widget.
function ReviewOverlay({ children }: { children: ReactNode }) {
  return <FullWindowOverlay unstable_accessibilityContainerViewIsModal={false}>{children}</FullWindowOverlay>
}

<NononoJose
  // …
  captureScreen={viewShot?.captureScreen}
  captureRef={viewShot?.captureRef}
  overlayContainer={Platform.OS === 'ios' ? ReviewOverlay : undefined}
>
```

### 5. Follow the feedback: the "All threads" page (admin)

The `Conversations` component lists every thread of a project, grouped by page or screen, open ones first. It is for admins only. Mount it on a route of the host app, and link the widget's inbox button to it:

```tsx
// Web
import { Conversations } from '@digital-kickoff-labs/nonono-jose-react'
<Conversations serverUrl="https://review.example.com" project="my-app" onBack={() => router.back()} />
<NononoJose serverUrl="https://review.example.com" project="my-app" onOpenConversations={() => router.push('/review')} />

// React Native
import { Conversations } from '@digital-kickoff-labs/nonono-jose-react-native'
<Conversations serverUrl="https://review.example.com" project="my-app" storage={AsyncStorage} onBack={() => router.back()} />
```

With the same `project` on the website and the app (step 2), this page gathers the feedback of both. Without `project` (web only), `Conversations` lists every project on the server: that is the page served at the server root. Signed out, it shows the sign-in form.

### 6. Check the integration

1. Open the website or the app: the « Se connecter pour commenter » (sign in to comment) bar shows at the bottom right.
2. Sign in with an admin address: the code is printed in the server log as long as Resend is not configured.
3. Click or touch an element, write, send: a pin appears, and the thread shows the screenshot.
4. Open "All threads": the thread is there.

If sign-in shows « Impossible de joindre … (Failed to fetch) », the browser could not read the response: `serverUrl` must point to the server, over HTTPS if the page is, and `ALLOWED_ORIGINS` must contain the page origin (`https://app.example.com`, no trailing slash). Resend keys have nothing to do with it.

## Security model

nonono-jose is built for one team reviewing its own products. Know these limits before you expose an instance:

- **Anyone can sign in.** Any address that receives the e-mail code gets a `user` account. Only `ADMIN_EMAIL_DOMAIN` addresses are admins.
- **Threads are readable by signed-in users who know where to look.** A signed-in user can read the threads of a page if they know its project id and path. Listing every thread of a project or of the server is reserved to admins. Do not put secrets in comments.
- **Attachments are capability URLs.** Screenshots and files are served at `/files/<uuid>` without authentication: whoever has the link can open the file.
- **No per-IP rate limiting.** Sign-in codes expire after 10 minutes, allow 5 attempts, and can be requested once every 30 seconds per address, but there is no global limit per IP. Put a reverse proxy or a WAF in front if you need one.
- **Single process.** Presence is kept in memory: run one server process.
- **`ALLOWED_ORIGINS=*` is for development.** Session tokens travel in a header, never in a cookie, but in production list the origins that embed the widget.

Report vulnerabilities as described in [`SECURITY.md`](SECURITY.md).

## Packages

[Turborepo](https://turbo.build) monorepo, installed with Bun. Each SDK can evolve on its own. A new SDK is a new folder in `packages/`.

| Package | Purpose |
| --- | --- |
| `@digital-kickoff-labs/nonono-jose-js` | JavaScript SDK: types, HTTP client, limits shared with the server, formatting, markdown |
| `@digital-kickoff-labs/nonono-jose-react` | React SDK |
| `@digital-kickoff-labs/nonono-jose-react-native` | React Native SDK |
| `@digital-kickoff-labs/nonono-jose-client` | Headless React client shared by both UI SDKs: session, threads, realtime, overlay state, forms, browser capture and files |
| `@digital-kickoff-labs/nonono-jose-server` | Bun, SQLite and WebSocket server |

The JavaScript SDK can be imported on its own, without React:

```ts
import { createApi } from '@digital-kickoff-labs/nonono-jose-js'
```

## Local demo

```sh
bun install
bun run example     # web, and native rendered by react-native-web
bun run dev:app     # iOS and Android, in Expo Go (SDK 54)
```

- Web: http://localhost:3000
- Native, rendered by react-native-web: http://localhost:3000/native
- Sign-in codes are printed in the terminal. Any `@example.com` address is an admin.

## Development

```sh
bun run typecheck
bun run test
bun run build
```

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the workflow, changesets and releases.

## Known limitations

- **In-memory presence**: a single server process. Running several would need a shared bus, Redis for example.
- **Web cursor**: x is relative to the document width, y in page pixels. Between very different screen widths, the height can drift.
- **Orphan pin**: a pin whose element left the page is no longer displayed. The thread stays in the database.
- **Pin position**: recomputed every 500 ms and on resize.
- **No e-mail notifications** or mentions yet.
- **All threads** does not tell whether feedback comes from the website or the app: only the page or screen tells them apart.
- **Server admin page**: no live updates, reload the page to see new feedback.
- **Interface language**: the widget and the server messages are in French for now.

## License

[MIT](LICENSE)
