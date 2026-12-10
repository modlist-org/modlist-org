import { and, eq } from 'drizzle-orm'
import { users } from '../../../db/schema'
import { useDb } from '../../../utils/db'
import { requireAdmin, rethrowOr500 } from '../../../utils/admin'
import { fetchDiscordBotProfile } from '../../../utils/bot'

export default defineEventHandler(async (event) => {
  const currentUser = requireAdmin(event)
  const id = getRouterParam(event, 'id')
  const body = await readBody(event).catch(() => null)

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing bot id.' })
  }

  try {
    const db = useDb(event)
    const bot = await db.query.users.findFirst({ where: and(eq(users.id, id), eq(users.isBot, true)) })
    if (!bot) {
      throw createError({ statusCode: 404, statusMessage: 'Bot account not found.' })
    }
    if (bot.botOwnerId !== currentUser.id) {
      throw createError({ statusCode: 403, statusMessage: 'Only the bot owner can sync its Discord profile.' })
    }

    const profile = await fetchDiscordBotProfile(body?.discordBotToken)
    if (profile.discordId !== bot.discordId) {
      throw createError({ statusCode: 400, statusMessage: 'This token belongs to a different Discord bot.' })
    }

    const now = new Date()
    const [updated] = await db.update(users).set({
      username: profile.username,
      globalName: profile.globalName,
      avatar: profile.avatar,
      lastSyncedAt: now
    }).where(eq(users.id, bot.id)).returning()

    return {
      bot: {
        _id: updated!.id,
        discordId: updated!.discordId,
        username: updated!.username,
        globalName: updated!.globalName ?? updated!.username,
        avatar: updated!.avatar ?? undefined,
        lastSyncedAt: now.toISOString()
      }
    }
  } catch (error) {
    rethrowOr500(error, 'Bot sync error', 'Failed to sync Discord bot profile.')
  }
})
