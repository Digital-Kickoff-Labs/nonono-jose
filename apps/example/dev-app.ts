import { spawn, type ChildProcess } from 'node:child_process'

const cwd = import.meta.dir

function run(command: string, args: string[]) {
  return spawn(command, args, { cwd, stdio: 'inherit' })
}

console.log('Démo iOS / Android. API : http://localhost:4000')
console.log('Dans Metro : i ouvre le simulateur iOS, a ouvre Android, le QR code ouvre l’Expo Go de l’App Store (SDK 54).')

const api = run('bun', ['serve.ts', 'api'])
const metro = run('bun', ['expo', 'start'])

let stopping = false

function stop(signal: NodeJS.Signals = 'SIGTERM') {
  if (stopping) return
  stopping = true
  for (const child of [api, metro]) {
    if (child.exitCode === null) child.kill(signal)
  }
}

function exitFrom(child: ChildProcess, code: number | null) {
  stop()
  process.exit(code ?? (child === api ? 1 : 0))
}

process.on('SIGINT', () => stop('SIGINT'))
process.on('SIGTERM', () => stop('SIGTERM'))
api.on('exit', (code) => {
  if (!stopping) {
    console.error(`[nonono-jose] API arrêtée (${code ?? 0})`)
    exitFrom(api, code)
  }
})
metro.on('exit', (code) => exitFrom(metro, code))
