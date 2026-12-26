// How a release is announced on Discord (keep in sync with NOTIFY_MODES in server/utils/webhook.ts)
export const NOTIFY_MODES = ['ping', 'silent', 'none'] as const
export type NotifyMode = typeof NOTIFY_MODES[number]
