<script setup lang="ts">
  import { toggle } from 'radashi'

  const filters = defineModel<HotelSearchFilters>({ required: true })

  const { availableChains, filtersLoading } = useHotelSearch()

  function isChainSelected(slug: string) {
    return filters.value.chains.includes(slug)
  }

  function toggleChain(slug: string) {
    filters.value = { ...filters.value, chains: toggle(filters.value.chains, slug) }
  }
</script>

<template>
  <section v-if="filtersLoading || availableChains.length" class="py-5">
    <h3 class="text-sm font-semibold text-highlighted">Chains</h3>
    <div v-if="filtersLoading" class="mt-3 grid grid-cols-2 gap-2">
      <USkeleton v-for="n in 4" :key="n" class="h-8 rounded-lg" />
    </div>
    <div v-else class="mt-3 grid grid-cols-2 gap-2">
      <button
        v-for="chain in availableChains"
        :key="chain.slug"
        type="button"
        class="flex h-8 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2 transition-colors"
        :class="isChainSelected(chain.slug) ? 'border-primary bg-primary/10' : 'border-default hover:bg-elevated'"
        :title="chain.name"
        :aria-label="chain.name"
        :aria-pressed="isChainSelected(chain.slug)"
        @click="toggleChain(chain.slug)"
      >
        <HotelsChainLogo :slug="chain.slug" :name="chain.name" class="size-4 shrink-0" />
        <span class="truncate text-[11px] text-muted">{{ chain.name }}</span>
      </button>
    </div>
  </section>
</template>
