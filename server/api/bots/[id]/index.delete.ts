import { and, eq } from 'drizzle-orm'
import { modCollaborators, organizationMembers, users } from '../../../db/schema'
import { useDb } from '../../../utils/db'
import { requireAdmin, rethrowOr500 } from '../../../utils/admin'

export default defineEventHandler(async (event) => {
  const currentUser = requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing bot id.' })
  }

  try {
    const db = useDb(event)
    const bot = await db.query.users.findFirst({ where: and(eq(users.id, id), eq(users.isBot, true)) })
    if (!bot) {
      throw createError({ statusCode: 404, statusMessage: 'Bot account not found.' })
    }

    // Owners can delete their own bots; any admin can clean up a bot whose parent lost admin privileges
    if (bot.botOwnerId !== currentUser.id) {
      const owner = bot.botOwnerId ? await db.query.users.findFirst({ where: eq(users.id, bot.botOwnerId) }) : undefined
      if (owner?.isAdmin && !owner.isBot) {
        throw createError({ statusCode: 403, statusMessage: 'Only the bot owner can delete this bot account.' })
      }
    }

    await db.batch([
      db.delete(modCollaborators).where(eq(modCollaborators.userId, bot.id)),
      db.delete(organizationMembers).where(eq(organizationMembers.userId, bot.id)),
      db.delete(users).where(eq(users.id, bot.id))
    ])

    return { success: true }
  } catch (error) {
    rethrowOr500(error, 'Delete bot error', 'Failed to delete bot account.')
  }
})
