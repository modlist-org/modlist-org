import { getCookie, getHeader } from 'h3'
import { and, eq } from 'drizzle-orm'
import { verifyJwt } from '../utils/jwt'
import { useDb } from '../utils/db'
import { users, normalizeBotPermissions } from '../db/schema'
import type { BotPermission } from '../db/schema'
import { discordAvatarUrl } from '../utils/discord'
import type { DiscordUserResponse } from '../utils/discord'
import { hashBotToken, isBotToken } from '../utils/bot'

export interface AuthBotOwner {
  id: string
  username: string
  globalName?: string
  avatar?: string
}

declare module 'h3' {
  interface H3EventContext {
    user: {
      id: string
      discordId: string
      username: string
      globalName?: string
      avatar?: string
      isVerifiedDeveloper: boolean
      isAdmin: boolean
      isBot: boolean
      botOwnerId?: string | null
      botPermissions: BotPermission[]
      botOwner?: AuthBotOwner | null
      accessToken?: string
    } | null
  }
}

export default defineEventHandler(async (event) => {
  event.context.user = null

  const pathname = event.path.split('?')[0] ?? ''
  if (!pathname.startsWith('/api/')) return
  // Public organization directory never reads event.context.user; skip D1 user lookup
  if (event.method === 'GET' && pathname === '/api/orgs') return

  let token = getCookie(event, 'token')
  let fromBearer = false
  if (!token) {
    const authHeader = getHeader(event, 'authorization')
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7)
      fromBearer = true
    }
  }

  if (!token) {
    return
  }

  // Bot API tokens (`mlbot_*`): revocable, hashed in DB, active only while the parent owner is an admin
  if (fromBearer && isBotToken(token)) {
    try {
      const db = useDb(event)
      const tokenHash = await hashBotToken(token)
      const botObj = await db.query.users.findFirst({
        where: and(eq(users.botTokenHash, tokenHash), eq(users.isBot, true))
      })
      if (!botObj || !botObj.botOwnerId) return

      const ownerObj = await db.query.users.findFirst({ where: eq(users.id, botObj.botOwnerId) })
      // Owner -> bot inheritance gate: if the parent loses admin status, the child bot stops authenticating
      if (!ownerObj || !ownerObj.isAdmin || ownerObj.isBot) return

      const botPermissions = normalizeBotPermissions(botObj.botPermissions)
      event.context.user = {
        id: botObj.id,
        discordId: botObj.discordId,
        username: botObj.username,
        globalName: botObj.globalName ?? undefined,
        avatar: botObj.avatar ?? undefined,
        isVerifiedDeveloper: botPermissions.includes('mods:auto_approve') && (ownerObj.isVerifiedDeveloper || ownerObj.isAdmin),
        isAdmin: false,
        isBot: true,
        botOwnerId: ownerObj.id,
        botPermissions,
        botOwner: {
          id: ownerObj.id,
          username: ownerObj.username,
          globalName: ownerObj.globalName ?? undefined,
          avatar: ownerObj.avatar ?? undefined
        }
      }
    } catch (e) {
      console.error('Bot auth middleware error:', e)
    }
    return
  }

  const config = useRuntimeConfig(event)
  const decoded = await verifyJwt(token, config.jwtSecret)
  if (!decoded || !decoded.id) {
    return
  }

  try {
    const db = useDb(event)
    const userObj = await db.query.users.findFirst({ where: eq(users.id, decoded.id) })
    if (!userObj || userObj.isBot) return

    // Legacy sessions carried the Discord token inside the JWT
    const accessToken = userObj.discordAccessToken || decoded.accessToken
    event.context.user = {
      id: userObj.id,
      discordId: userObj.discordId,
      username: userObj.username,
      globalName: userObj.globalName ?? undefined,
      avatar: userObj.avatar ?? undefined,
      isVerifiedDeveloper: userObj.isVerifiedDeveloper,
      isAdmin: userObj.isAdmin,
      isBot: false,
      botOwnerId: null,
      botPermissions: [],
      botOwner: null,
      accessToken
    }

    // Sync avatar/username from Discord in the background, at most once a day per user
    const oneDayAgo = Date.now() - 24 * 3600 * 1000
    if (accessToken && (!userObj.lastSyncedAt || userObj.lastSyncedAt.getTime() < oneDayAgo)) {
      event.waitUntil((async () => {
        try {
          const discordUser = await $fetch<DiscordUserResponse>('https://discord.com/api/users/@me', {
            headers: { Authorization: `Bearer ${accessToken}` }
          })
          await db.update(users).set({
            username: discordUser.username,
            globalName: discordUser.global_name || discordUser.username,
            avatar: discordAvatarUrl(discordUser),
            lastSyncedAt: new Date()
          }).where(eq(users.id, userObj.id))
        } catch (e) {
          console.error('Background Discord profile sync failed:', e)
          // Record the attempt even on failure (expired/revoked token) to avoid retrying every request
          await db.update(users).set({ lastSyncedAt: new Date() }).where(eq(users.id, userObj.id)).catch(() => {})
        }
      })())
    }
  } catch (e) {
    console.error('Auth middleware error:', e)
  }
})
