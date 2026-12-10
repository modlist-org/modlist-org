import { asc, count, inArray, or, sql } from 'drizzle-orm'
import { users, normalizeBotPermissions } from '../../db/schema'
import { useDb, likePattern } from '../../utils/db'
import { requireAdmin, rethrowOr500 } from '../../utils/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const query = getQuery(event)
  const search = query.search as string

  const where = typeof search === 'string' && search.trim().length > 0
    ? (() => {
        const pattern = likePattern(search.trim())
        return or(
          sql`${users.username} like ${pattern} escape '\\'`,
          sql`${users.globalName} like ${pattern} escape '\\'`,
          sql`${users.discordId} like ${pattern} escape '\\'`
        )
      })()
    : undefined

  const page = Math.max(1, parseInt(query.page as string) || 1)
  const limit = Math.max(1, Math.min(100, parseInt(query.limit as string) || 20))

  try {
    const db = useDb(event)
    const [totalRow] = await db.select({ total: count() }).from(users).where(where)
    const total = totalRow?.total ?? 0

    const rows = await db.select().from(users).where(where)
      .orderBy(asc(users.username))
      .limit(limit)
      .offset((page - 1) * limit)

    const ownerIds = [...new Set(rows.filter((u) => u.isBot && u.botOwnerId).map((u) => u.botOwnerId!))]
    const ownerRows = ownerIds.length > 0
      ? await db.select().from(users).where(inArray(users.id, ownerIds))
      : []
    const ownerMap = new Map(ownerRows.map((o) => [o.id, o]))

    return {
      users: rows.map(({ discordAccessToken: _, botTokenHash: __, id, ...user }) => {
        const owner = user.isBot && user.botOwnerId ? ownerMap.get(user.botOwnerId) : undefined
        const perms = user.isBot ? normalizeBotPermissions(user.botPermissions) : []
        return {
          _id: id,
          ...user,
          botPermissions: perms,
          isVerifiedDeveloper: user.isBot
            ? (perms.includes('mods:auto_approve') && Boolean(owner ? (owner.isVerifiedDeveloper || owner.isAdmin) : user.isVerifiedDeveloper))
            : user.isVerifiedDeveloper,
          botOwner: owner
            ? { _id: owner.id, username: owner.username, globalName: owner.globalName ?? undefined, avatar: owner.avatar ?? undefined }
            : null
        }
      }),
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    }
  } catch (error) {
    rethrowOr500(error, 'Fetch users error', 'Failed to retrieve users list.')
  }
})
