// Each role includes the ones before it
export const USER_ROLES = ['member', 'developer', 'admin'] as const
export type UserRole = typeof USER_ROLES[number]

export const roleOf = (user: { isAdmin: boolean; isVerifiedDeveloper: boolean }): UserRole =>
  user.isAdmin ? 'admin' : user.isVerifiedDeveloper ? 'developer' : 'member'

export const ROLE_LABELS: Record<UserRole, string> = {
  member: 'admin.role_member',
  developer: 'profile.role_verified_dev',
  admin: 'profile.role_admin'
}
