<script setup lang="ts">
  useHead({
    meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    link: [
      { rel: 'icon', href: '/favicon.ico', type: 'image/x-icon' },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }
    ],
    htmlAttrs: {
      lang: 'en'
    }
  })

  const title = 'reserve.com — Hotel search'
  const description = 'Search millions of hotels and stays around the world.'

  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogType: 'website',
    twitterCard: 'summary'
  })
</script>

<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
