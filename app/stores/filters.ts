export const useFiltersStore = defineStore('filters', () => {
  const defaults = defaultFilterState()
  const hotels = ref(defaults.hotels)
  const flights = ref(defaults.flights)

  return { hotels, flights }
})
