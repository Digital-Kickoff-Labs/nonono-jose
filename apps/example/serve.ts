import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { allowedOriginsFromEnv, createServer, sendCodeFromEnv } from '@digital-kickoff-labs/nonono-jose-server'
import webDemo from './web/index.html'

const root = import.meta.dir
const target = Bun.argv[2]
if (target && target !== 'web' && target !== 'app' && target !== 'api') {
  console.error(`Cible inconnue « ${target} ». Attendu : web, app, api, ou aucune.`)
  process.exit(1)
}
const serveWeb = target === undefined || target === 'web'
const serveApp = target === undefined || target === 'app'

const webhook = Bun.serve({
  port: 4001,
  async fetch(request) {
    const payload = (await request.json()) as { markdown: string; sentBy: string }
    console.log(`[webhook] reçu de ${payload.sentBy}\n${payload.markdown}`)
    return new Response(null, { status: 204 })
  },
})

const allowedOrigins = allowedOriginsFromEnv()

createServer({
  port: 4000,
  dbPath: `${root}/demo.sqlite`,
  sendCode: sendCodeFromEnv(),
  aiWebhookUrl: webhook.url.href,
  allowedOrigins,
})
console.log(`[nonono-jose] ALLOWED_ORIGINS=${allowedOrigins?.join(',') ?? '*'}`)

const fromNative = createRequire(new URL('../../packages/react-native/package.json', import.meta.url))
const svgWeb = fromNative.resolve('react-native-svg/lib/module/ReactNativeSVG.web.js')

const fontRoot = (name: string) => `${root}/../../packages/react/node_modules/@fontsource-variable/${name}`

async function fontStylesheet(name: string) {
  const file = Bun.file(`${fontRoot(name)}/index.css`)
  if (!(await file.exists())) return new Response(null, { status: 404 })
  const css = (await file.text()).replaceAll('url(./files/', `url(/fonts/${name}/`)
  return new Response(css, { headers: { 'Content-Type': 'text/css; charset=utf-8' } })
}

function fontFile(name: string, request: Request) {
  const file = decodeURIComponent(new URL(request.url).pathname.split('/').pop() ?? '')
  if (!/^[\w.-]+$/.test(file)) return new Response(null, { status: 404 })
  const path = `${fontRoot(name)}/files/${file}`
  if (!existsSync(path)) return new Response(null, { status: 404 })
  return new Response(Bun.file(path))
}

const fonts = {
  '/fonts/outfit.css': () => fontStylesheet('outfit'),
  '/fonts/fraunces.css': () => fontStylesheet('fraunces'),
  '/fonts/outfit/:file': (request: Request) => fontFile('outfit', request),
  '/fonts/fraunces/:file': (request: Request) => fontFile('fraunces', request),
}

let nativeScript = ''
if (serveApp) {
  const nativeBundle = await Bun.build({
    entrypoints: [`${root}/native/main.tsx`],
    target: 'browser',
    define: { 'process.env.NODE_ENV': '"development"', __DEV__: 'true' },
    plugins: [
      {
        name: 'react-native-web',
        setup(build) {
          build.onResolve({ filter: /^react-native$/ }, () => ({ path: require.resolve('react-native-web') }))
          build.onResolve({ filter: /^react-native-svg$/ }, () => ({ path: svgWeb }))
          build.onResolve({ filter: /^\.\// }, (args) => {
            if (!args.importer.includes(`${sep}react-native-svg${sep}`)) return
            const web = join(dirname(args.importer), `${args.path}.web.js`)
            if (existsSync(web)) return { path: web }
          })
        },
      },
    ],
  })
  if (!nativeBundle.success) throw new AggregateError(nativeBundle.logs, 'native demo build failed')
  nativeScript = await nativeBundle.outputs[0]!.text()
}

const nativeHtml = serveApp
  ? new Response(await Bun.file(`${root}/native/index.html`).text(), { headers: { 'Content-Type': 'text/html' } })
  : null

const nativeScriptResponse = () => new Response(nativeScript, { headers: { 'Content-Type': 'text/javascript' } })
if (serveWeb && nativeHtml) {
  Bun.serve({
    port: 3000,
    development: true,
    routes: {
      '/native.js': nativeScriptResponse,
      '/native': nativeHtml,
      ...fonts,
      '/*': webDemo,
    },
  })
} else if (nativeHtml) {
  Bun.serve({
    port: 3000,
    development: true,
    routes: {
      '/native.js': nativeScriptResponse,
      ...fonts,
      '/*': nativeHtml,
    },
  })
} else if (serveWeb) {
  Bun.serve({ port: 3000, development: true, routes: { '/*': webDemo } })
}

const pages = [
  serveWeb ? 'Démo web : http://localhost:3000' : null,
  serveApp ? `Démo app : http://localhost:3000${serveWeb ? '/native' : ''}` : null,
  'API : http://localhost:4000',
].filter(Boolean)
console.log(pages.join(' · '))
