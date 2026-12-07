import { lt } from 'drizzle-orm'
import { deviceCodes } from '../../../db/schema'
import { useDb } from '../../../utils/db'
import { DEVICE_CODE_TTL_SECONDS, DEVICE_POLL_INTERVAL_SECONDS, hashDeviceCode, newDeviceCode, newUserCode } from '../../../utils/device'

// Step 1 of a CLI login: the CLI gets a code for the person to approve at /device
export default defineEventHandler(async (event) => {
  const db = useDb(event)
  const deviceCode = newDeviceCode()
  const userCode = newUserCode()
  const now = Date.now()

  await db.batch([
    db.delete(deviceCodes).where(lt(deviceCodes.expiresAt, new Date(now))),
    db.insert(deviceCodes).values({
      id: await hashDeviceCode(deviceCode),
      userCode,
      expiresAt: new Date(now + DEVICE_CODE_TTL_SECONDS * 1000)
    })
  ])

  const verificationUri = `${useRuntimeConfig(event).siteUrl}/device`
  return {
    device_code: deviceCode,
    user_code: userCode,
    verification_uri: verificationUri,
    verification_uri_complete: `${verificationUri}?code=${userCode}`,
    expires_in: DEVICE_CODE_TTL_SECONDS,
    interval: DEVICE_POLL_INTERVAL_SECONDS
  }
})
