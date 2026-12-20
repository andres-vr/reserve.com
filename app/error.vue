<script setup lang="ts">
  import type { NuxtError } from '#app'

  defineProps<{
    error: NuxtError
  }>()

  const handleError = () => clearError({ redirect: '/' })
</script>

<template>
  <UApp>
    <UMain>
      <UContainer class="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
        <p class="text-7xl font-bold text-primary">
          {{ error.statusCode }}
        </p>

        <p class="text-xl text-muted">
          {{ error.statusMessage }}
        </p>

        <UButton label="Go home" color="primary" @click="handleError" />
      </UContainer>
    </UMain>
  </UApp>
</template>
