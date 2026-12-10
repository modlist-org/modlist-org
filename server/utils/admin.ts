import type { H3Event } from 'h3'

export function requireAdmin(event: H3Event) {
  const currentUser = event.context.user
  if (!currentUser || !currentUser.isAdmin || currentUser.isBot) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Access denied. Administrator privileges required.'
    })
  }
  return currentUser
}

// Human admins or bots explicitly granted the `admin:moderate` scope
export function requireModerator(event: H3Event) {
  const currentUser = event.context.user
  if (!currentUser) {
    throw createError({ statusCode: 403, statusMessage: 'Access denied. Administrator privileges required.' })
  }
  if (currentUser.isAdmin && !currentUser.isBot) return currentUser
  if (currentUser.isBot && currentUser.botPermissions?.includes('admin:moderate')) return currentUser
  throw createError({
    statusCode: 403,
    statusMessage: currentUser.isBot
      ? 'This bot does not have the "admin:moderate" permission.'
      : 'Access denied. Administrator privileges required.'
  })
}

export function rethrowOr500(error: unknown, label: string, message: string): never {
  console.error(`${label}:`, error)
  const err = error as { statusCode?: number }
  if (err.statusCode) throw error
  throw createError({ statusCode: 500, statusMessage: message })
}
