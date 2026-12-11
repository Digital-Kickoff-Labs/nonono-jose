import type { User } from '@digital-kickoff-labs/nonono-jose-js'
import { HttpError, type JsonBody } from './http'
import { text } from './validate'

const PROJECT_ENTRY = /^([\w.-]+)\s*=\s*(\S+)$/

export type WebhookFor = (project: string) => string | undefined

/** `AI_WEBHOOK_URL` is one URL for every project, or `project=url` pairs separated by commas, a bare URL serving the rest. Throws on anything else. */
export function parseWebhooks(config: string | undefined): WebhookFor {
  const scoped = new Map<string, string>()
  let fallback: string | undefined
  for (const entry of (config ?? '').split(',').map((item) => item.trim()).filter(Boolean)) {
    const match = entry.match(PROJECT_ENTRY)
    const url = match ? match[2]! : entry
    if (!isHttpUrl(url)) throw new Error(`AI_WEBHOOK_URL : « ${entry} » n’est ni une URL http(s), ni projet=url.`)
    if (match ? scoped.has(match[1]!) : fallback) throw new Error(`AI_WEBHOOK_URL : « ${entry} » est déclaré deux fois.`)
    if (match) scoped.set(match[1]!, url)
    else fallback = url
  }
  return (project) => scoped.get(project) ?? fallback
}

const isHttpUrl = (value: string) => URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol)

/** Forwards an admin's AI notes to the project's webhook: the markdown, and who sent it. */
export async function relayAiNotes(webhookFor: WebhookFor, user: User, body: JsonBody) {
  if (user.role !== 'admin') throw new HttpError(403, 'Réservé aux admins.')
  const project = text(body.project, 'project', 200)
  const webhookUrl = webhookFor(project)
  if (!webhookUrl) throw new HttpError(503, `Aucun webhook configuré pour « ${project} » (AI_WEBHOOK_URL).`)
  const markdown = text(body.markdown, 'markdown', 200_000)
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ project, markdown, sentBy: `${user.name} <${user.email}>` }),
  })
  if (!res.ok) throw new HttpError(502, `Le webhook a répondu ${res.status}.`)
  return null
}
