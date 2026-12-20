<script setup lang="ts">
  import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

  type MapLibre = typeof import('maplibre-gl')
  type MapInstance = InstanceType<MapLibre['Map']>
  type MarkerInstance = InstanceType<MapLibre['Marker']>
  type LocatedHotel = Hotel & { latitude: number; longitude: number }

  const props = defineProps<{
    hotels: Hotel[]
    selectedId: string | null
  }>()

  const emit = defineEmits<{ select: [id: string] }>()

  const mapEl = ref<HTMLDivElement | null>(null)

  function hasCoordinates(hotel: Hotel): hotel is LocatedHotel {
    return Number.isFinite(hotel.latitude) && Number.isFinite(hotel.longitude)
  }

  const locatedHotels = computed<LocatedHotel[]>(() => props.hotels.filter(hasCoordinates))

  let maplibre: MapLibre | null = null
  let map: MapInstance | null = null
  let markers = new Map<string, { marker: MarkerInstance; element: HTMLElement }>()

  async function loadMapLibre(): Promise<MapLibre> {
    const module = await import('maplibre-gl')
    module.setWorkerUrl(workerUrl)
    return module
  }

  function markerLabel(hotel: Hotel) {
    const offer = hotelCheapestOffer(hotel)
    if (offer?.totalAmount == null) {
      return hotel.name.charAt(0).toUpperCase()
    }
    return formatUsd(offer.totalAmount)
  }

  function markerElement(hotel: Hotel): HTMLElement {
    const element = document.createElement('button')
    element.type = 'button'
    element.className = 'hotel-map-marker'
    element.dataset.hotelId = hotel.hotelId

    const label = document.createElement('span')
    label.className = 'hotel-map-marker-label'
    label.textContent = markerLabel(hotel)

    element.append(label)
    element.addEventListener('click', () => emit('select', hotel.hotelId))

    return element
  }

  function clearMarkers() {
    markers.forEach(({ marker }) => marker.remove())
    markers = new Map()
  }

  function renderMarkers() {
    if (!maplibre || !map) {
      return
    }

    clearMarkers()

    for (const hotel of locatedHotels.value) {
      const element = markerElement(hotel)
      const marker = new maplibre.Marker({ element, anchor: 'bottom' })
        .setLngLat(toLngLat(hotel.latitude, hotel.longitude))
        .addTo(map)
      markers.set(hotel.hotelId, { marker, element })
    }

    syncSelected()
    fitHotels()
  }

  function fitHotels() {
    if (!map) {
      return
    }

    const points = locatedHotels.value.map((hotel) => toLngLat(hotel.latitude, hotel.longitude))
    const bounds = boundsOfPoints(points)
    if (!bounds) {
      return
    }

    const [min, max] = bounds
    const singlePoint = min[0] === max[0] && min[1] === max[1]

    if (singlePoint) {
      map.easeTo({ center: min, zoom: 13, duration: 400 })
      return
    }

    map.fitBounds(bounds, { padding: 64, maxZoom: 14, duration: 400 })
  }

  function syncSelected() {
    markers.forEach(({ element }, id) => {
      element.classList.toggle('is-selected', id === props.selectedId)
    })
  }

  watch(locatedHotels, renderMarkers)

  watch(
    () => props.selectedId,
    () => {
      syncSelected()
    }
  )

  onMounted(async () => {
    if (!mapEl.value) {
      return
    }

    maplibre = await loadMapLibre()
    map = new maplibre.Map({
      container: mapEl.value,
      style: MAP_STYLE_URL,
      attributionControl: { compact: true }
    })
    map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'bottom-right')

    map.on('load', () => {
      renderMarkers()
    })
  })

  onBeforeUnmount(() => {
    clearMarkers()
    map?.remove()
  })
</script>

<template>
  <div ref="mapEl" class="hotel-map size-full" />
</template>

<style>
  .hotel-map {
    background: #e8eef4;
  }

  .hotel-map-marker {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4px 10px;
    border: 1px solid rgb(18 176 116 / 35%);
    border-radius: 9999px;
    background: #fff;
    box-shadow: 0 2px 6px rgb(2 6 24 / 25%);
    color: #005e33;
    font-size: 11px;
    font-weight: 700;
    line-height: 16px;
    white-space: nowrap;
    cursor: pointer;
    transform: translateY(-4px);
    transition:
      background-color 0.15s ease,
      color 0.15s ease,
      transform 0.15s ease;
  }

  .hotel-map-marker:hover {
    transform: translateY(-6px);
  }

  .hotel-map-marker.is-selected {
    background: #12b074;
    border-color: #12b074;
    color: #fff;
    transform: translateY(-8px) scale(1.08);
  }
</style>
