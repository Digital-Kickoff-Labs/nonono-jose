# Integrating nonono-jose — guide for an AI assistant

This document is for a coding assistant that has to add nonono-jose to an application. Follow the steps in order, do not invent any prop, and finish with the verification. The [README](README.md) details every option.

## What nonono-jose does

A review widget laid over an app: people sign in with an e-mail code, click or touch an element to leave a comment on it (with an automatic screenshot and attachments), reply, resolve. Admins also write annotations for an AI and browse every thread of the project. The server is self-hosted (Bun, SQLite, WebSocket).

The widget interface is in French: the labels quoted below are the ones the user will see.

## 0. Ask the user first

Do not guess these values:

| Question | Used in |
| --- | --- |
| URL of the nonono-jose server (e.g. `https://review.example.com`) | `serverUrl` |
| Project id (e.g. `my-app`). **The same one** for the website and the app if they should share the "All threads" page | `project` |
| Route to create for the "All threads" admin page (e.g. `/review`), or none | `Conversations`, `onOpenConversations` |

## 1. Identify the platform

| The host app uses… | Package | Section |
| --- | --- | --- |
| React DOM, Next.js, Vite, Remix | `@digital-kickoff-labs/nonono-jose-react` | 3a |
| React Native with Expo (Expo Go or dev client) | `@digital-kickoff-labs/nonono-jose-react-native` | 3b |
| React Native without Expo | `@digital-kickoff-labs/nonono-jose-react-native` | 3b, replacing `npx expo install` with the usual install command |
| No React | `@digital-kickoff-labs/nonono-jose-js` (API only, no widget) | — |

## 2. Install

The packages are on the public npm registry. No `.npmrc` and no token are needed. Install the platform package; its internal dependencies follow:

```sh
npm install @digital-kickoff-labs/nonono-jose-react             # web (or pnpm add, yarn add, bun add)
npx expo install @digital-kickoff-labs/nonono-jose-react-native  # Expo
```

## 3a. Web (React)

Add the widget **once**, in the root layout, outside any route:

```tsx
import { NononoJose } from '@digital-kickoff-labs/nonono-jose-react'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <NononoJose serverUrl="https://review.example.com" project="my-app" onOpenConversations={() => router.push('/review')} />
      </body>
    </html>
  )
}
```

| Prop | Required | Purpose |
| --- | --- | --- |
| `serverUrl` | yes | Server URL, no trailing slash |
| `project` | yes | Project id |
| `path` | no | Current page. Defaults to `location.pathname`, tracked automatically: do not pass it unless the routing is unusual |
| `storage` | no | Session storage. Defaults to `localStorage` |
| `onOpenConversations` | no | Shows admins a button to "All threads". Omit it when there is no admin route |

Specifics:
- **Next.js**: no configuration (the packages ship compiled JavaScript). The component already carries `'use client'`: do not add one and do not wrap it in a `dynamic` without SSR, it mounts itself on the client.
- The import loads the styles, icons and fonts. **Do not import any extra CSS** and do not touch the host's Tailwind: the widget classes are prefixed with `nj:`, without Preflight.
- Content Security Policy: allow `connect-src` to `serverUrl` over `https:` and `wss:`, and `img-src` to `serverUrl` (screenshots and attachments) as well as `data:` (profile pictures).

## 3b. React Native (Expo)

Install the native modules, all included in Expo Go:

```sh
npx expo install react-native-svg react-native-safe-area-context @react-native-async-storage/async-storage expo-clipboard react-native-view-shot expo-document-picker expo-image-picker
```

Wrap the navigation **at the root**, once. With expo-router, in `app/_layout.tsx`:

```tsx
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Clipboard from 'expo-clipboard'
import { getDocumentAsync } from 'expo-document-picker'
import { launchImageLibraryAsync } from 'expo-image-picker'
import { Slot, router, usePathname } from 'expo-router'
import { captureRef } from 'react-native-view-shot'
import { NononoJose } from '@digital-kickoff-labs/nonono-jose-react-native'

export default function RootLayout() {
  const screen = usePathname()
  return (
    <NononoJose
      serverUrl="https://review.example.com"
      project="my-app"
      screen={screen}
      storage={AsyncStorage}
      copyToClipboard={Clipboard.setStringAsync}
      captureRef={captureRef}
      getDocumentAsync={getDocumentAsync}
      launchImageLibraryAsync={launchImageLibraryAsync}
      onOpenConversations={() => router.push('/review')}
    >
      <Slot />
    </NononoJose>
  )
}
```

| Prop | Required | Purpose |
| --- | --- | --- |
| `serverUrl`, `project` | yes | Same as on the web |
| `screen` | yes | Current screen (`usePathname()` with expo-router, the route name with React Navigation) |
| `children` | yes | The app: the widget floats above it |
| `storage` | recommended | `AsyncStorage`. Without it, the session ends with the app |
| `copyToClipboard` | no | `Clipboard.setStringAsync`. Without it, "Copy" opens the share sheet |
| `captureRef` | recommended | `captureRef` from react-native-view-shot. Without it or `captureScreen`, no screenshot |
| `captureScreen` | recommended | `captureScreen` from react-native-view-shot, preferred over `captureRef`: it also sees native modals |
| `overlayContainer` | iOS with native modals | `FullWindowOverlay` from react-native-screens: the widget goes above `fullScreenModal` screens |
| `getDocumentAsync` | no | Attachments from Files |
| `launchImageLibraryAsync` | no | Screenshots and photos from the photo library |
| `onOpenConversations` | no | Admin button to "All threads" |

Specifics:
- Pass the library **functions**, not their result: `captureRef={captureRef}`, not `captureRef={captureRef(ref)}`.
- Does the app have `presentation: 'modal'` or `'fullScreenModal'` screens? On iOS, pass as `overlayContainer` a `FullWindowOverlay` (react-native-screens, already present with expo-router) **made non-modal for VoiceOver**, as below, together with `captureScreen`; otherwise the widget stays under the modal and the screenshot does not see it.
- Only pass `captureScreen` / `captureRef` when react-native-view-shot is in the binary: an OTA update can reach a binary built without it, and its import then fails at load time. Check it is there before importing it:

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

- So that the AI can find the code of a touched element, put `testID`s on important elements: in production, component names are minified and ignored. This requires React Native 0.82+ with the New Architecture.
- With React Navigation and no expo-router, derive `screen` from the navigator state (name of the active route) and place `NononoJose` around the `NavigationContainer`.
- No `SafeAreaProvider` in the app? It still works; expo-router already provides one.
- The server must be reachable from the phone: not `localhost` on a real device, but the machine IP or the deployed URL. In development on Android, allow cleartext HTTP or use HTTPS.

## 4. "All threads" admin page

Create the route chosen in step 0 and mount `Conversations` there with **the same `project`**:

```tsx
// Web, e.g. app/review/page.tsx
'use client'
import { Conversations } from '@digital-kickoff-labs/nonono-jose-react'
export default function Review() {
  return <Conversations serverUrl="https://review.example.com" project="my-app" onBack={() => history.back()} />
}

// React Native, e.g. app/review.tsx
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'
import { Conversations } from '@digital-kickoff-labs/nonono-jose-react-native'
export default function Review() {
  return <Conversations serverUrl="https://review.example.com" project="my-app" storage={AsyncStorage} onBack={() => router.back()} />
}
```

- On React Native, pass the **same `storage`** as the widget, otherwise the page asks to sign in again.
- The page is for admins only (addresses on the `ADMIN_EMAIL_DOMAIN` domain); others see « Réservé aux admins » (admins only).

## 5. Server

If it is not deployed yet, or if the host app has a new origin:
- Add the site origin (`https://app.example.com`, no trailing slash) to `ALLOWED_ORIGINS`. Native apps send no origin and are not affected.
- In production, `RESEND_API_KEY`, `MAIL_FROM` and `ADMIN_EMAIL_DOMAIN` are mandatory, otherwise the server refuses to start.
- Full variable list: section 1 of the [README](README.md).

## 6. Verify — mandatory before concluding

1. The project compiles (`tsc`, app build) without new errors.
2. `GET <serverUrl>/health` answers `{ "ok": true }`.
3. The app shows « Se connecter pour commenter » (sign in to comment) at the bottom right.
4. Sign in with an admin address: the code arrives by e-mail, or in the server log without Resend.
5. A click (web) or a touch (mobile) on an element opens the draft; sending creates a pin and the thread shows « Écran au moment du commentaire » (screen at comment time).
6. The inbox button opens "All threads", which lists the thread.

Report to the user what was verified and what was not.

## Common errors

| Symptom | Cause | Fix |
| --- | --- | --- |
| « Impossible de joindre … (Failed to fetch) » | Origin missing from `ALLOWED_ORIGINS`, wrong `serverUrl`, or HTTPS page calling an HTTP server | Fix `ALLOWED_ORIGINS` (no trailing slash) and `serverUrl` |
| Mobile: "Unable to resolve react-native-svg" | Peer dependency not installed | `npx expo install react-native-svg` |
| Mobile: comments without a screenshot | `captureRef` / `captureScreen` not passed | Pass those of react-native-view-shot |
| iOS: the widget disappears under a modal | Native `fullScreenModal` screen | `overlayContainer={ReviewOverlay}` (section 3b) and `captureScreen` |
| Mobile: signed out on every launch | `storage` missing | `storage={AsyncStorage}` |
| Website and app feedback are not on the same page | Different `project` values | Same `project` everywhere |
| « Réservé aux admins » on "All threads" | Address outside the admin domain | Sign in with an `ADMIN_EMAIL_DOMAIN` address |

## Do not

- Mount several `NononoJose` in the same app, or one per page.
- Add the widget or its classes to the host Tailwind configuration.
- Put `AI_WEBHOOK_URL` or keys on the client: they stay on the server.
- Modify the nonono-jose packages to adapt the integration: report the need to the user.
