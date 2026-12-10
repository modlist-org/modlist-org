<template>
  <svg
    class="verified-mark"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    role="img"
    :aria-label="t('mod.details.verified_source')"
  >
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
</template>

<script setup lang="ts">
import { useI18n } from '#imports'

const { t } = useI18n()
</script>

<style>
.verified-mark {
  display: inline-block;
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  vertical-align: -2px;
  color: var(--success);
}
</style>
