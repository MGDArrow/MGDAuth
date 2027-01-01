<script setup lang="ts">
definePageMeta({ middleware: 'guest' })
</script>

<template>
  <div class="login-page">
    <AuthLoginForm />
  </div>
</template>

<style scoped lang="scss">
.login-page {
  display: flex;
  justify-content: center;
  padding: var(--space-8) 0;
}
</style>