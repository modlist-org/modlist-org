// CLI login by OAuth device authorization grant (RFC 8628)

export const DEVICE_CODE_TTL_SECONDS = 15 * 60
export const DEVICE_POLL_INTERVAL_SECONDS = 5
// CLI tokens are JWTs like the session cookie, so they cannot be revoked before they expire
export const CLI_TOKEN_TTL_SECONDS = 90 * 24 * 3600

// No vowels (no words) and no look-alikes (0/O, 1/I)
const USER_CODE_ALPHABET = 'BCDFGHJKLMNPQRSTVWXZ'

export function newDeviceCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('')
}

// 8 letters shown as XXXX-XXXX; 20^8 codes, each valid for 15 minutes
export function newUserCode(): string {
  // Bytes from 240 up are dropped so every letter is equally likely
  const letters: string[] = []
  while (letters.length < 8) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b < 240 && letters.length < 8) letters.push(USER_CODE_ALPHABET[b % 20]!)
    }
  }
  return `${letters.slice(0, 4).join('')}-${letters.slice(4).join('')}`
}

// What a person typed, in the stored form; undefined when it cannot be a code
export function normalizeUserCode(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const letters = value.toUpperCase().replace(/[^A-Z]/g, '')
  if (letters.length !== 8 || [...letters].some((c) => !USER_CODE_ALPHABET.includes(c))) return undefined
  return `${letters.slice(0, 4)}-${letters.slice(4)}`
}

export async function hashDeviceCode(code: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
