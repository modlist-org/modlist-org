<template>
  <img
    v-if="logo"
    :src="logo"
    alt=""
    class="org-avatar"
    :style="{ width: `${size}px`, height: `${size}px` }"
  >
  <span
    v-else
    class="org-avatar"
    :style="{ ...swatch, width: `${size}px`, height: `${size}px`, fontSize: `${Math.max(13, Math.round(size * 0.42))}px` }"
  >
    {{ name.charAt(0).toUpperCase() }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ name: string; logo?: string; size?: number }>(), { logo: '', size: 32 })

const swatch = computed(() => {
  let hash = 0
  for (let i = 0; i < props.name.length; i++) {
    hash = props.name.charCodeAt(i) + ((hash << 5) - hash)
  }
  const hue = Math.abs(hash) % 360
  return { backgroundColor: `oklch(38% 0.085 ${hue})` }
})
</script>

<style scoped>
.org-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  border: var(--rule-hair) solid var(--border-strong);
  object-fit: cover;
  color: var(--text);
  font-weight: 800;
  line-height: 1;
}
</style>
