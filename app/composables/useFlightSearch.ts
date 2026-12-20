export function useFlightSearch() {
  const request = useState<FlightSearchRequest | null>('flight-search-request', () => null)

  const legs = computed<FlightSearchLeg[]>(() => (!request.value ? [] : flightSearchLegs(request.value)))

  const query = useQuery({
    key: () => ['flights', ...legs.value.map(flightSearchKey)],
    query: () => $fetch<FlightSearchResponse>('/api/flights/search', { method: 'POST', body: request.value }),
    enabled: false,
    meta: { errorToast: true }
  })

  function search(next: FlightSearchRequest) {
    request.value = next
    return query.refetch()
  }

  function legResult(leg: FlightSearchLeg): JinkoFlightSearchResponse | null {
    return query.data.value?.[flightSearchKey(leg)] ?? null
  }

  return { request, legs, query, search, legResult }
}
