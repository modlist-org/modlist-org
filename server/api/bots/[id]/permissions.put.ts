import { and, eq } from 'drizzle-orm'
import { users, normalizeBotPermissions } from '../../../db/schema'
import { useDb } from '../../../utils/db'
import { requireAdmin, rethrowOr500 } from '../../../utils/admin'

export default defineEventHandler(async (event) => {
  const currentUser = requireAdmin(event)
  const id = getRouterParam(event, 'id')
  const body = await readBody(event).catch(() => null)

  if (!id || !Array.isArray(body?.permissions)) {
    throw createError({ statusCode: 400, statusMessage: 'permissions must be an array.' })
  }

  try {
    const db = useDb(event)
    const bot = await db.query.users.findFirst({ where: and(eq(users.id, id), eq(users.isBot, true)) })
    if (!bot) {
      throw createError({ statusCode: 404, statusMessage: 'Bot account not found.' })
    }
    if (bot.botOwnerId !== currentUser.id) {
      throw createError({ statusCode: 403, statusMessage: 'Only the bot owner can change its permissions.' })
    }

    const permissions = normalizeBotPermissions(body.permissions)
    const isVerifiedDeveloper = permissions.includes('mods:auto_approve') && (currentUser.isVerifiedDeveloper || currentUser.isAdmin)
    await db.update(users).set({ botPermissions: permissions, isVerifiedDeveloper }).where(eq(users.id, bot.id))

    return { permissions, isVerifiedDeveloper }
  } catch (error) {
    rethrowOr500(error, 'Update bot permissions error', 'Failed to update bot permissions.')
  }
})
