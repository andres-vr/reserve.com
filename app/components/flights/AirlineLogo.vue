<script setup lang="ts">
  const props = withDefaults(
    defineProps<{
      code: string
      name?: string
      variant?: 'logo' | 'lockup'
    }>(),
    { name: '', variant: 'logo' }
  )

  const failed = ref(false)
  const src = computed(() => airlineLogoUrl(props.code, props.variant))

  watch(
    () => props.code,
    () => {
      failed.value = false
    }
  )
</script>

<template>
  <span class="inline-flex shrink-0 items-center justify-center overflow-hidden">
    <img
      v-if="!failed"
      :src="src"
      :alt="name || code"
      class="size-full object-contain"
      loading="lazy"
      @error="failed = true"
    />
    <span
      v-else
      class="flex size-full items-center justify-center rounded bg-muted text-[10px] font-bold text-muted uppercase"
    >
      {{ code.slice(0, 2) }}
    </span>
  </span>
</template>
