<script setup lang="ts">
  const props = defineProps<{ rating: number }>()

  const label = computed(() => (Number.isInteger(props.rating) ? props.rating : props.rating.toFixed(1)))
</script>

<template>
  <span class="inline-flex items-center gap-1">
    <span>{{ label }}</span>
    <UIcon name="i-lucide-star" class="size-[1em] shrink-0 fill-yellow-400 text-yellow-400" />
  </span>
</template>
