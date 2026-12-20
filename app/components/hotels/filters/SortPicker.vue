<script setup lang="ts">
  const sort = defineModel<HotelSearchSort>('sort', { required: true })

  const open = ref(false)

  const label = computed(() => HOTEL_SORT_OPTIONS.find((option) => option.value === sort.value)?.label ?? 'Sort')
</script>

<template>
  <UPopover v-model:open="open">
    <UButton
      icon="i-lucide-arrow-up-down"
      :label="label"
      color="neutral"
      variant="ghost"
      size="sm"
      class="h-9 cursor-pointer justify-start px-3"
      trailing-icon="i-lucide-chevron-down"
      :ui="{ base: 'text-default', leadingIcon: 'size-4 text-primary', trailingIcon: 'size-3.5 text-muted' }"
    />

    <template #content>
      <UCard class="w-64 max-w-[calc(100vw-2rem)]" :ui="{ body: 'p-4 sm:p-4' }">
        <h3 class="text-sm font-semibold text-highlighted">Sort by</h3>
        <URadioGroup v-model="sort" :items="HOTEL_SORT_OPTIONS" class="mt-3" />
      </UCard>
    </template>
  </UPopover>
</template>
