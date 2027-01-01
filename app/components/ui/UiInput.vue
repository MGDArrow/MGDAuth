<template>
  <div class="ui-input-wrap" :class="{ 'ui-input-wrap--error': !!error }">
    <input
      :id="id"
      :name="name"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :autocomplete="autocomplete"
      :aria-label="ariaLabel"
      :aria-invalid="!!error"
      class="ui-input"
      @input="onInput"
    />
    <span v-if="error" class="ui-input__error">{{ error }}</span>
  </div>
</template>

<script setup lang="ts">
interface Props {
  modelValue: string
  type?: 'text' | 'search' | 'password' | 'email' | 'tel'
  placeholder?: string
  disabled?: boolean
  error?: string
  /** Атрибут name — используется браузером для autocomplete и семантики формы */
  name?: string
  /** Подсказка автозаполнения — critical для UX и SEO (mobile-friendly) */
  autocomplete?: string
  /** Явный id — чтобы связать с внешним <label for=""> */
  id?: string
  /** ARIA-метка для скринридеров, когда нет видимого label */
  ariaLabel?: string
}

withDefaults(defineProps<Props>(), {
  type: 'text',
  placeholder: '',
  disabled: false,
  error: '',
  name: undefined,
  autocomplete: undefined,
  id: undefined,
  ariaLabel: undefined,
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