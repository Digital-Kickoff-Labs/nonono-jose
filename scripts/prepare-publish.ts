#!/usr/bin/env bun
/**
 * Run in CI just before `changeset publish`, never committed. In the repo, packages point at their TypeScript
 * sources so the demo, Metro and tests run without a build. Published packages point at `dist/` instead, and
 * their `workspace:*` dependencies become a caret range on the version released with them.
 */
import { copyFileSync, readdirSync } from 'node:fs'

type Manifest = {
  name: string
  version: string
  private?: boolean
  exports?: unknown
  bin?: Record<string, string>
  dependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
}

const license = new URL('../LICENSE', import.meta.url)
const root = new URL('../packages/', import.meta.url)
const paths = readdirSync(root).map((dir) => new URL(`${dir}/package.json`, root))
const manifests = await Promise.all(paths.map(async (path) => ({ path, manifest: (await Bun.file(path).json()) as Manifest })))
const versions = new Map(manifests.map(({ manifest }) => [manifest.name, manifest.version]))

/** `./src/foo.ts` → `./dist/foo.js`, and its declaration `./dist/foo.d.ts`. */
const compiled = (source: string) => source.replace(/^\.\/src\//, './dist/').replace(/\.tsx?$/, '.js')
const declaration = (source: string) => compiled(source).replace(/\.js$/, '.d.ts')

function entry(source: string) {
  return { types: declaration(source), default: compiled(source) }
}

function exportsFor(exports: unknown): unknown {
  if (typeof exports === 'string') return entry(exports)
  if (exports && typeof exports === 'object') {
    // `{ ".": … }`: one entry per subpath. A conditions object collapses to its default.
    const map = exports as Record<string, unknown>
    if (Object.keys(map).every((key) => key.startsWith('.'))) {
      return Object.fromEntries(Object.entries(map).map(([key, value]) => [key, exportsFor(value)]))
    }
    const source = map.default
    if (typeof source === 'string') return entry(source)
  }
  throw new Error(`exports non pris en charge : ${JSON.stringify(exports)}`)
}

function pinned(dependencies: Record<string, string> | undefined) {
  if (!dependencies) return dependencies
  return Object.fromEntries(
    Object.entries(dependencies).map(([name, range]) => {
      if (!range.startsWith('workspace:')) return [name, range]
      const version = versions.get(name)
      if (!version) throw new Error(`${name} : dépendance de workspace inconnue`)
      return [name, `^${version}`]
    })
  )
}

for (const { path, manifest } of manifests) {
  if (manifest.private) continue
  const published: Manifest = {
    ...manifest,
    exports: exportsFor(manifest.exports),
    dependencies: pinned(manifest.dependencies),
    peerDependencies: pinned(manifest.peerDependencies),
  }
  if (manifest.bin) published.bin = Object.fromEntries(Object.entries(manifest.bin).map(([name, source]) => [name, compiled(source)]))
  await Bun.write(path, `${JSON.stringify(published, null, 2)}\n`)
  copyFileSync(license, new URL('LICENSE', path))
  console.log(`${manifest.name}@${manifest.version} → dist/`)
}
