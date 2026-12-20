import { PiniaColadaQueryHooksPlugin } from '@pinia/colada'

const QUERY_STALE_TIME_MS = 5 * 60 * 1000

export default {
  queryOptions: {
    staleTime: QUERY_STALE_TIME_MS
  },
  plugins: [
    PiniaColadaQueryHooksPlugin({
      onError(_error, entry) {
        if (!entry.meta?.errorToast) {
          return
        }
        useToast().add({
          title: 'Request failed',
          description: 'Something went wrong. Please try again.',
          color: 'error',
          icon: 'i-lucide-circle-alert'
        })
      }
    })
  ]
}
