<script setup lang="ts">
  defineProps<{
    hotels: Hotel[]
  }>()

  const emit = defineEmits<{ select: [hotel: Hotel]; prefetch: [hotel: Hotel] }>()
</script>

<template>
  <div class="grid grid-cols-1 gap-3">
    <HotelsCard
      v-for="hotel in hotels"
      :key="hotel.hotelId"
      :hotel="hotel"
      @select="emit('select', hotel)"
      @prefetch="emit('prefetch', hotel)"
    />
  </div>
</template>
