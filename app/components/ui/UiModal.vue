<template>
  <Teleport to="body">
    <div v-if="modelValue" class="ui-modal" @click.self="close">
      <div
        ref="modalRef"
        class="ui-modal__content"
        :class="`ui-modal__content--${size}`"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
      >
        <header class="ui-modal__header">
          <h2 :id="titleId" class="ui-modal__title">{{ title }}</h2>
          <button
            v-if="closable"
            class="ui-modal__close"
            type="button"
            aria-label="Закрыть"
            @click="close"
          >
            ×
          </button>
        </header>
        <div class="ui-modal__body">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="ui-modal__footer">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
interface Props {
  modelValue: boolean
  title: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  closable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  closable: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const titleId = useId()
const modalRef = ref<HTMLElement | null>(null)

function close() {
  if (!props.closable) return
  emit('update:modelValue', false)
}

function getFocusable(): HTMLElement[] {
  if (!modalRef.value) return []
  return Array.from(
    modalRef.value.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  )
}

function onKeydown(e: KeyboardEvent) {
  if (!props.modelValue) return

  if (e.key === 'Escape') {
    if (props.closable) close()
    return
  }

  if (e.key === 'Tab') {
    const focusable = getFocusable()
    if (!focusable.length) {
      e.preventDefault()
      modalRef.value?.focus()
      return
    }
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement as HTMLElement | null

    if (e.shiftKey) {
      if (active === first || !modalRef.value?.contains(active)) {
        e.preventDefault()
        last.focus()
      }
    } else {
      if (active === last || !modalRef.value?.contains(active)) {
        e.preventDefault()
        first.focus()
      }
    }
  }
}

watch(
  () => props.modelValue,
  async (open) => {
    if (!import.meta.client) return

    if (open) {
      document.body.style.overflow = 'hidden'
      await nextTick()
      const focusable = getFocusable()
      ;(focusable[0] ?? modalRef.value)?.focus()
    } else {
      document.body.style.overflow = ''
    }
  },
  { immediate: true },
)

onMounted(() => {
  if (!import.meta.client) return
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  if (!import.meta.client) return
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<style scoped lang="scss">
.ui-modal {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(4px);

  &__content {
    width: 100%;
    max-width: var(--container-sm);
    max-height: calc(100vh - var(--space-8));
    max-height: calc(100dvh - var(--space-8));
    display: flex;
    flex-direction: column;
    background: var(--color-bg-base);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    overflow: hidden;

    &:focus {
      outline: none;
    }

    &--sm { max-width: 480px; }
    &--md { max-width: var(--container-sm); }
    &--lg { max-width: 1000px; }
    &--xl { max-width: 1400px; }
  }

  &__header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-4) var(--space-6);
    border-bottom: 1px solid var(--color-border-default);
  }

  &__title {
    margin: 0;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
  }

  &__close {
    padding: var(--space-1);
    background: transparent;
    border: none;
    font-size: var(--font-size-2xl);
    line-height: 1;
    color: var(--color-text-muted);
    cursor: pointer;
    border-radius: var(--radius-sm);
    transition: color var(--transition-fast), background var(--transition-fast);

    &:hover {
      color: var(--color-text-primary);
      background: var(--color-bg-muted);
    }
  }

  &__body {
    padding: var(--space-6);
    overflow-y: auto;
    flex: 1;
    min-height: 0;
  }

  &__footer {
    flex-shrink: 0;
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-6);
    background: var(--color-bg-subtle);
    border-top: 1px solid var(--color-border-default);
  }
}
</style>