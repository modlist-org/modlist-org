<template>
  <label
    class="ui-toggle"
    :class="{ 'is-active': modelValue, 'is-disabled': isDisabled }"
  >
    <span class="ui-toggle-label">
      <slot>{{ label }}</slot>
    </span>
    <span class="ui-toggle-control">
      <input
        type="checkbox"
        class="ui-toggle-input"
        :checked="modelValue"
        :disabled="isDisabled"
        @change="onChange"
      >
      <span
        class="ui-toggle-indicator"
        :class="{ 'is-active': modelValue }"
        aria-hidden="true"
      />
    </span>
  </label>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  modelValue: boolean
  defaultValue?: boolean
  label?: string
  blocked?: boolean
  disabled?: boolean
  fontSize?: number
  disableReset?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const isDisabled = computed(() => Boolean(props.disabled || props.blocked))

const onChange = (event: Event) => {
  if (isDisabled.value) return
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.checked)
}
</script>

<style scoped>
.ui-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  min-height: 38px;
  padding: 0 12px;
  background-color: var(--surface-3);
  border: var(--rule-hair) solid var(--color-field-edge);
  border-radius: var(--radius-sm);
  color: var(--text);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}

.ui-toggle:hover:not(.is-disabled) {
  border-color: var(--accent);
  background-color: var(--color-control-hover);
}

.ui-toggle.is-active {
  border-color: var(--accent-border);
}

.ui-toggle.is-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ui-toggle-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text);
}

.ui-toggle-control {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.ui-toggle-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: inherit;
}

.ui-toggle-indicator {
  position: relative;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 3px solid currentColor;
  color: var(--text-tertiary);
  pointer-events: none;
  transition: color var(--dur-fast) var(--ease-effects-fast), transform var(--dur-spatial-fast) var(--ease-spatial-fast);
}

.ui-toggle:active:not(.is-disabled) .ui-toggle-indicator {
  transform: scale(0.92);
}

.ui-toggle-indicator::after {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: 50%;
  background-color: currentColor;
  transform: scale(0);
  opacity: 0;
  transition: transform var(--dur-spatial-fast) var(--ease-spatial-fast), opacity var(--dur-fast) var(--ease-effects-fast);
}

.ui-toggle:hover:not(.is-disabled) .ui-toggle-indicator:not(.is-active) {
  color: var(--text-secondary);
}

.ui-toggle-indicator.is-active {
  color: var(--accent);
}

.ui-toggle-indicator.is-active::after {
  transform: scale(1);
  opacity: 1;
}

.ui-toggle-input:focus-visible + .ui-toggle-indicator {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
  border-radius: 50%;
}

@media (prefers-reduced-motion: reduce) {
  .ui-toggle-indicator,
  .ui-toggle-indicator::after {
    transition: none;
  }
}

@media (forced-colors: active) {
  .ui-toggle {
    border-color: CanvasText;
  }

  .ui-toggle-indicator {
    color: CanvasText;
  }

  .ui-toggle-indicator.is-active {
    color: Highlight;
  }

  .ui-toggle-indicator.is-active::after {
    background-color: Highlight;
  }
}
</style>
