import { discordAvatarUrl } from './discord'
import type { DiscordUserResponse } from './discord'
import type { BotPermission } from '../db/schema'

export const BOT_TOKEN_PREFIX = 'mlbot_'

export function isBotToken(token: string): boolean {
  return token.startsWith(BOT_TOKEN_PREFIX) && token.length > BOT_TOKEN_PREFIX.length
}

export function newBotToken(): string {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('')
  return `${BOT_TOKEN_PREFIX}${hex}`
}

export async function hashBotToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

// IDs whose mod/organization permissions apply to this user (owner -> bot only when `owner:access` is granted)
export function actingUserIds(user: { id: string; isBot?: boolean; botOwnerId?: string | null; botPermissions?: BotPermission[] }): string[] {
  if (user.isBot && user.botOwnerId && user.botPermissions?.includes('owner:access')) {
    return [user.id, user.botOwnerId]
  }
  return [user.id]
}

// Enforce a bot scope; human users pass through unchanged
export function requireBotPermission(
  user: { isBot?: boolean; botPermissions?: BotPermission[] } | null | undefined,
  permission: BotPermission
) {
  if (!user?.isBot) return
  if (!user.botPermissions?.includes(permission)) {
    throw createError({
      statusCode: 403,
      statusMessage: `This bot does not have the "${permission}" permission.`
    })
  }
}

export interface DiscordBotProfile {
  discordId: string
  username: string
  globalName: string
  avatar: string
}

// Verifies ownership of a Discord bot via its token (one-shot, never stored) and fetches its live name & avatar
export async function fetchDiscordBotProfile(rawToken: unknown): Promise<DiscordBotProfile> {
  const token = typeof rawToken === 'string' ? rawToken.trim().replace(/^Bot\s+/i, '') : ''
  if (!token || token.length < 20 || token.length > 200) {
    throw createError({ statusCode: 400, statusMessage: 'Enter a valid Discord bot token.' })
  }

  let discordUser: DiscordUserResponse
  try {
    discordUser = await $fetch<DiscordUserResponse>('https://discord.com/api/v10/users/@me', {
      headers: { Authorization: `Bot ${token}` }
    })
  } catch (err) {
    const status = (err as { statusCode?: number; response?: { status?: number } }).statusCode
      ?? (err as { response?: { status?: number } }).response?.status
    if (status === 401 || status === 403) {
      throw createError({ statusCode: 400, statusMessage: 'Invalid Discord bot token.' })
    }
    throw createError({ statusCode: 502, statusMessage: 'Failed to verify bot with Discord.' })
  }

  if (!discordUser?.id || !discordUser.username || !discordUser.bot) {
    throw createError({ statusCode: 400, statusMessage: 'This token does not belong to a Discord bot account.' })
  }

  return {
    discordId: discordUser.id,
    username: discordUser.username,
    globalName: discordUser.global_name || discordUser.username,
    avatar: discordAvatarUrl(discordUser)
  }
}
