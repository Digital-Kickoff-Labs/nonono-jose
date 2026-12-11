import { allowedOriginsFromEnv } from './http'

export type ConfigIssues = { errors: string[]; warnings: string[] }

export function productionConfigIssues(env: NodeJS.ProcessEnv): ConfigIssues {
  const issues: ConfigIssues = { errors: [], warnings: [] }
  if (env.NODE_ENV !== 'production') return issues
  if (!(env.RESEND_API_KEY?.replace(/\s+/g, '') && env.MAIL_FROM?.trim())) {
    issues.errors.push('RESEND_API_KEY and MAIL_FROM are required in production: without them, sign-in codes would never be sent.')
  }
  if (!env.ADMIN_EMAIL_DOMAIN?.trim()) {
    issues.errors.push('ADMIN_EMAIL_DOMAIN is required in production: it defines which addresses are admins.')
  }
  const origins = allowedOriginsFromEnv(env)
  if (!origins || origins.includes('*')) {
    issues.warnings.push('ALLOWED_ORIGINS accepts every origin: in production, list the sites that embed the widget.')
  }
  return issues
}
