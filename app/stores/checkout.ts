export const useCheckoutStore = defineStore('checkout', () => {
  const defaults = (): CheckoutState => ({
    offer: null,
    picks: [],
    travelers: [],
    contact: { email: '', phone: '' },
    requestsText: ''
  })
  const initial = defaults()
  const offer = ref(initial.offer)
  const picks = ref(initial.picks)
  const travelers = ref(initial.travelers)
  const contact = ref(initial.contact)
  const requestsText = ref(initial.requestsText)

  function $reset() {
    const next = defaults()
    offer.value = next.offer
    picks.value = next.picks
    travelers.value = next.travelers
    contact.value = next.contact
    requestsText.value = next.requestsText
  }

  return { offer, picks, travelers, contact, requestsText, $reset }
})
