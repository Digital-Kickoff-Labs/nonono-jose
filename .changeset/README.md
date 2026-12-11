# Changesets

Every PR that changes a published package adds a changeset:

```sh
bunx changeset
```

Pick the packages you touched and the bump (`patch` fix, `minor` feature, `major` breaking change), then describe the change in one sentence. The file created here ships with the PR.

On `main`, the "Version Packages" PR gathers pending changesets: versions and changelogs. Merging it publishes the packages to npm.
