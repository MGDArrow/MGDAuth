<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="MGD Auth"
  >
    <defs>
      <linearGradient id="mgd-logo-grad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop stop-color="#00dc82" />
        <stop offset="1" stop-color="#00a35c" />
      </linearGradient>
    </defs>
    <path
      d="M16 2.5L4 8v8.5c0 6.7 4.7 12.1 12 13 7.3-.9 12-6.3 12-13V8L16 2.5z"
      fill="url(#mgd-logo-grad)"
    />
    <path
      d="M11 16.2l3.4 3.4L21 13.2"
      stroke="#0c0c0e"
      stroke-width="2.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 28 })
</script>