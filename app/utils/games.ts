// Supported games (keep in sync with GAMES in server/db/schema.ts). The label comes from i18n key `games.<labelKey>`.
export const GAME_OPTIONS = [
  { id: 'adofai', labelKey: 'adofai' },
  { id: 'rhythm-doctor', labelKey: 'rhythm_doctor' },
  { id: 'dancing-line', labelKey: 'dancing_line' }
] as const

export const GAME_IDS: string[] = GAME_OPTIONS.map((g) => g.id)

// Target "every game" (ALL_GAMES in server/db/schema.ts). Kept out of GAME_IDS: it is not a filter, and only admins can pick it
export const ALL_GAMES = 'all'

export const targetGameOptions = (allowAll?: boolean): string[] => allowAll ? [ALL_GAMES, ...GAME_IDS] : GAME_IDS

export const sharesGame = (a: string[], b: string[]) =>
  a.includes(ALL_GAMES) || b.includes(ALL_GAMES) || a.some((g) => b.includes(g))

export function gameLabelKey(id: string): string {
  if (id === ALL_GAMES) return 'games.all'
  const option = GAME_OPTIONS.find((g) => g.id === id)
  return option ? `games.${option.labelKey}` : id
}
