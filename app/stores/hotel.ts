export const useHotelStore = defineStore('hotel', () => {
  const hotels = reactive<Record<string, Hotel>>({})
  const details = reactive<Record<string, HotelDetailsResponse>>({})
  const detailsUpdatedAt = reactive<Record<string, number>>({})

  function rememberHotel(hotel: Hotel) {
    hotels[hotel.hotel_id] = hotel
  }

  function rememberDetails(hotelId: string, response: HotelDetailsResponse) {
    details[hotelId] = response
    detailsUpdatedAt[hotelId] = Date.now()
  }

  function hotelById(hotelId: string): Hotel | undefined {
    return hotels[hotelId]
  }

  function detailsById(hotelId: string): HotelDetailsResponse | undefined {
    return details[hotelId]
  }

  return {
    hotels,
    details,
    detailsUpdatedAt,
    rememberHotel,
    rememberDetails,
    hotelById,
    detailsById
  }
})
