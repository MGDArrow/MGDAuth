<template>
  <button
    :type="type"
    class="ui-button"
    :class="[
      `ui-button--${variant}`,
      `ui-button--${size}`,
      { 'ui-button--loading': loading, 'ui-button--block': block }
    ]"
    :disabled="disabled || loading"
    @click="emit('click', $event)"
  >
    <span v-if="loading" class="ui-button__spinner" />
    <slot />
  </button>
</template>

<script setup lang="ts">
interface Props {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  type?: 'button' | 'submit'
  loading?: boolean
  disabled?: boolean
  block?: boolean
}

withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
  loading: false,
  disabled: false,
  block: false,
})

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()
</script>

<style scoped lang="scss">
.ui-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  font-family: var(--font-family-base);
  font-weight: var(--font-weight-medium);
  line-height: var(--font-line-tight);
  cursor: pointer;
  transition: background var(--transition-fast), border-color var(--transition-fast),
    color var(--transition-fast);

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  &--sm {
    padding: var(--space-1) var(--space-3);
    font-size: var(--font-size-sm);
  }

  &--md {
    padding: var(--space-2) var(--space-4);
    font-size: var(--font-size-md);
  }

  &--primary {
    background: var(--color-primary-500);
    color: var(--color-text-inverse);

    &:hover:not(:disabled) {
      background: var(--color-primary-700);
    }
  }

  &--secondary {
    background: var(--color-bg-elevated);
    color: var(--color-text-primary);
    border-color: var(--color-border-default);

    &:hover:not(:disabled) {
      background: var(--color-bg-muted);
      border-color: var(--color-border-strong);
    }
  }

  &--ghost {
    background: transparent;
    color: var(--color-text-secondary);

    &:hover:not(:disabled) {
      background: var(--color-bg-muted);
      color: var(--color-text-primary);
    }
  }

  &--danger {
    background: var(--color-error-500);
    color: var(--color-text-primary);

    &:hover:not(:disabled) {
      background: var(--color-error-700);
    }
  }

  &--block {
    width: 100%;
  }

  &__spinner {
    width: 14px;
    height: 14px;
    border: 2px solid currentColor;
    border-right-color: transparent;
    border-radius: var(--radius-full);
    animation: ui-button-spin 0.6s linear infinite;
  }
}

@keyframes ui-button-spin {
  to { transform: rotate(360deg); }
}
</style>