export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  css: ['~/assets/variables.css', '~/assets/global.scss'],

  // Явный выбор runtime. Переопределяется через NITRO_PRESET в .env
  nitro: {
    preset: process.env.NITRO_PRESET || 'node-server',
  },

  runtimeConfig: {
    public: {
      authServerUrl: 'http://localhost:3000',
    },
  },

  vite: {
    optimizeDeps: {
      include: ['@simplewebauthn/browser'],
    },
  },
})