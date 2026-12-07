import { and, eq, isNotNull } from 'drizzle-orm'
import { deviceCodes, users } from '../../../db/schema'
import { useDb } from '../../../utils/db'
import { CLI_TOKEN_TTL_SECONDS, hashDeviceCode } from '../../../utils/device'
import { signJwt } from '../../../utils/jwt'

// Step 3 of a CLI login: the CLI polls until the code is approved, then collects its token once.
// Errors use the RFC 8628 names: authorization_pending, access_denied, expired_token.
export default defineEventHandler(async (event) => {
  const body = await readBody(event).catch(() => null)
  const deviceCode = body?.device_code
  const fail = (error: string) => {
    setResponseStatus(event, 400)
    return { error }
  }
  if (typeof deviceCode !== 'string' || !deviceCode) return fail('invalid_request')

  const db = useDb(event)
  const id = await hashDeviceCode(deviceCode)
  const row = await db.query.deviceCodes.findFirst({ where: eq(deviceCodes.id, id) })
  if (!row) return fail('expired_token')
  if (row.expiresAt.getTime() < Date.now() || row.denied) {
    await db.delete(deviceCodes).where(eq(deviceCodes.id, id))
    return fail(row.denied ? 'access_denied' : 'expired_token')
  }
  if (!row.userId) return fail('authorization_pending')

  // Deleting first makes the token collectable only once, even by two polls at the same moment
  const [claimed] = await db.delete(deviceCodes).where(and(eq(deviceCodes.id, id), isNotNull(deviceCodes.userId))).returning()
  const user = claimed?.userId ? await db.query.users.findFirst({ where: eq(users.id, claimed.userId) }) : undefined
  if (!user) return fail('expired_token')

  const config = useRuntimeConfig(event)
  const token = await signJwt({ id: user.id, discordId: user.discordId, username: user.username }, config.jwtSecret, CLI_TOKEN_TTL_SECONDS)
  return { access_token: token, token_type: 'Bearer', expires_in: CLI_TOKEN_TTL_SECONDS }
})
