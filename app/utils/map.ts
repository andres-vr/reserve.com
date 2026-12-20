export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'

export type MapLngLat = [number, number]

export function toLngLat(lat: number, lng: number): MapLngLat {
  return [lng, lat]
}

export function boundsOfPoints(points: MapLngLat[]): [MapLngLat, MapLngLat] | null {
  if (!points.length) {
    return null
  }

  const lngs = points.map(([lng]) => lng)
  const lats = points.map(([, lat]) => lat)

  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)]
  ]
}
