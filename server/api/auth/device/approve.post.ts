import { and, eq, gt, isNull } from 'drizzle-orm'
import { deviceCodes } from '../../../db/schema'
import { useDb } from '../../../utils/db'
import { normalizeUserCode } from '../../../utils/device'

// Step 2 of a CLI login: the signed-in person approves or denies the code their CLI shows
export default defineEventHandler(async (event) => {
  const currentUser = event.context.user
  if (!currentUser) {
    throw createError({ statusCode: 401, statusMessage: 'You must be logged in to authorize the CLI.' })
  }
  if (currentUser.isBot) {
    throw createError({ statusCode: 403, statusMessage: 'Bot accounts cannot authorize CLI device logins.' })
  }

  const body = await readBody(event)
  const userCode = normalizeUserCode(body?.userCode)
  if (!userCode) {
    throw createError({ statusCode: 400, statusMessage: 'Enter the 8-letter code your terminal shows.' })
  }
  const approve = body?.approve === true

  const db = useDb(event)
  const [updated] = await db.update(deviceCodes)
    .set(approve ? { userId: currentUser.id } : { denied: true })
    .where(and(
      eq(deviceCodes.userCode, userCode),
      isNull(deviceCodes.userId),
      eq(deviceCodes.denied, false),
      gt(deviceCodes.expiresAt, new Date())
    ))
    .returning()
  if (!updated) {
    throw createError({ statusCode: 400, statusMessage: 'This code is wrong, already used or expired. Run modlist auth login again for a new one.' })
  }
  return { success: true }
})
