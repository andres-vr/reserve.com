export const useSearchStore = defineStore('search', () => {
  const defaults = defaultSearchState()
  const mode = ref(defaults.mode)
  const dates = ref(defaults.dates)
  const guests = ref(defaults.guests)
  const hotels = ref(defaults.hotels)
  const flights = ref(defaults.flights)

  return { mode, dates, guests, hotels, flights }
})
