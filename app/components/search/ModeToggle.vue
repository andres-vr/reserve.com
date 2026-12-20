<script setup lang="ts">
  const searchStore = useSearchStore()

  const modeOptions = [
    { label: 'Stays', value: 'hotels', icon: 'i-lucide-bed-double' },
    { label: 'Flights', value: 'flights', icon: 'i-lucide-plane' }
  ] as const

  function selectMode(value: SearchMode) {
    if (searchStore.mode === value) {
      return
    }
    searchStore.mode = value
    searchStore.guests = { ...DEFAULT_GUESTS[value] }
  }
</script>

<template>
  <div class="flex items-center gap-1 rounded-full border border-default bg-default/95 p-1 shadow-sm backdrop-blur">
    <UButton
      v-for="option in modeOptions"
      :key="option.value"
      :label="option.label"
      :icon="option.icon"
      size="sm"
      :color="searchStore.mode === option.value ? 'primary' : 'neutral'"
      :variant="searchStore.mode === option.value ? 'soft' : 'ghost'"
      class="cursor-pointer rounded-full px-4"
      @click="selectMode(option.value)"
    />
  </div>
</template>
