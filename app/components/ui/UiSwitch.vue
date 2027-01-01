<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :disabled="disabled"
    class="ui-switch"
    :class="{ 'ui-switch--on': modelValue }"
    @click="toggle"
  >
    <span class="ui-switch__thumb" />
  </button>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: boolean
    disabled?: boolean
  }>(),
  { disabled: false },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

function toggle() {
  if (props.disabled) return
  emit('update:modelValue', !props.modelValue)
}
</script>

<style scoped lang="scss">
.ui-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 36px;
  height: 20px;
  padding: 2px;
  background: var(--color-neutral-700);
  border-radius: var(--radius-full);
  cursor: pointer;
  transition: background var(--transition-fast);

  &__thumb {
    width: 16px;
    height: 16px;
    background: var(--color-neutral-0);
    border-radius: 50%;
    transition: transform var(--transition-fast);
  }

  &--on {
    background: var(--color-primary-500);

    .ui-switch__thumb {
      transform: translateX(16px);
    }
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}
</style>