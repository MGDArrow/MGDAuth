<template>
  <div class="ui-input-wrap" :class="{ 'ui-input-wrap--error': !!error }">
    <input
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      class="ui-input"
      :aria-invalid="!!error"
      @input="onInput"
    />
    <span v-if="error" class="ui-input__error">{{ error }}</span>
  </div>
</template>

<script setup lang="ts">
interface Props {
  modelValue: string
  type?: 'text' | 'search' | 'password' | 'email'
  placeholder?: string
  disabled?: boolean
  error?: string
}

withDefaults(defineProps<Props>(), {
  type: 'text',
  placeholder: '',
  disabled: false,
  error: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<style scoped lang="scss">
.ui-input-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);

  &--error .ui-input {
    border-color: var(--color-error-500);

    &:focus {
      border-color: var(--color-error-500);
    }
  }
}

.ui-input {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
  font-family: var(--font-family-base);
  font-size: var(--font-size-md);
  line-height: var(--font-line-normal);
  transition: border-color var(--transition-fast), background var(--transition-fast);

  &:focus {
    outline: none;
    border-color: var(--color-border-focus);
    background: var(--color-bg-muted);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &::placeholder {
    color: var(--color-text-muted);
  }
}

.ui-input__error {
  font-size: var(--font-size-xs);
  color: var(--color-error-500);
  line-height: var(--font-line-tight);
}
</style>