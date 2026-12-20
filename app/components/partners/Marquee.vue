<template>
  <section class="flex flex-col items-center gap-4">
    <p class="text-sm font-medium text-muted">Our partners include:</p>

    <UMarquee pause-on-hover class="w-full" :ui="{ root: '[--duration:40s] [--gap:--spacing(12)]' }">
      <img
        v-for="partner in partners"
        :key="partner.slug"
        :src="hotelChainPartnerLogo(partner.slug)"
        :alt="partner.name"
        :title="partner.name"
        class="h-12 w-auto max-w-36 shrink-0 object-contain"
        loading="lazy"
      />
    </UMarquee>
  </section>
</template>
