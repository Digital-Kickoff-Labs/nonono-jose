/** npm only accepts a trusted publisher on an existing package: each missing one gets a 0.0.0 placeholder,
 * then `release.yml` becomes its publisher. Run once by a maintainer logged in to npm with 2FA; safe to re-run. */
import { $ } from 'bun'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const REPO = 'Digital-Kickoff-Labs/nonono-jose'
const WORKFLOW = 'release.yml'
const MIN_NPM = [11, 15, 0]

type Manifest = { name: string; private?: boolean; license?: string; repository?: unknown }

const npmVersion = (await $`npm --version`.text()).trim().split('.').map(Number)
const firstDifference = MIN_NPM.findIndex((part, index) => npmVersion[index] !== part)
if (firstDifference !== -1 && npmVersion[firstDifference]! < MIN_NPM[firstDifference]!) throw new Error(`npm ${MIN_NPM.join('.')}+ is required for \`npm trust\` (found ${npmVersion.join('.')}): npm install -g npm@11`)

const manifests: Manifest[] = []
for await (const path of new Bun.Glob('packages/*/package.json').scan()) {
  const manifest: Manifest = await Bun.file(path).json()
  if (!manifest.private) manifests.push(manifest)
}

for (const { name, license, repository } of manifests) {
  const published = await $`npm view ${name} version`.quiet().nothrow()
  if (published.exitCode === 0) {
    console.log(`${name}: already on npm (${published.stdout.toString().trim()})`)
  } else {
    const dir = await mkdtemp(join(tmpdir(), 'nonono-jose-bootstrap-'))
    const placeholder = { name, version: '0.0.0', description: `Placeholder: real releases are published from https://github.com/${REPO}.`, license, repository }
    await Bun.write(join(dir, 'package.json'), `${JSON.stringify(placeholder, null, 2)}\n`)
    await Bun.write(join(dir, 'README.md'), `# ${name}\n\nPlaceholder. See https://github.com/${REPO}.\n`)
    await $`npm publish --access public`.cwd(dir)
    await rm(dir, { recursive: true })
    console.log(`${name}: placeholder 0.0.0 published`)
  }
  await $`npm trust github ${name} --file ${WORKFLOW} --repo ${REPO} --allow-publish --yes`
  console.log(`${name}: trusted publisher set to ${REPO} / ${WORKFLOW}`)
}
