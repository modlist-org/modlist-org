import { useState } from '#imports'

const STORAGE_KEY = 'modlist_ui_language'
const LEGACY_STORAGE_KEY = 'overlayer_settings'
const SUPPORTED_LOCALES = new Set(['en-US', 'ko-KR', 'zh-CN'])

export type SupportedLocale = 'en-US' | 'ko-KR' | 'zh-CN'

function isSupportedLocale(value: unknown): value is SupportedLocale {
  return typeof value === 'string' && SUPPORTED_LOCALES.has(value)
}

export function useOverlayerState() {
  const tooltipText = useState<string>('ui:tooltipText', () => '')
  const tooltipVisible = useState<boolean>('ui:tooltipVisible', () => false)
  const tooltipX = useState<number>('ui:tooltipX', () => 0)
  const tooltipY = useState<number>('ui:tooltipY', () => 0)

  const readSavedLanguage = (): SupportedLocale | null => {
    if (typeof window === 'undefined') return null
    try {
      const savedLang = localStorage.getItem(STORAGE_KEY)
      if (isSupportedLocale(savedLang)) {
        return savedLang
      }
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY)
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw) as { language?: unknown }
        if (isSupportedLocale(parsed?.language)) {
          localStorage.setItem(STORAGE_KEY, parsed.language)
          return parsed.language
        }
      }
    } catch {
      // Ignore storage access / parse errors
    }
    return null
  }

  const saveLanguage = (lang: string) => {
    if (typeof window === 'undefined' || !isSupportedLocale(lang)) return
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  const showTooltip = (text: string, x: number, y: number) => {
    tooltipText.value = text
    tooltipX.value = x
    tooltipY.value = y
    tooltipVisible.value = true
  }

  const hideTooltip = () => {
    tooltipVisible.value = false
  }

  return {
    readSavedLanguage,
    saveLanguage,
    tooltipText,
    tooltipVisible,
    tooltipX,
    tooltipY,
    showTooltip,
    hideTooltip
  }
}
