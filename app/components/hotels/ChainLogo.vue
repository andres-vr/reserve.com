<script setup lang="ts">
  const props = defineProps<{ name?: string; slug?: string }>()

  const logo = computed(() => {
    if (props.slug) {
      return `/logos/${props.slug}.png`
    }
    return props.name ? hotelChainLogo(props.name) : null
  })
</script>

<template>
  <img
    v-if="logo"
    :src="logo"
    :alt="name ?? slug ?? ''"
    :title="name ?? undefined"
    class="shrink-0 object-contain"
    loading="lazy"
  />
</template>
