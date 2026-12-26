<template>
  <div ref="rootRef" class="game-select" :class="{ open }">
    <div
      class="game-select-header"
      role="combobox"
      tabindex="0"
      :aria-expanded="open"
      :aria-labelledby="labelledby"
      @click="toggleOpen"
      @keydown.enter.prevent="toggleOpen"
      @keydown.space.prevent="toggleOpen"
      @keydown.esc="open = false"
    >
      <div class="game-select-values">
        <span v-if="modelValue.length === 0" class="game-select-placeholder">{{ t('submit.game_select_placeholder') }}</span>
        <span v-for="id in modelValue" :key="id" class="game-select-tag">
          {{ label(id) }}
          <button type="button" class="game-select-tag-remove" :aria-label="t('submit.remove')" @click.stop="toggle(id)">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </span>
      </div>
      <svg
        aria-hidden="true"
        class="game-select-chevron"
        :class="{ 'is-expanded': open }"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="m5.5 7.75 4.5 4.5 4.5-4.5" />
      </svg>
    </div>

    <Transition :css="false" v-bind="expandHooks">
      <div v-if="open" class="game-select-list" role="listbox" aria-multiselectable="true">
        <div v-if="options.length > SEARCH_THRESHOLD" class="game-select-search">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input ref="searchRef" v-model="query" type="text" :placeholder="t('submit.game_search_placeholder')" @keydown.esc="open = false">
        </div>
        <div class="game-select-rows">
          <button
            v-for="id in filteredOptions"
            :key="id"
            type="button"
            role="option"
            class="game-select-row"
            :class="{ selected: modelValue.includes(id) }"
            :aria-selected="modelValue.includes(id)"
            @click="toggle(id)"
          >
            <span>{{ label(id) }}</span>
            <span
              class="game-select-indicator"
              :class="{ 'is-active': modelValue.includes(id) }"
              aria-hidden="true"
            />
          </button>
          <div v-if="filteredOptions.length === 0" class="game-select-empty">{{ t('submit.game_search_empty') }}</div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from '#imports'
import { expandHooks } from '../utils/expandHooks'
import { ALL_GAMES, GAME_IDS, gameLabelKey } from '../utils/games'

const props = withDefaults(defineProps<{
  modelValue: string[]
  options?: string[]
  labelledby?: string
}>(), {
  options: () => GAME_IDS,
  labelledby: undefined
})

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
}>()

const SEARCH_THRESHOLD = 6

const { t } = useI18n()
const open = ref(false)
const query = ref('')
const rootRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)

const label = (id: string) => t(gameLabelKey(id))

const filteredOptions = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return props.options
  return props.options.filter((id) => label(id).toLowerCase().includes(q) || id.includes(q))
})

// ALL_GAMES and specific games replace each other
const toggle = (id: string) => {
  if (props.modelValue.includes(id)) {
    emit('update:modelValue', props.modelValue.filter((g) => g !== id))
  } else if (id === ALL_GAMES) {
    emit('update:modelValue', [ALL_GAMES])
  } else {
    emit('update:modelValue', [...props.modelValue.filter((g) => g !== ALL_GAMES), id])
  }
}

const toggleOpen = () => {
  open.value = !open.value
  if (open.value) {
    query.value = ''
    nextTick(() => searchRef.value?.focus())
  }
}

const onDocumentClick = (e: MouseEvent) => {
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) open.value = false
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))
</script>

<style scoped>
.game-select {
  position: relative;
  width: 100%;
}

.game-select-header {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  min-height: 44px;
  padding: 6px 10px 6px 8px;
  background-color: var(--surface-3);
  border: var(--rule-hair) solid var(--color-field-edge);
  border-radius: var(--radius-sm);
  cursor: pointer;
  user-select: none;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}

.game-select-header:hover {
  border-color: var(--text-secondary);
  background-color: var(--color-control-hover);
}

.game-select.open .game-select-header {
  border-color: var(--accent);
}

.game-select-header:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.game-select-values {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

.game-select-placeholder {
  padding: 0 var(--space-xs);
  color: var(--text-tertiary);
  font-size: var(--text-sm);
  line-height: 28px;
}

.game-select-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 4px 0 10px;
  border-radius: var(--radius-xs);
  background: var(--surface);
  border: var(--rule-hair) solid var(--border-strong);
  color: var(--text);
  font-size: var(--text-sm);
  font-weight: 500;
  white-space: nowrap;
}

.game-select-tag-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-tertiary);
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}

.game-select-tag-remove:hover {
  background: var(--danger-soft);
  color: var(--danger);
}

.game-select-tag-remove:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 0;
}

.game-select-tag-remove svg {
  width: 12px;
  height: 12px;
}

.game-select-chevron {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: var(--text-secondary);
  transition: transform var(--dur-spatial-fast) var(--ease-spatial-fast), color var(--dur-fast) var(--ease-effects-fast);
}

.game-select-chevron.is-expanded {
  color: var(--accent);
  transform: rotate(180deg);
}

.game-select-list {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: var(--z-dropdown);
  display: flex;
  flex-direction: column;
  background-color: var(--bg-elev);
  border: var(--rule-hair) solid var(--border-strong);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-pop);
  overflow: hidden;
}

.game-select-search {
  position: relative;
  padding: var(--space-xs);
  border-bottom: var(--rule-hair) solid var(--border);
}

.game-select-search svg {
  position: absolute;
  left: 18px;
  top: 50%;
  width: 15px;
  height: 15px;
  transform: translateY(-50%);
  color: var(--text-tertiary);
  pointer-events: none;
}

.game-select-search input {
  width: 100%;
  height: 36px;
  padding: 0 var(--space-sm) 0 34px;
  font-size: var(--text-sm);
  background: var(--surface);
}

.game-select-rows {
  max-height: 256px;
  overflow-y: auto;
  padding: var(--space-2xs);
}

.game-select-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  width: 100%;
  height: 38px;
  padding: 0 var(--space-sm);
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  font-size: var(--text-sm);
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}

.game-select-row:hover {
  background-color: var(--surface-hover);
  color: var(--text);
}

.game-select-row.selected {
  background-color: var(--accent-soft);
  color: var(--text);
  font-weight: 600;
}

.game-select-indicator {
  position: relative;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  border-radius: 50%;
  border: 3px solid currentColor;
  color: var(--text-tertiary);
  transition: color var(--dur-fast) var(--ease-out);
}

.game-select-indicator::after {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: 50%;
  background-color: currentColor;
  transform: scale(0);
  opacity: 0;
  transition: transform var(--dur-spatial-fast) var(--ease-spatial-fast), opacity var(--dur-fast) var(--ease-effects-fast);
}

.game-select-row:hover .game-select-indicator:not(.is-active) {
  color: var(--text-secondary);
}

.game-select-indicator.is-active {
  color: var(--accent);
}

.game-select-indicator.is-active::after {
  transform: scale(1);
  opacity: 1;
}

.game-select-empty {
  padding: var(--space-sm);
  color: var(--text-tertiary);
  font-size: var(--text-sm);
}

@media (prefers-reduced-motion: reduce) {
  .game-select-header,
  .game-select-tag-remove,
  .game-select-chevron,
  .game-select-row,
  .game-select-indicator,
  .game-select-indicator::after {
    transition: none;
  }
}
</style>
