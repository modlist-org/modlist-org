import { eq } from 'drizzle-orm'
import { mods, organizationMembers, organizations } from '../../../db/schema'
import { loadOrg, requireOrgOwner } from '../../../utils/org'
import { requireBotPermission } from '../../../utils/bot'

// The organization's mods have no author of their own, so they go to an owner: the one deleting it, else the first
export default defineEventHandler(async (event) => {
  const ctx = await loadOrg(event)
  requireOrgOwner(ctx)
  requireBotPermission(ctx.user, 'orgs:manage')
  const { db, org, members, user } = ctx
  const owners = members.filter((m) => m.role === 'owner' && m.status === 'accepted').map((m) => m.userId)
  const authorId = owners.includes(user!.id) ? user!.id : owners[0] ?? user!.id
  await db.batch([
    db.update(mods).set({ organizationId: null, authorId }).where(eq(mods.organizationId, org.id)),
    db.delete(organizationMembers).where(eq(organizationMembers.organizationId, org.id)),
    db.delete(organizations).where(eq(organizations.id, org.id))
  ])
  return { success: true }
})
