import type { H3Event } from 'h3'
import { ALL_GAMES } from '../db/schema'
import type { Game } from '../db/schema'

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

// Only human admins can target every game; anyone else may only keep it on a mod that already has it
export function requireAllGamesAllowed(user: { isAdmin: boolean }, requested: Game[], current: Game[] = []) {
  if (!requested.includes(ALL_GAMES) || user.isAdmin || current.includes(ALL_GAMES)) return
  throw createError({ statusCode: 403, statusMessage: 'Only administrators can target all games.' })
}

export function rethrowOr500(error: unknown, label: string, message: string): never {
  console.error(`${label}:`, error)
  const err = error as { statusCode?: number }
  if (err.statusCode) throw error
  throw createError({ statusCode: 500, statusMessage: message })
}
