export type SendCode = (to: { email: string; name: string }, code: string) => Promise<void>

export function resendSender(apiKey: string, from: string): SendCode {
  const key = apiKey.replace(/\s+/g, '')
  const sender = from.trim()
  return async (to, code) => {
    let res: Response
    try {
      res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: sender,
          to: to.email,
          subject: `Votre code de connexion : ${code}`,
          text: `Bonjour ${to.name},\n\nVotre code de connexion est ${code}. Il expire dans 10 minutes.\n\nSi vous n'avez rien demandé, ignorez ce message.`,
        }),
      })
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'réseau'
      throw new Error(`Le serveur n’a pas pu joindre Resend (${reason}).`)
    }
    if (!res.ok) {
      const detail = await res.text()
      let message = `Resend a répondu ${res.status}.`
      try {
        const parsed = JSON.parse(detail) as { message?: string }
        if (parsed.message) message = `Resend : ${parsed.message}`
      } catch {
        /* le corps n’est pas du JSON : le statut suffit */
      }
      throw new Error(message)
    }
  }
}

/** Resend si les deux variables sont présentes, sinon le code est écrit dans le log. */
export function sendCodeFromEnv(env: NodeJS.ProcessEnv = process.env): SendCode {
  const apiKey = env.RESEND_API_KEY?.replace(/\s+/g, '')
  const from = env.MAIL_FROM?.trim()
  return apiKey && from ? resendSender(apiKey, from) : consoleSender
}

export const consoleSender: SendCode = async (to, code) => {
  console.log(`[nonono-jose] code for ${to.email}: ${code}`)
}
