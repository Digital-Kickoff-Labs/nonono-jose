/** npm only accepts a trusted publisher on an existing package: each missing one gets a 0.0.0 placeholder,
 * then `release.yml` becomes its publisher. Run once by a maintainer logged in to npm with 2FA; safe to re-run. */
import { $ } from 'bun'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const REPO = 'Digital-Kickoff-Labs/nonono-jose'
const WORKFLOW = 'release.yml'
// A scope registry in ~/.npmrc (e.g. GitHub Packages) would override a plain --registry, and `npm trust`
// rejects a scoped registry flag, so it goes through npm's environment config instead.
const NPMJS_ENV = { ...process.env, 'npm_config_@digital-kickoff-labs:registry': 'https://registry.npmjs.org' }

type Manifest = { name: string; private?: boolean; license?: string; repository?: unknown }

// npm only opens its 2FA prompt (OTP or browser) on a TTY; Bun's `$` pipes stdio, so npm fails with EOTP.
async function npmWithTerminal(args: string[], cwd?: string) {
  const exitCode = await Bun.spawn(['npm', ...args], { cwd, env: NPMJS_ENV, stdio: ['inherit', 'inherit', 'inherit'] }).exited
  if (exitCode !== 0) throw new Error(`npm ${args.join(' ')} exited with code ${exitCode}`)
}

const npmVersion = (await $`npm --version`.text()).trim()
if (!Bun.semver.satisfies(npmVersion, '>=11.15.0')) throw new Error(`npm 11.15+ is required for \`npm trust\` (found ${npmVersion}): npm install -g npm@11`)

const manifests: Manifest[] = []
for await (const path of new Bun.Glob('packages/*/package.json').scan()) {
  const manifest: Manifest = await Bun.file(path).json()
  if (!manifest.private) manifests.push(manifest)
}

async function publishPlaceholder({ name, license, repository }: Manifest) {
  const dir = await mkdtemp(join(tmpdir(), 'nonono-jose-bootstrap-'))
  try {
    const placeholder = { name, version: '0.0.0', description: `Placeholder: real releases are published from https://github.com/${REPO}.`, license, repository }
    await Bun.write(join(dir, 'package.json'), `${JSON.stringify(placeholder, null, 2)}\n`)
    await Bun.write(join(dir, 'README.md'), `# ${name}\n\nPlaceholder. See https://github.com/${REPO}.\n`)
    await npmWithTerminal(['publish', '--access', 'public'], dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

for (const manifest of manifests) {
  const { name } = manifest
  const published = await $`npm view ${name} version`.env(NPMJS_ENV).quiet().nothrow()
  if (published.exitCode === 0) {
    console.log(`${name}: already on npm (${published.stdout.toString().trim()})`)
  } else if (published.stderr.toString().includes('E404')) {
    await publishPlaceholder(manifest)
    console.log(`${name}: placeholder 0.0.0 published`)
  } else {
    throw new Error(`npm view ${name} failed:\n${published.stderr.toString()}`)
  }

  const trusted = await $`npm trust list ${name} --json`.env(NPMJS_ENV).quiet().nothrow()
  if (trusted.exitCode === 0 && trusted.stdout.toString().includes(WORKFLOW)) {
    console.log(`${name}: trusted publisher already set`)
    continue
  }
  await npmWithTerminal(['trust', 'github', name, '--file', WORKFLOW, '--repo', REPO, '--allow-publish', '--yes'])
  console.log(`${name}: trusted publisher set to ${REPO} / ${WORKFLOW}`)
}
