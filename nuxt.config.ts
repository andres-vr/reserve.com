import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineNuxtConfig } from 'nuxt/config'

type FlagIconSet = {
  width: number
  height: number
  icons: Record<string, { body: string; width?: number; height?: number }>
}

function buildFlagAssets() {
  const iconSet: FlagIconSet = JSON.parse(
    readFileSync(resolve(process.cwd(), 'node_modules/@iconify-json/flag/icons.json'), 'utf8')
  )
  const flagsDir = resolve(process.cwd(), 'public/flags')
  mkdirSync(flagsDir, { recursive: true })
  for (const [name, icon] of Object.entries(iconSet.icons)) {
    if (!name.endsWith('-4x3')) {
      continue
    }
    const width = icon.width ?? iconSet.width
    const height = icon.height ?? iconSet.height
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${icon.body}</svg>`
    const target = resolve(flagsDir, `${name}.svg`)
    if (existsSync(target) && readFileSync(target, 'utf8') === svg) {
      continue
    }
    writeFileSync(target, svg)
  }
}

buildFlagAssets()

export default defineNuxtConfig({
  modules: ['@nuxt/fonts', '@nuxt/image', '@nuxt/ui', '@pinia/colada-nuxt', '@pinia/nuxt'],

  imports: {
    dirs: ['data']
  },

  fonts: {
    families: [{ name: 'Satoshi', provider: 'local' }]
  },

  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css', 'maplibre-gl/dist/maplibre-gl.css'],

  ui: {
    colorMode: false,
    experimental: {
      componentDetection: true
    }
  },

  sourcemap: {
    server: false
  },

  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
      wrangler: {
        name: 'travel-site',
        observability: {
          enabled: true
        },
        compatibility_flags: ['nodejs_compat_populate_process_env']
      }
    },
    experimental: {
      openAPI: true
    },
    openAPI: {
      meta: {
        title: 'TravelSite API',
        description: 'TravelSite flights and hotel search API',
        version: '1.0.0'
      },
      route: '/_openapi.json'
    }
  },

  runtimeConfig: {
    jinkoApiKey: process.env.NUXT_JINKO_API_KEY || '',
    jinkoBaseUrl: process.env.NUXT_JINKO_BASE_URL || 'https://api.sandbox.gojinko.com',
    upstashRedisRestUrl: process.env.NUXT_UPSTASH_REDIS_REST_URL || '',
    upstashRedisRestToken: process.env.NUXT_UPSTASH_REDIS_REST_TOKEN || ''
  },

  routeRules: {
    '/**': {
      headers: {
        'strict-transport-security': 'max-age=63072000; includeSubDomains'
      }
    },
    '/': { prerender: true }
  },

  icon: {
    provider: 'server',
    fallbackToApi: false,
    clientBundle: {
      scan: true
    }
  },

  image: {
    provider: 'none'
  },

  compatibilityDate: '2026-06-30'
})
