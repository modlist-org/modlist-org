import { eq } from 'drizzle-orm'
import { users } from '../../db/schema'
import { useDb } from '../../utils/db'
import { requireAdmin, rethrowOr500 } from '../../utils/admin'

// Admins are always verified developers
const ROLES = new Map([
  ['member', { isVerifiedDeveloper: false, isAdmin: false }],
  ['developer', { isVerifiedDeveloper: true, isAdmin: false }],
  ['admin', { isVerifiedDeveloper: true, isAdmin: true }]
])

export default defineEventHandler(async (event) => {
  const currentUser = requireAdmin(event)

  const { targetUserId, role } = await readBody(event) ?? {}
  const flags = ROLES.get(role)
  if (typeof targetUserId !== 'string' || !targetUserId || !flags) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Required parameters: targetUserId and role ("member", "developer" or "admin").'
    })
  }

  // Prevent self lockout
  if (targetUserId === currentUser.id) {
    throw createError({ statusCode: 400, statusMessage: 'You cannot change your own role.' })
  }

  try {
    const db = useDb(event)
    const user = await db.query.users.findFirst({ where: eq(users.id, targetUserId) })
    if (!user) {
      throw createError({ statusCode: 404, statusMessage: 'User not found.' })
    }
    if (user.isBot) {
      throw createError({ statusCode: 400, statusMessage: 'Bot accounts inherit permissions from their owner.' })
    }

    await db.update(users).set(flags).where(eq(users.id, user.id))

    return {
      success: true,
      user: { id: user.id, username: user.username, ...flags }
    }
  } catch (error) {
    rethrowOr500(error, 'Set role error', 'Failed to update user roles.')
  }
})
