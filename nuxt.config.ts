// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  experimental: {
    viewTransition: true
  },

  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://cdn.jsdelivr.net', crossorigin: '' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&display=swap'
        }
      ]
    }
  },

  css: [
    '~/assets/css/main.css'
  ],

  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      nodeCompat: true
    }
  },

  // Install scripts are piped to a shell; PowerShell needs text to read one
  routeRules: {
    '/install.sh': { headers: { 'content-type': 'text/plain; charset=utf-8' } },
    '/install.ps1': { headers: { 'content-type': 'text/plain; charset=utf-8' } },
    '/privacy.html': { redirect: { to: '/privacy', statusCode: 301 } },
    '/api-docs': { redirect: { to: '/docs', statusCode: 301 } }
  },

  modules: [
    '@nuxt/eslint',
    '@nuxtjs/tailwindcss',
    '@nuxtjs/eslint-module',
    '@nuxtjs/i18n'
  ],

  i18n: {
    restructureDir: 'app',
    vueI18n: './i18n.config.ts',
    locales: ['en-US', 'ko-KR', 'zh-CN'],
    defaultLocale: 'en-US',
    strategy: 'no_prefix',
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_redirected',
      redirectOn: 'root'
    }
  },

  // Values are injected at runtime from Worker secrets/vars named NUXT_<KEY> (e.g. NUXT_JWT_SECRET)
  runtimeConfig: {
    discordClientId: '',
    discordClientSecret: '',
    discordRedirectUri: '',
    jwtSecret: '',
    adminDiscordIds: '',
    discordWebhookUrl: '',
    discordAdminWebhookUrl: '',
    discordAdminRoleId: '',
    discordModPingRoleIdAdofai: '',
    discordModPingRoleIdRhythmDoctor: '',
    discordModPingRoleIdDancingLine: '',
    discordModAllRoleIdAdofai: '',
    discordModAllRoleIdRhythmDoctor: '',
    discordModAllRoleIdDancingLine: '',
    siteUrl: 'http://localhost:3000',
    public: {}
  }
})
