export const hotelDetailsQuery = defineQueryOptions((id: string) => ({
  key: ['hotels', 'details', id],
  query: () => $fetch<HotelDetailsResponse>(`/api/hotels/${encodeURIComponent(id)}`),
  meta: { errorToast: true }
}))

export function useHotelDetails(id: MaybeRefOrGetter<string>, enabled = true) {
  return useQuery(() => ({ ...hotelDetailsQuery(toValue(id)), enabled }))
}
