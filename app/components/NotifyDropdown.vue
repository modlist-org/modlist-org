<template>
  <UIDropdown
    v-model="model"
    default-value="ping"
    :values="NOTIFY_MODES"
    :display="(mode: NotifyMode) => t(`notify.${mode}`)"
    :aria-label="t('notify.label')"
    disable-reset
  >
    <template #icon="{ item }">
      <svg aria-hidden="true" class="notify-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path v-for="d in ICONS[item]" :key="d" :d="d" /></svg>
    </template>
  </UIDropdown>
</template>

<script setup lang="ts">
import { useI18n } from '#imports'
import { NOTIFY_MODES } from '../utils/notify'
import type { NotifyMode } from '../utils/notify'

const CLAPPER = 'M10.268 21a2 2 0 0 0 3.464 0'
const BELL = 'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326'

// Ringing bell, plain bell, crossed-out bell
const ICONS: Record<NotifyMode, string[]> = {
  ping: [CLAPPER, BELL, 'M22 8c0-2.3-.8-4.3-2-6', 'M4 2C2.8 3.7 2 5.7 2 8'],
  silent: [CLAPPER, BELL],
  none: [CLAPPER, 'M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742', 'm2 2 20 20', 'M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05']
}

const model = defineModel<NotifyMode>({ default: 'ping' })
const { t } = useI18n()
</script>

<style scoped>
.notify-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
</style>
