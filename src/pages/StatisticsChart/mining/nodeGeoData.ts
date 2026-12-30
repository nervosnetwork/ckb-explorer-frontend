type GeoPeer = {
  longitude: number | null
  latitude: number | null
  city: string | null
}

type Coordinates = [longitude: number, latitude: number]
export type GeoPoint = { value: Coordinates; name: string; count: number; symbolSize: number }
type Line = [Coordinates, Coordinates]
export type NodeGeoData = { points: GeoPoint[]; lines: Line[] }

export const MAX_GEO_LINES = 500

// Decorative arcs only. Sample the triangular list of pairs directly instead of
// allocating it. Pair indices 0, 1, 2, 3, ... represent (0,1), (0,2), (1,2), (0,3), ...
function sampleLines(points: GeoPoint[]): Line[] {
  const pairs = (points.length * (points.length - 1)) / 2
  const limit = Math.min(pairs, MAX_GEO_LINES)
  const lines: Line[] = []
  for (let i = 0; i < limit; i++) {
    const index = Math.floor(((i + 0.5) * pairs) / limit)
    const end = Math.floor((1 + Math.sqrt(1 + 8 * index)) / 2)
    const start = index - (end * (end - 1)) / 2
    const a = points[start].value
    const b = points[end].value
    // The globe's Bezier control points are undefined for antipodes.
    if (Math.abs(Math.abs(a[0] - b[0]) - 180) < 0.0001 && Math.abs(a[1] + b[1]) < 0.0001) continue
    if (Math.abs(a[1] - b[1]) === 180) continue
    lines.push([a, b])
  }
  return lines
}

export function buildNodeGeoData(peers: readonly GeoPeer[]): NodeGeoData {
  const locations = new Map<string, GeoPoint>()
  for (const { longitude, latitude, city } of peers) {
    if (
      longitude == null ||
      latitude == null ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(latitude) ||
      Math.abs(longitude) > 180 ||
      Math.abs(latitude) > 90
    ) {
      continue
    }

    // The poles and antimeridian can have multiple representations.
    const wrapped = longitude === 180 ? -180 : longitude
    const lng = Math.abs(latitude) === 90 ? 0 : wrapped
    const key = `${lng},${latitude}`
    const point = locations.get(key)
    if (point) {
      point.count++
      if (!point.name && city) point.name = city
    } else {
      locations.set(key, { value: [lng, latitude], name: city || '', count: 1, symbolSize: 0 })
    }
  }
  const points = Array.from(locations.values())
  for (const point of points) {
    point.symbolSize = Math.min(19, 5 + 3 * Math.log2(point.count))
  }
  return { points, lines: sampleLines(points) }
}
