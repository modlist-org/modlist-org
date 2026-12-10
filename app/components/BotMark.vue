<template>
  <span
    v-tooltip="tooltip"
    class="bot-mark"
    role="img"
    :aria-label="tooltip"
    tabindex="0"
  >Bot</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '#imports'

const props = defineProps<{
  owner?: { username: string; globalName?: string } | null
}>()

const { t } = useI18n()

const tooltip = computed(() =>
  props.owner
    ? t('bot.automated_by', { owner: props.owner.globalName || `@${props.owner.username}` })
    : t('bot.label')
)
</script>

<style>
.bot-mark {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 7px;
  border-radius: var(--radius-xs);
  background: var(--accent-soft);
  border: var(--rule-hair) solid var(--accent-border);
  color: var(--accent);
  font-size: var(--text-compact);
  font-weight: 700;
  line-height: 1;
  vertical-align: middle;
  flex-shrink: 0;
}
</style>
