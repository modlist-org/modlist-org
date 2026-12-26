import { sql } from 'drizzle-orm'
import { sqliteTable, text, integer, index, primaryKey } from 'drizzle-orm/sqlite-core'
import type { LoaderDownloads, PlatformDownloads, VersionFile } from '../utils/mod-platform'

// Target "every game". Only admins can set it, and it replaces any specific games
export const ALL_GAMES = 'all'
export const GAMES = [ALL_GAMES, 'adofai', 'rhythm-doctor', 'dancing-line'] as const
export const CATEGORIES = ['ui', 'gameplay', 'utility', 'visuals', 'library'] as const

export const LOCALES = ['en-US', 'ko-KR', 'zh-CN'] as const

export const BOT_PERMISSIONS = [
  'owner:access',
  'mods:auto_approve',
  'mods:create',
  'mods:edit',
  'versions:manage',
  'orgs:manage',
  'admin:moderate'
] as const

export type BotPermission = typeof BOT_PERMISSIONS[number]

export function normalizeBotPermissions(value: unknown): BotPermission[] {
  if (!Array.isArray(value)) return []
  const set = new Set(value.filter((v): v is BotPermission => typeof v === 'string' && (BOT_PERMISSIONS as readonly string[]).includes(v)))
  return BOT_PERMISSIONS.filter((p) => set.has(p))
}

export type Game = typeof GAMES[number]
export type Locale = typeof LOCALES[number]

export interface ModTranslation {
  summary?: string
  description?: string
}

export type ModTranslations = Partial<Record<Locale, ModTranslation>>

// Keep only supported locales and non-empty strings
export function normalizeTranslations(value: unknown): ModTranslations {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result: ModTranslations = {}
  for (const locale of LOCALES) {
    const entry = (value as Record<string, unknown>)[locale]
    if (!entry || typeof entry !== 'object') continue
    const { summary, description } = entry as Record<string, unknown>
    const clean: ModTranslation = {}
    if (typeof summary === 'string' && summary.trim()) clean.summary = summary.trim().slice(0, 300)
    if (typeof description === 'string' && description.trim()) clean.description = description
    if (clean.summary || clean.description) result[locale] = clean
  }
  return result
}
export type Category = typeof CATEGORIES[number]

export function isGame(value: unknown): value is Game {
  return typeof value === 'string' && (GAMES as readonly string[]).includes(value)
}

// Accepts `games` (array) or legacy `game` (string); returns a de-duplicated, ordered list
export function normalizeGames(games: unknown, game?: unknown): Game[] {
  const list = Array.isArray(games) ? games : game !== undefined ? [game] : []
  const valid = [...new Set(list.filter(isGame))]
  return valid.includes(ALL_GAMES) ? [ALL_GAMES] : valid
}

export interface PendingModEdit {
  name?: string
  summary?: string
  description?: string
  game?: Game
  games?: Game[]
  categories?: Category[]
  logo?: string
  sourceUrl?: string
  communityUrl?: string
  dependencies?: string[]
  translations?: ModTranslations
  createdAt?: string
}

export const organizations = sqliteTable('organizations', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  logo: text('logo').notNull().default(''),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
})

export const organizationMembers = sqliteTable('organization_members', {
  organizationId: text('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(),
  role: text('role', { enum: ['owner', 'member'] }).notNull(),
  status: text('status', { enum: ['accepted', 'pending'] }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull()
}, (t) => [
  primaryKey({ columns: [t.organizationId, t.userId] }),
  index('organization_members_user_idx').on(t.userId, t.status)
])

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  discordId: text('discord_id').notNull().unique(),
  username: text('username').notNull(),
  globalName: text('global_name'),
  avatar: text('avatar'),
  isVerifiedDeveloper: integer('is_verified_developer', { mode: 'boolean' }).notNull().default(false),
  isAdmin: integer('is_admin', { mode: 'boolean' }).notNull().default(false),
  isBot: integer('is_bot', { mode: 'boolean' }).notNull().default(false),
  // Parent admin user id for bot accounts (owner -> bot inheritance); null for human users
  botOwnerId: text('bot_owner_id'),
  // Explicit permission scopes granted to this bot by its parent owner
  botPermissions: text('bot_permissions', { mode: 'json' }).$type<BotPermission[]>().notNull().default(sql`'[]'`),
  // SHA-256 hex digest of the active `mlbot_*` API token; null for humans or revoked bots
  botTokenHash: text('bot_token_hash'),
  lastSyncedAt: integer('last_synced_at', { mode: 'timestamp_ms' }),
  discordAccessToken: text('discord_access_token'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull()
}, (t) => [
  index('users_username_idx').on(t.username),
  index('users_bot_owner_idx').on(t.botOwnerId),
  index('users_bot_token_hash_idx').on(t.botTokenHash)
])

export const mods = sqliteTable('mods', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  summary: text('summary').notNull(),
  description: text('description').notNull().default(''),
  translations: text('translations', { mode: 'json' }).$type<ModTranslations>().notNull().default(sql`'{}'`),
  // Primary game (games[0]); kept for older app versions that only read `game`
  game: text('game', { enum: GAMES }).notNull(),
  games: text('games', { mode: 'json' }).$type<Game[]>().notNull().default(sql`'[]'`),
  categories: text('categories', { mode: 'json' }).$type<Category[]>().notNull(),
  // Owner of a personal mod; null when an organization owns it
  authorId: text('author_id'),
  organizationId: text('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
  // Set for every mod since migration 0003; null only transiently
  defaultBranchId: text('default_branch_id'),
  betaBranchId: text('beta_branch_id'),
  // Pending ownership transfer to another user; they must accept
  transferToUserId: text('transfer_to_user_id'),
  pendingEdit: text('pending_edit', { mode: 'json' }).$type<PendingModEdit | null>(),
  isApproved: integer('is_approved', { mode: 'boolean' }).notNull().default(false),
  rejectionReason: text('rejection_reason').notNull().default(''),
  editRejectionReason: text('edit_rejection_reason').notNull().default(''),
  logo: text('logo').notNull().default(''),
  sourceUrl: text('source_url').notNull().default(''),
  communityUrl: text('community_url').notNull().default(''),
  downloads: integer('downloads').notNull().default(0),
  isFeatured: integer('is_featured', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
}, (t) => [
  index('mods_game_idx').on(t.game),
  index('mods_approved_idx').on(t.isApproved),
  index('mods_author_idx').on(t.authorId)
])

export const modCollaborators = sqliteTable('mod_collaborators', {
  modId: text('mod_id').notNull().references(() => mods.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(),
  status: text('status', { enum: ['accepted', 'pending'] }).notNull(),
  position: integer('position').notNull().default(0)
}, (t) => [
  primaryKey({ columns: [t.modId, t.userId] }),
  index('mod_collaborators_user_idx').on(t.userId, t.status)
])

export const modDependencies = sqliteTable('mod_dependencies', {
  modId: text('mod_id').notNull().references(() => mods.id, { onDelete: 'cascade' }),
  dependencyId: text('dependency_id').notNull().references(() => mods.id, { onDelete: 'cascade' }),
  position: integer('position').notNull().default(0)
}, (t) => [
  primaryKey({ columns: [t.modId, t.dependencyId] })
])

export const modBranches = sqliteTable('mod_branches', {
  id: text('id').primaryKey(),
  modId: text('mod_id').notNull().references(() => mods.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  // Optional upstream branch whose newer approved releases also serve on this branch (no duplicate upload/ping)
  syncedBranchId: text('synced_branch_id'),
  position: integer('position').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull()
}, (t) => [
  index('mod_branches_mod_idx').on(t.modId)
])

export const modVersions = sqliteTable('mod_versions', {
  id: text('id').primaryKey(),
  modId: text('mod_id').notNull().references(() => mods.id, { onDelete: 'cascade' }),
  // Null only for rows written before migration 0003; readers fall back to the mod's default branch
  branchId: text('branch_id').references(() => modBranches.id, { onDelete: 'cascade' }),
  version: text('version').notNull(),
  // Generic (any loader) link; empty when the version only has loader-specific files
  downloadUrl: text('download_url').notNull(),
  platformDownloads: text('platform_downloads', { mode: 'json' }).$type<PlatformDownloads>().notNull(),
  loaderDownloads: text('loader_downloads', { mode: 'json' }).$type<LoaderDownloads>().notNull().default(sql`'{}'`),
  // Source of truth for downloads since migration 0006; the link columns above are derived from it
  files: text('files', { mode: 'json' }).$type<VersionFile[]>().notNull().default(sql`'[]'`),
  changelog: text('changelog').notNull().default(''),
  gameVersion: text('game_version').notNull().default(''),
  isApproved: integer('is_approved', { mode: 'boolean' }).notNull().default(false),
  isBeta: integer('is_beta', { mode: 'boolean' }).notNull().default(false),
  rejectionReason: text('rejection_reason').notNull().default(''),
  submittedBy: text('submitted_by').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull()
}, (t) => [
  index('mod_versions_mod_idx').on(t.modId),
  index('mod_versions_pending_idx').on(t.isApproved)
])

// Pending CLI logins (OAuth device authorization grant, RFC 8628); a row lives until its token is collected or it expires
export const deviceCodes = sqliteTable('device_codes', {
  // SHA-256 of the device code; the code itself is only ever known to the CLI
  id: text('id').primaryKey(),
  userCode: text('user_code').notNull().unique(),
  // Set when a signed-in user approves the code
  userId: text('user_id'),
  denied: integer('denied', { mode: 'boolean' }).notNull().default(false),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull()
})

export type UserRow = typeof users.$inferSelect
export type ModRow = typeof mods.$inferSelect
export type ModVersionRow = typeof modVersions.$inferSelect
export type ModBranchRow = typeof modBranches.$inferSelect
export type OrganizationRow = typeof organizations.$inferSelect
