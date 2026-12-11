export function trimTrailingSlash(url: string) {
  return url.replace(/\/$/, '')
}

export function websocketUrl(serverUrl: string) {
  return `${trimTrailingSlash(serverUrl).replace(/^http/, 'ws')}/ws`
}

/** Absolute URL of a file path returned by the review server. */
export function assetUrl(serverUrl: string, path: string) {
  return new URL(path, `${trimTrailingSlash(serverUrl)}/`).href
}
