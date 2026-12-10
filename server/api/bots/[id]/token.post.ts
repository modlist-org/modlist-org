import { and, eq } from 'drizzle-orm'
import { users } from '../../../db/schema'
import { useDb } from '../../../utils/db'
import { requireAdmin, rethrowOr500 } from '../../../utils/admin'
import { hashBotToken, newBotToken } from '../../../utils/bot'

export default defineEventHandler(async (event) => {
  const currentUser = requireAdmin(event)
  const id = getRouterParam(event, 'id')
  const body = await readBody(event).catch(() => null)
  const action = body?.action

  if (!id || (action !== 'rotate' && action !== 'revoke')) {
    throw createError({ statusCode: 400, statusMessage: 'Action must be "rotate" or "revoke".' })
  }

  try {
    const db = useDb(event)
    const bot = await db.query.users.findFirst({ where: and(eq(users.id, id), eq(users.isBot, true)) })
    if (!bot) {
      throw createError({ statusCode: 404, statusMessage: 'Bot account not found.' })
    }
    if (bot.botOwnerId !== currentUser.id) {
      throw createError({ statusCode: 403, statusMessage: 'Only the bot owner can manage its token.' })
    }

    if (action === 'revoke') {
      await db.update(users).set({ botTokenHash: null }).where(eq(users.id, bot.id))
      return { token: null, hasToken: false }
    }

    const token = newBotToken()
    const tokenHash = await hashBotToken(token)
    await db.update(users).set({ botTokenHash: tokenHash }).where(eq(users.id, bot.id))
    return { token, hasToken: true }
  } catch (error) {
    rethrowOr500(error, 'Bot token action error', 'Failed to update bot token.')
  }
})
