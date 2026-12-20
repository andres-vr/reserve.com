<script setup lang="ts">
  import { toggle } from 'radashi'

  withDefaults(defineProps<{ airlines: { code: string; name: string }[]; loading?: boolean }>(), {
    loading: false
  })

  const selected = defineModel<string[]>({ required: true })

  function isSelected(code: string) {
    return selected.value.includes(code)
  }

  function toggleAirline(code: string) {
    selected.value = toggle(selected.value, code)
  }
</script>

<template>
  <section v-if="loading || airlines.length" class="py-5">
    <div class="flex items-center justify-between gap-2">
      <h3 class="text-sm font-semibold text-highlighted">Airlines</h3>
      <UButton
        v-if="selected.length"
        label="Clear"
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        size="xs"
        class="cursor-pointer"
        @click="selected = []"
      />
    </div>

    <div v-if="loading" class="mt-3 flex flex-col gap-1.5">
      <USkeleton v-for="n in 4" :key="n" class="h-10 rounded-lg" />
    </div>
    <div v-else class="mt-3 flex flex-col gap-1.5">
      <button
        v-for="airline in airlines"
        :key="airline.code"
        type="button"
        class="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors"
        :class="isSelected(airline.code) ? 'border-primary bg-primary/10' : 'border-default hover:bg-elevated'"
        :title="`${airline.name} (${airline.code})`"
        :aria-pressed="isSelected(airline.code)"
        @click="toggleAirline(airline.code)"
      >
        <FlightsAirlineLogo :code="airline.code" :name="airline.name" class="size-5" />
        <span class="truncate text-xs font-medium text-highlighted">{{ airline.name }}</span>
      </button>
    </div>
  </section>
</template>
