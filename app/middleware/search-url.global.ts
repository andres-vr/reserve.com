export default defineNuxtRouteMiddleware((to) => {
  if (!SEARCH_QUERY_KEYS.some((key) => key in to.query)) {
    return
  }

  const searchStore = useSearchStore()
  const query = loadSearchQuery(to.query)
  if (serializeSearchQuery(query) !== serializeSearchQuery(searchQueryValues(searchStore.$state))) {
    searchStore.$state = searchStateFromQuery(query)
  }
})
