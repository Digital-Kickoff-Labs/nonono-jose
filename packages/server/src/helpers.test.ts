import { describe, expect, test } from 'bun:test'
import { parseWebhooks } from './ai'
import { parseApiKeys } from './auth'
import { allowedOriginsFromEnv, normalizeOrigin, originAllowed } from './http'
import { productionConfigIssues } from './production'
import { attachmentType, imageType, safeName } from './uploads'

const bytes = (...values: (number | string)[]) =>
  new Uint8Array(values.flatMap((value) => (typeof value === 'string' ? [...value].map((char) => char.charCodeAt(0)) : [value])))

describe('origines', () => {
  test('127.0.0.1 vaut localhost, la casse et la barre finale sont ignorées', () => {
    expect(normalizeOrigin('http://127.0.0.1:3000/')).toBe('http://localhost:3000')
    expect(normalizeOrigin('HTTPS://Exemple.FR')).toBe('https://exemple.fr')
    expect(normalizeOrigin('pas une url/')).toBe('pas une url')
  })

  test('* accepte tout, sinon la liste fait foi', () => {
    expect(originAllowed('https://autre.exemple', ['*'])).toBe(true)
    expect(originAllowed('http://127.0.0.1:3000', ['http://localhost:3000'])).toBe(true)
    expect(originAllowed('https://autre.exemple', ['http://localhost:3000'])).toBe(false)
  })

  test('ALLOWED_ORIGINS vide ou absent laisse le serveur accepter tout', () => {
    expect(allowedOriginsFromEnv({})).toBeUndefined()
    expect(allowedOriginsFromEnv({ ALLOWED_ORIGINS: ' , ' })).toBeUndefined()
    expect(allowedOriginsFromEnv({ ALLOWED_ORIGINS: 'https://a.fr, http://localhost:3000,' })).toEqual(['https://a.fr', 'http://localhost:3000'])
  })
})

describe('clés API', () => {
  const key = 'k'.repeat(32)

  test('API_KEYS se lit en paires nom=clé séparées par des virgules, vide sans variable', () => {
    expect(parseApiKeys(undefined).size).toBe(0)
    expect([...parseApiKeys(` marcel=${key} , ,CI=${key}x=,`).values()]).toEqual([
      { name: 'marcel', canReply: false },
      { name: 'ci', canReply: false },
    ])
    expect([...parseApiKeys(`anthony:reply=${key}`).values()]).toEqual([{ name: 'anthony', canReply: true }])
    expect(() => parseApiKeys(`anthony:admin=${key}`)).toThrow('nom:reply=clé')
  })

  test('une entrée sans nom, une clé trop courte ou un nom en double empêchent le démarrage', () => {
    expect(() => parseApiKeys(key)).toThrow('nom=clé')
    expect(() => parseApiKeys('marcel=court')).toThrow('32 caractères')
    expect(() => parseApiKeys(`marcel=${key},Marcel=${key}x`)).toThrow('deux fois')
    expect(() => parseApiKeys(`marcel=${key},marcel:reply=${key}x`)).toThrow('deux fois')
    expect(() => parseApiKeys(`marcel=${key},ci=${key}`)).toThrow('déjà utilisée')
  })
})

describe('détection des fichiers', () => {
  test('les images sont reconnues à leurs octets', () => {
    expect(imageType(bytes(0x89, 'PNG', 0x0d, 0x0a, 0x1a, 0x0a))).toBe('image/png')
    expect(imageType(bytes(0x89, 'PNG'))).toBeNull()
    expect(imageType(bytes(0xff, 0xd8, 0xff))).toBe('image/jpeg')
    expect(imageType(bytes('GIF89a'))).toBe('image/gif')
    expect(imageType(bytes('GIF'))).toBeNull()
    expect(imageType(bytes('RIFF', 0, 0, 0, 0, 'WEBP'))).toBe('image/webp')
    expect(imageType(bytes('RIFF', 0, 0, 0, 0, 'WAVE'))).toBeNull()
  })

  test('PDF, ZIP et texte sont acceptés, le binaire non', () => {
    expect(attachmentType(bytes('%PDF-1.7'))?.mediaType).toBe('application/pdf')
    expect(attachmentType(bytes('PK', 3, 4, 0))?.mediaType).toBe('application/zip')
    expect(attachmentType(bytes('bonjour'))?.mediaType).toBe('text/plain')
    expect(attachmentType(bytes(0, 1, 2, 3))).toBeNull()
  })

  test('le nom de fichier perd son chemin et ses caractères douteux', () => {
    expect(safeName('../../etc/passwd', 'x')).toBe('passwd')
    expect(safeName('C:\\Users\\moi\\maquette été.png', 'x')).toBe('maquette été.png')
    expect(safeName('a<b>.txt', 'x')).toBe('a_b_.txt')
    expect(safeName('..', 'fichier.txt')).toBe('fichier.txt')
    expect(safeName('', 'image')).toBe('image')
  })
})

describe('webhook des annotations IA', () => {
  test('une URL pour tous, ou une par projet avec une URL par défaut', () => {
    expect(parseWebhooks('https://a.test/hook')('acme')).toBe('https://a.test/hook')
    const webhookFor = parseWebhooks('acme=https://l.test/h?t=1, globex = https://d.test/h, https://default.test/h')
    expect(webhookFor('acme')).toBe('https://l.test/h?t=1')
    expect(webhookFor('globex')).toBe('https://d.test/h')
    expect(webhookFor('autre')).toBe('https://default.test/h')
    expect(parseWebhooks('acme=https://l.test/h')('autre')).toBeUndefined()
    expect(parseWebhooks(undefined)('acme')).toBeUndefined()
  })

  test('une entrée mal formée empêche le démarrage', () => {
    expect(() => parseWebhooks('acme:https://l.test/h')).toThrow('acme:https://l.test/h')
    expect(() => parseWebhooks('acme=l.test/h')).toThrow()
    expect(() => parseWebhooks('https://ok.test, pas une url')).toThrow()
    expect(() => parseWebhooks('acme=https://a.test, acme=https://b.test')).toThrow('deux fois')
    expect(() => parseWebhooks('https://a.test, https://b.test')).toThrow('deux fois')
  })
})

describe('productionConfigIssues', () => {
  const production = { NODE_ENV: 'production', RESEND_API_KEY: 're_x', MAIL_FROM: 'review@acme.com', ADMIN_EMAIL_DOMAIN: 'acme.com', ALLOWED_ORIGINS: 'https://app.acme.com' }

  test('a complete production config has no issue', () => {
    expect(productionConfigIssues(production)).toEqual({ errors: [], warnings: [] })
  })

  test('outside production, nothing is required', () => {
    expect(productionConfigIssues({})).toEqual({ errors: [], warnings: [] })
  })

  test('a missing or blank admin domain stops the server', () => {
    expect(productionConfigIssues({ ...production, ADMIN_EMAIL_DOMAIN: undefined }).errors).toEqual([expect.stringContaining('ADMIN_EMAIL_DOMAIN')])
    expect(productionConfigIssues({ ...production, ADMIN_EMAIL_DOMAIN: '   ' }).errors).toEqual([expect.stringContaining('ADMIN_EMAIL_DOMAIN')])
  })

  test('missing Resend settings stop the server', () => {
    expect(productionConfigIssues({ ...production, MAIL_FROM: undefined }).errors).toEqual([expect.stringContaining('RESEND_API_KEY')])
  })

  test('every origin allowed is only a warning', () => {
    for (const ALLOWED_ORIGINS of [undefined, '*', 'https://app.acme.com, *']) {
      const issues = productionConfigIssues({ ...production, ALLOWED_ORIGINS })
      expect(issues.errors).toEqual([])
      expect(issues.warnings).toEqual([expect.stringContaining('ALLOWED_ORIGINS')])
    }
  })
})
