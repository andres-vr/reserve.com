<script setup lang="ts">
  defineProps<{ policies: HotelPolicy[] }>()
</script>

<template>
  <div class="space-y-3">
    <UCard
      v-for="(policy, index) in policies"
      :key="`${policy.name ?? 'policy'}-${index}`"
      :ui="{ body: 'p-4 sm:p-4' }"
    >
      <p v-if="policy.name" class="text-sm font-semibold text-highlighted">{{ policy.name }}</p>
      <p v-if="policy.description" class="mt-1 text-sm leading-relaxed text-muted">
        {{ stripHtml(policy.description) }}
      </p>
      <div class="mt-2 flex flex-wrap gap-2">
        <UBadge v-if="policy.childAllowed != null" color="neutral" variant="outline" size="sm">
          {{ policy.childAllowed ? 'Children allowed' : 'Children not allowed' }}
        </UBadge>
        <UBadge v-if="policy.petsAllowed != null" color="neutral" variant="outline" size="sm">
          {{ policy.petsAllowed ? 'Pets allowed' : 'Pets not allowed' }}
        </UBadge>
      </div>
    </UCard>
  </div>
</template>
