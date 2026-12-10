import { eq, inArray } from 'drizzle-orm'
import { organizationMembers, organizations } from '../../db/schema'
import { useDb } from '../../utils/db'
import { actingUserIds } from '../../utils/bot'

export default defineEventHandler(async (event) => {
  const currentUser = event.context.user
  if (!currentUser) {
    throw createError({ statusCode: 401, statusMessage: 'You must be logged in.' })
  }

  const rows = await useDb(event)
    .select({ org: organizations, role: organizationMembers.role, status: organizationMembers.status, userId: organizationMembers.userId })
    .from(organizationMembers)
    .innerJoin(organizations, eq(organizations.id, organizationMembers.organizationId))
    .where(inArray(organizationMembers.userId, actingUserIds(currentUser)))
    .orderBy(organizations.name)

  // Deduplicate if both a bot and its owner belong to the same org
  const seenAccepted = new Set<string>()
  const accepted = rows.filter((r) => {
    if (r.status !== 'accepted' || seenAccepted.has(r.org.id)) return false
    seenAccepted.add(r.org.id)
    return true
  })

  const toDto = (r: typeof rows[number]) => ({
    _id: r.org.id,
    name: r.org.name,
    slug: r.org.slug,
    description: r.org.description,
    logo: r.org.logo,
    role: r.role
  })
  return {
    organizations: accepted.map(toDto),
    invitations: rows.filter((r) => r.status === 'pending' && r.userId === currentUser.id).map(toDto)
  }
})
