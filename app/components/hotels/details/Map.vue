<script setup lang="ts">
  import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

  type MapLibre = typeof import('maplibre-gl')
  type MapInstance = InstanceType<MapLibre['Map']>

  const props = defineProps<{
    latitude: number
    longitude: number
    name: string
  }>()

  const mapEl = ref<HTMLDivElement | null>(null)
  let map: MapInstance | null = null
  let observer: IntersectionObserver | null = null

  async function initMap() {
    if (map || !mapEl.value || !mapEl.value.clientWidth) {
      return
    }

    const maplibre = await import('maplibre-gl')
    maplibre.setWorkerUrl(workerUrl)

    const markerEl = document.createElement('div')
    markerEl.className =
      'flex size-9 items-center justify-center rounded-full border-2 border-primary bg-default text-sm font-bold text-primary shadow-md'

    const label = document.createElement('span')
    label.textContent = props.name.trim().charAt(0).toUpperCase() || 'H'
    markerEl.append(label)

    map = new maplibre.Map({
      container: mapEl.value,
      style: MAP_STYLE_URL,
      center: toLngLat(props.latitude, props.longitude),
      zoom: 14,
      attributionControl: { compact: true }
    })
    map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right')
    new maplibre.Marker({ element: markerEl }).setLngLat(toLngLat(props.latitude, props.longitude)).addTo(map)
  }

  onMounted(() => {
    observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) {
        return
      }
      if (map) {
        map.resize()
      } else {
        void initMap()
      }
    })
    if (mapEl.value) {
      observer.observe(mapEl.value)
    }
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    map?.remove()
  })
</script>

<template>
  <div class="relative h-full min-h-64 w-full overflow-hidden rounded-xl bg-muted">
    <div ref="mapEl" class="size-full" />
  </div>
</template>
