import type { AiNote } from './types'

const TEXT_LIMIT = 40

/** One line per note, grouped by page in the order pages were first annotated: what an AI needs, nothing more. */
export function aiNotesToMarkdown(project: string, notes: AiNote[]) {
  const lines = [`# ${project} · ${notes.length} annotation${notes.length > 1 ? 's' : ''} IA`]
  let index = 0
  for (const path of new Set(notes.map((note) => note.path))) {
    lines.push('', `## ${path}`)
    for (const note of notes.filter((item) => item.path === path)) lines.push(`${++index}. ${locate(note)} — ${oneLine(note.comment)}`)
  }
  return lines.join('\n') + '\n'
}

const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim()

function locate(note: AiNote) {
  if (note.target) {
    const text = oneLine(note.target.text)
    const chars = Array.from(text)
    const quote = text ? ` « ${chars.length > TEXT_LIMIT ? `${chars.slice(0, TEXT_LIMIT).join('')}…` : text} »` : ''
    return `\`${note.target.selector}\`${quote}`
  }
  return note.anchor ? `@${Math.round(note.anchor.x * 100)}%,${Math.round(note.anchor.y * 100)}%` : 'page'
}
