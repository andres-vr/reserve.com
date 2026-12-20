<script setup lang="ts">
  import dayjs from 'dayjs'

  const year = dayjs().year()
</script>

<template>
  <div class="flex min-h-svh flex-col">
    <UHeader>
      <template #left>
        <NuxtLink to="/" class="focus-visible:outline-3 outline-primary/25 rounded-md p-1 -ms-1">
          <AppLogo class="h-7 shrink-0" />
        </NuxtLink>
      </template>

      <template #right />
    </UHeader>

    <UMain class="flex-1">
      <slot />
    </UMain>

    <USeparator />

    <UFooter>
      <template #left>
        <p class="text-sm text-muted">reserve.com · Find your next stay · © {{ year }}</p>
      </template>
    </UFooter>
  </div>
</template>
