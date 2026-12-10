import { eq } from 'drizzle-orm'
import { users, normalizeBotPermissions } from '../../db/schema'
import { useDb, newId } from '../../utils/db'
import { requireAdmin, rethrowOr500 } from '../../utils/admin'
import { fetchDiscordBotProfile, hashBotToken, newBotToken } from '../../utils/bot'

export default defineEventHandler(async (event) => {
  const currentUser = requireAdmin(event)
  const body = await readBody(event).catch(() => null)

  try {
    const profile = await fetchDiscordBotProfile(body?.discordBotToken)
    const db = useDb(event)

    const existing = await db.query.users.findFirst({ where: eq(users.discordId, profile.discordId) })
    if (existing) {
      throw createError({
        statusCode: 409,
        statusMessage: 'This Discord bot account is already registered.'
      })
    }

    const permissions = normalizeBotPermissions(body?.permissions)
    const isVerified = permissions.includes('mods:auto_approve') && (currentUser.isVerifiedDeveloper || currentUser.isAdmin)
    const token = newBotToken()
    const tokenHash = await hashBotToken(token)
    const now = new Date()

    const [created] = await db.insert(users).values({
      id: newId(),
      discordId: profile.discordId,
      username: profile.username,
      globalName: profile.globalName,
      avatar: profile.avatar,
      isVerifiedDeveloper: isVerified,
      isAdmin: false,
      isBot: true,
      botOwnerId: currentUser.id,
      botPermissions: permissions,
      botTokenHash: tokenHash,
      lastSyncedAt: now,
      createdAt: now
    }).returning()

    if (!created) throw new Error('Bot insert failed')

    setResponseStatus(event, 201)
    return {
      bot: {
        _id: created.id,
        discordId: created.discordId,
        username: created.username,
        globalName: created.globalName ?? created.username,
        avatar: created.avatar ?? undefined,
        isBot: true,
        permissions,
        isVerifiedDeveloper: isVerified,
        hasToken: true,
        isMine: true,
        ownerActive: true,
        owner: {
          _id: currentUser.id,
          username: currentUser.username,
          globalName: currentUser.globalName ?? currentUser.username,
          avatar: currentUser.avatar ?? undefined,
          isAdmin: true
        },
        lastSyncedAt: now.toISOString(),
        createdAt: now.toISOString()
      },
      token
    }
  } catch (error) {
    rethrowOr500(error, 'Create bot error', 'Failed to register bot account.')
  }
})
