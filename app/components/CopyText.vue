<template>
  <button type="button" class="copy-text" :aria-label="copied ? t('cli.copied') : `${t('cli.copy')}: ${value}`" @click="copy">
    <span class="copy-text-label">{{ text }}</span>
    <svg aria-hidden="true" :class="{ 'is-copied': copied }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path v-if="copied" d="M20 6 9 17l-5-5" />
      <path v-else d="M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2ZM4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2" />
    </svg>
  </button>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useI18n } from '#imports'

const props = defineProps<{ text: string; value: string }>()
const { t } = useI18n()

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

const copy = async () => {
  try {
    await navigator.clipboard.writeText(props.value)
  } catch {
    return // Blocked: the text can still be selected
  }
  clearTimeout(timer)
  copied.value = true
  timer = setTimeout(() => { copied.value = false }, 1800)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.copy-text {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding: 0;
  border: none;
  border-radius: var(--radius-xs);
  background: none;
  color: inherit;
  font: inherit;
  user-select: text;
  cursor: pointer;
}

.copy-text:hover {
  color: var(--text);
}

.copy-text-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.copy-text svg {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}

.copy-text svg.is-copied {
  color: var(--success);
}
</style>
