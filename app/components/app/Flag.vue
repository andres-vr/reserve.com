<script setup lang="ts">
  const props = defineProps<{ code: string }>()

  const src = computed(() => `/flags/${props.code.toLowerCase()}-4x3.svg`)
</script>

<template>
  <img :src="src" alt="" width="16" height="12" class="flag-icon" />
</template>
