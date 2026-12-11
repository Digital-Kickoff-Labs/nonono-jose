/** Enforced by the server, respected by the SDKs so a comment is never refused for its size. */
export const MAX_MESSAGE_LENGTH = 5000
export const MAX_ATTACHMENTS = 5
export const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024
export const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024

/** WebSocket close codes. A client must not reconnect after `unauthorized`. */
export const CLOSE_CODES = { badMessage: 4400, unauthorized: 4401 } as const
