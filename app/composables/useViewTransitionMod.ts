import type { CSSProperties } from 'vue'
import { useState } from '#imports'

export interface HomeModsCache {
  mods: Array<{ slug: string }>
  currentPage: number
  totalPages: number
  totalMods: number
  activeGames: string[]
  activeCategories: string[]
  searchQuery: string
  sortBy: string
}

export type ModTransitionRole = 'card' | 'logo' | 'title'

export const useViewTransitionModSlug = () =>
  useState<string | null>('vt-mod-slug', () => null)

export const useHomeModsCache = () =>
  useState<HomeModsCache | null>('home-mods-cache', () => null)

export const useModTransitionStyle = () => {
  const activeSlug = useViewTransitionModSlug()
  return (slug: string | undefined, role: ModTransitionRole): CSSProperties | undefined =>
    slug && activeSlug.value === slug
      ? { viewTransitionName: `mod-${role}` }
      : undefined
}
