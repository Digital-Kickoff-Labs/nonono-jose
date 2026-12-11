# Contributing

Thanks for your interest in nonono-jose. Bug reports, fixes and new SDKs are welcome.

## Setup

You need [Bun](https://bun.sh) (the version is pinned in `package.json` under `packageManager`).

```sh
bun install
bun run example     # local demo: web on http://localhost:3000, native rendered by react-native-web on /native
bun run dev:app     # iOS and Android, in Expo Go
```

Sign-in codes are printed in the terminal. Any `@example.com` address is an admin in the demo.

## Repository layout

A [Turborepo](https://turbo.build) monorepo:

- `packages/js`: JavaScript SDK (types, HTTP client, shared limits, markdown).
- `packages/client`: headless React client shared by the UI SDKs.
- `packages/react`, `packages/react-native`: the widgets.
- `packages/server`: Bun, SQLite and WebSocket server.
- `apps/example`: the local demo.

In the repository, packages point at their TypeScript sources, so the demo, Metro and tests run without a build. `scripts/prepare-publish.ts` rewrites them to `dist/` in CI, right before publishing.

## Before opening a pull request

```sh
bun run typecheck
bun run test
bun run build
```

- Keep pull requests focused on one change, and describe what you verified.
- Add a changeset when you change a published package: `bunx changeset`, pick the packages and the bump (`patch`, `minor`, `major`), describe the change in one sentence.
- UI changes: attach a screenshot (web and, when relevant, mobile).

## Releases

Maintainers release from `main`. The `Release` workflow opens or updates the "Version Packages" PR from pending changesets; merging it publishes the new versions to npm with provenance. Third-party actions are pinned by commit SHA and kept up to date by Dependabot; once each package exists on npm, configure npm trusted publishing for `release.yml` and drop the `NPM_TOKEN` secret.

## Security

Do not report vulnerabilities in public issues: see [`SECURITY.md`](SECURITY.md).
