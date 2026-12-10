<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useI18n } from '#imports'
import { useOverlayerState } from './composables/useOverlayerState'

const { locale, setLocale } = useI18n()
const { readSavedLanguage } = useOverlayerState()

onMounted(() => {
  if (typeof document === 'undefined') return
  const hasLocaleCookie = document.cookie.split(';').some((part) => part.trim().startsWith('i18n_redirected='))
  if (hasLocaleCookie) return

  const savedLang = readSavedLanguage()
  if (savedLang && savedLang !== locale.value) {
    setLocale(savedLang)
  }
})
</script>
