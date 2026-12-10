import { desc, eq, inArray } from 'drizzle-orm'
import { users, normalizeBotPermissions } from '../../db/schema'
import { useDb } from '../../utils/db'
import { requireAdmin, rethrowOr500 } from '../../utils/admin'

export default defineEventHandler(async (event) => {
  const currentUser = requireAdmin(event)

  try {
    const db = useDb(event)
    const botRows = await db.select().from(users)
      .where(eq(users.isBot, true))
      .orderBy(desc(users.createdAt))

    const ownerIds = [...new Set(botRows.map((b) => b.botOwnerId).filter((id): id is string => !!id))]
    const ownerRows = ownerIds.length > 0
      ? await db.select().from(users).where(inArray(users.id, ownerIds))
      : []
    const ownerMap = new Map(ownerRows.map((o) => [o.id, o]))

    return {
      bots: botRows.map((b) => {
        const owner = b.botOwnerId ? ownerMap.get(b.botOwnerId) : undefined
        const permissions = normalizeBotPermissions(b.botPermissions)
        return {
          _id: b.id,
          discordId: b.discordId,
          username: b.username,
          globalName: b.globalName ?? b.username,
          avatar: b.avatar ?? undefined,
          isBot: true,
          permissions,
          isVerifiedDeveloper: permissions.includes('mods:auto_approve') && Boolean(owner ? (owner.isVerifiedDeveloper || owner.isAdmin) : b.isVerifiedDeveloper),
          hasToken: !!b.botTokenHash,
          isMine: b.botOwnerId === currentUser.id,
          ownerActive: !!owner?.isAdmin && !owner.isBot,
          owner: owner
            ? {
                _id: owner.id,
                username: owner.username,
                globalName: owner.globalName ?? owner.username,
                avatar: owner.avatar ?? undefined,
                isAdmin: owner.isAdmin
              }
            : null,
          lastSyncedAt: b.lastSyncedAt?.toISOString() ?? null,
          createdAt: b.createdAt.toISOString()
        }
      })
    }
  } catch (error) {
    rethrowOr500(error, 'List bots error', 'Failed to load bot accounts.')
  }
})
