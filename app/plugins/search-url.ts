const SEARCH_RESULTS_PATHS = ['/hotels', '/flights']

export default defineNuxtPlugin(() => {
  if (!import.meta.client) {
    return
  }

  const router = useRouter()
  const searchStore = useSearchStore()

  watch(
    [() => searchStore.$state, () => router.currentRoute.value.fullPath],
    () => {
      const { path, fullPath } = router.currentRoute.value
      const next = router.resolve(`${path}${serializeSearchQuery(searchQueryValues(searchStore.$state))}`).fullPath
      if (SEARCH_RESULTS_PATHS.includes(path) && next !== fullPath) {
        void router.replace(next)
      }
    },
    { deep: true }
  )
})
