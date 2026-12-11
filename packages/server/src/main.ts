#!/usr/bin/env bun
import { allowedOriginsFromEnv, createServer, parseApiKeys, sendCodeFromEnv } from './index'
import { productionConfigIssues } from './production'
// `../src/` resolves from both `src/main.ts` and the published `dist/main.js`: the console ships as source, Bun bundles it.
import adminConsole from '../src/console/index.html'

const { errors, warnings } = productionConfigIssues(process.env)
if (errors.length) throw new Error(errors.join('\n'))
for (const warning of warnings) console.warn(`[nonono-jose] ${warning}`)

const apiKey = process.env.RESEND_API_KEY?.replace(/\s+/g, '')
const mailFrom = process.env.MAIL_FROM?.trim()
const adminDomain = process.env.ADMIN_EMAIL_DOMAIN?.trim()
const allowedOrigins = allowedOriginsFromEnv()

const server = createServer({
  sendCode: sendCodeFromEnv(),
  port: Number(process.env.PORT ?? 4000),
  dbPath: process.env.DB_PATH,
  adminDomain,
  allowedOrigins,
  aiWebhookUrl: process.env.AI_WEBHOOK_URL,
  apiKeys: process.env.API_KEYS,
  console: adminConsole,
})

console.log(`[nonono-jose] listening on ${server.url} · codes via ${apiKey && mailFrom ? `Resend (${mailFrom})` : 'the console'} · API keys: ${[...parseApiKeys(process.env.API_KEYS).values()].map(({ name, canReply }) => (canReply ? `${name} (replies)` : name)).join(', ') || 'none'}`)
