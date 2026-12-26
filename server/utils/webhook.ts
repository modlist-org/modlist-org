import type { H3Event } from 'h3'
import { ALL_GAMES, GAMES } from '../db/schema'

interface WebhookUser {
  username: string
  globalName?: string
  avatar?: string
}

interface WebhookMod {
  name: string
  slug: string
  game: string
  games?: string[]
  categories: string[]
  summary: string
  logo?: string
  sourceUrl?: string
  communityUrl?: string
  authorId?: WebhookUser | null
  organization?: { name: string } | null
  versions?: {
    version: string
    downloadUrl: string
    changelog?: string
    gameVersion?: string
    submittedBy?: WebhookUser | null
  }[]
}

interface DiscordEmbedField {
  name: string
  value: string
  inline?: boolean
}

interface DiscordEmbed {
  title?: string
  url?: string
  description?: string
  color?: number
  timestamp?: string
  fields: DiscordEmbedField[]
  author?: {
    name: string
    icon_url?: string
  }
  footer?: {
    text: string
  }
  thumbnail?: {
    url: string
  }
}

// How a release is announced: with role pings, without them, or not at all (keep in sync with app/utils/notify.ts)
export const NOTIFY_MODES = ['ping', 'silent', 'none'] as const
export type NotifyMode = typeof NOTIFY_MODES[number]

// Reads `notify` from a request body; only trusted users may change it from the default
export function parseNotifyMode(value: unknown, canChange: boolean): NotifyMode {
  const mode = NOTIFY_MODES.find((m) => m === (value ?? 'ping'))
  if (!mode) {
    throw createError({ statusCode: 400, statusMessage: `Invalid notify mode. Use one of: ${NOTIFY_MODES.join(', ')}.` })
  }
  if (mode !== 'ping' && !canChange) {
    throw createError({ statusCode: 403, statusMessage: 'Only verified developers can change Discord notifications.' })
  }
  return mode
}

const GAME_LABELS: Record<string, string> = {
  [ALL_GAMES]: 'All Games',
  'adofai': 'A Dance of Fire and Ice',
  'rhythm-doctor': 'Rhythm Doctor',
  'dancing-line': 'Dancing Line'
}

function gameLabel(game: string) {
  return GAME_LABELS[game] || game
}

function gamesOf(mod: WebhookMod): string[] {
  return mod.games?.length ? mod.games : [mod.game]
}

function gameRoles(config: ReturnType<typeof useRuntimeConfig>, game: string) {
  if (game === 'adofai') return { ping: config.discordModPingRoleIdAdofai, all: config.discordModAllRoleIdAdofai }
  if (game === 'rhythm-doctor') return { ping: config.discordModPingRoleIdRhythmDoctor, all: config.discordModAllRoleIdRhythmDoctor }
  if (game === 'dancing-line') return { ping: config.discordModPingRoleIdDancingLine, all: config.discordModAllRoleIdDancingLine }
  return { ping: '', all: '' }
}

function logoThumbnail(baseUrl: string, logo?: string) {
  if (!logo) return undefined
  if (logo.startsWith('/logos/')) return { url: `${baseUrl}${logo}` }
  if (/^https:\/\//.test(logo)) return { url: logo }
  return undefined
}

// Keep untrusted URLs from breaking out of Discord's [text](url) markdown
function mdUrl(url: string): string {
  return url.replace(/[()<>\s]/g, (c) => encodeURIComponent(c))
}

export async function sendDiscordWebhook(
  event: H3Event,
  mod: WebhookMod,
  specificVersion?: { version: string; downloadUrl: string; changelog?: string; gameVersion?: string; isBeta?: boolean },
  isUpdate: boolean = false,
  notify: NotifyMode = 'ping'
) {
  if (notify === 'none') return
  const config = useRuntimeConfig(event)
  const webhookUrl = config.discordWebhookUrl
  if (!webhookUrl) {
    console.warn('DISCORD_WEBHOOK_URL is not set. Skipping Discord notification.')
    return
  }

  // Get App Base URL from environment or default to localhost
  const baseUrl = config.siteUrl || 'http://localhost:3000'
  const modUrl = `${baseUrl}/mods/${mod.slug}`

  // Format Game Name
  const gameName = gamesOf(mod).map(gameLabel).join(', ')

  // Format Categories
  const categoryNames = Array.isArray(mod.categories)
    ? mod.categories.map((cat: string) => {
      const labels: Record<string, string> = {
        ui: 'UI',
        gameplay: 'Gameplay',
        utility: 'Utility',
        visuals: 'Visuals',
        library: 'Library'
      }
      return labels[cat] || cat
    }).join(', ')
    : ''

  // Get Version Info
  const latestVerObj = specificVersion || mod.versions?.[0]
  const versionStr = latestVerObj?.version || '1.0.0'
  const downloadUrl = latestVerObj?.downloadUrl || ''
  const changelogText = latestVerObj?.changelog || ''
  const gameVersionStr = latestVerObj?.gameVersion || ''
  const isBeta = (latestVerObj as { isBeta?: boolean })?.isBeta || false

  // Determine Title and Color
  let embedTitle = isUpdate ? `🚀 Mod Updated: ${mod.name}` : `🆕 New Mod: ${mod.name}`
  let embedColor = isUpdate ? 6276001 : 7108863 // #5fc391 (greenish) for update, #6c78ff for new

  if (isBeta) {
    embedTitle = isUpdate ? `🧪 Beta Update: ${mod.name}` : `🧪 New Beta Mod: ${mod.name}`
    embedColor = 15773006 // #f0ad4e (amber/orange) for beta
  }

  // Build Discord Embed
  const embed: DiscordEmbed = {
    title: embedTitle,
    url: modUrl,
    description: mod.summary,
    color: embedColor,
    timestamp: new Date().toISOString(),
    fields: [
      {
        name: gamesOf(mod).length > 1 ? '🎮 Games' : '🎮 Game',
        value: gameName,
        inline: true
      },
      {
        name: '🏷️ Categories',
        value: categoryNames || 'None',
        inline: true
      },
      {
        name: '📦 Version',
        value: gameVersionStr ? `v${versionStr} (for ${gameVersionStr})` : `v${versionStr}`,
        inline: true
      }
    ],
    footer: {
      text: 'modlist.org'
    },
    thumbnail: logoThumbnail(baseUrl, mod.logo)
  }

  // Add optional source link
  if (mod.sourceUrl) {
    embed.fields.push({
      name: '🔗 Source Code',
      value: `[Repository Link](${mdUrl(mod.sourceUrl)})`,
      inline: false
    })
  }

  // Add optional community link
  if (mod.communityUrl) {
    embed.fields.push({
      name: '💬 Community Link',
      value: `[Join Community](${mdUrl(mod.communityUrl)})`,
      inline: false
    })
  }

  // Add download link if available
  if (downloadUrl) {
    embed.fields.push({
      name: '📥 Download Link',
      value: `[Direct Download](${mdUrl(downloadUrl)})`,
      inline: false
    })
  }

  // Add optional changelog for updates
  if (isUpdate && changelogText) {
    const truncatedChangelog = changelogText.length > 800
      ? changelogText.slice(0, 800) + '\n\n*(Truncated due to length)*'
      : changelogText

    embed.fields.push({
      name: '📝 Changelog',
      value: truncatedChangelog,
      inline: false
    })
  }

  // Beta releases only ping the "all updates" roles; stable releases ping both, for every target game
  const pings = new Set<string>()
  const targets = gamesOf(mod)
  for (const game of targets.includes(ALL_GAMES) ? GAMES : targets) {
    const roles = gameRoles(config, game)
    if (!isBeta && roles.ping) pings.add(`<@&${roles.ping}>`)
    if (roles.all) pings.add(`<@&${roles.all}>`)
  }
  const content = notify === 'ping' && pings.size > 0 ? [...pings].join(' ') : undefined

  try {
    const payload = {
      content,
      embeds: [embed]
    }

    await $fetch(webhookUrl, {
      method: 'POST',
      body: payload
    })
    console.log(`Successfully sent Discord webhook notification for mod ${isUpdate ? 'update' : 'creation'}: ${mod.name}`)
  } catch (err) {
    console.error('Failed to send Discord webhook:', err)
  }
}

export async function sendFeaturedWebhook(
  event: H3Event,
  mod: WebhookMod,
  isFeatured: boolean
) {
  const config = useRuntimeConfig(event)
  const webhookUrl = config.discordWebhookUrl
  if (!webhookUrl) {
    console.warn('DISCORD_WEBHOOK_URL is not set. Skipping Discord notification.')
    return
  }

  const baseUrl = config.siteUrl || 'http://localhost:3000'
  const modUrl = `${baseUrl}/mods/${mod.slug}`

  const gameName = gamesOf(mod).map(gameLabel).join(', ')

  const embed: DiscordEmbed = {
    title: isFeatured ? `⭐ Featured Mod: ${mod.name}` : `⚠️ Unfeatured Mod: ${mod.name}`,
    url: modUrl,
    description: isFeatured
      ? `This mod has been featured by an administrator! 🚀\n\n**Description:**\n${mod.summary}`
      : `This mod is no longer featured.`,
    color: isFeatured ? 16766720 : 10066329, // Gold color #FFD700 for featured, Grey #999999 for unfeatured
    timestamp: new Date().toISOString(),
    fields: [
      {
        name: gamesOf(mod).length > 1 ? '🎮 Games' : '🎮 Game',
        value: gameName,
        inline: true
      }
    ],
    footer: {
      text: 'modlist.org'
    },
    thumbnail: logoThumbnail(baseUrl, mod.logo)
  }

  const content = undefined

  try {
    const payload = {
      content,
      embeds: [embed]
    }

    await $fetch(webhookUrl, {
      method: 'POST',
      body: payload
    })
    console.log(`Successfully sent Discord webhook notification for mod featured status change: ${mod.name}`)
  } catch (err) {
    console.error('Failed to send Discord webhook for featured mod:', err)
  }
}

// Workers drop un-awaited promises once the response is sent; keep notifications alive with waitUntil
export function runInBackground(event: H3Event, task: Promise<unknown>, label: string) {
  event.waitUntil(task.catch((err) => {
    console.error(`${label} failed:`, err)
  }))
}

// Pings the admin role on the separate admin webhook whenever something lands in the review queue
export async function sendAdminPendingWebhook(
  event: H3Event,
  kind: 'mod' | 'edit' | 'version',
  mod: { name: string; slug: string },
  detail?: string
) {
  const config = useRuntimeConfig(event)
  const webhookUrl = config.discordAdminWebhookUrl
  if (!webhookUrl) {
    console.warn('NUXT_DISCORD_ADMIN_WEBHOOK_URL is not set. Skipping admin notification.')
    return
  }

  const baseUrl = config.siteUrl || 'http://localhost:3000'
  const titles = { mod: '🆕 Pending Mod', edit: '✏️ Pending Edit', version: '📦 Pending Version' }
  const roleId = config.discordAdminRoleId

  await $fetch(webhookUrl, {
    method: 'POST',
    body: {
      content: roleId ? `<@&${roleId}>` : undefined,
      allowed_mentions: { roles: roleId ? [roleId] : [] },
      embeds: [{
        title: `${titles[kind]}: ${mod.name}`,
        url: `${baseUrl}/admin`,
        description: detail || undefined,
        color: 15773006,
        timestamp: new Date().toISOString(),
        footer: { text: `modlist.org • /mods/${mod.slug}` }
      }]
    }
  })
}
