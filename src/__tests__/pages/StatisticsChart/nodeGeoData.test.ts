import { buildNodeGeoData } from '../../../pages/StatisticsChart/mining/nodeGeoData'

const peer = (longitude: number | null, latitude: number | null, city: string | null = null) => ({
  longitude,
  latitude,
  city,
})

describe('buildNodeGeoData', () => {
  it('returns an empty chart for empty or invalid inputs', () => {
    const invalid = [
      peer(null, 0),
      peer(0, null),
      peer(NaN, 30),
      peer(40, Infinity),
      peer(180.1, 1),
      peer(-180.1, 1),
      peer(1, 90.1),
      peer(1, -90.1),
    ]
    expect(buildNodeGeoData([])).toEqual({ points: [], lines: [] })
    expect(buildNodeGeoData(invalid)).toEqual({ points: [], lines: [] })
  })

  it('keeps zero coordinates, counts colocated peers and uses the first available city', () => {
    const { points, lines } = buildNodeGeoData([peer(0, 0), peer(0, 0, 'A'), peer(0, 0, 'B'), peer(null, null)])
    expect(points).toMatchObject([{ value: [0, 0], name: 'A', count: 3 }])
    expect(lines).toEqual([])
  })

  it('merges equivalent coordinates at the antimeridian and poles and skips antipodal arcs', () => {
    const { points, lines } = buildNodeGeoData([
      peer(180, 0),
      peer(-180, 0),
      peer(10, 90),
      peer(20, 90),
      peer(30, -90),
      peer(40, -90),
    ])
    expect(points).toMatchObject([
      { value: [-180, 0], count: 2 },
      { value: [0, 90], count: 2 },
      { value: [0, -90], count: 2 },
    ])
    expect(lines).toHaveLength(2)
    expect(buildNodeGeoData([peer(20, 10), peer(-160, -10)]).lines).toEqual([])
  })

  it.each([2, 4, 32, 33, 5000])('samples unique, deterministic arcs over %i locations', size => {
    const peers = Array.from({ length: size }, (_, i) => peer(i / 100, 25))
    const { points, lines } = buildNodeGeoData(peers)
    expect(points).toHaveLength(size)
    expect(lines).toHaveLength(Math.min((size * (size - 1)) / 2, 500))
    expect(lines).toEqual(buildNodeGeoData(peers).lines)
    const locations = new Set(points.map(p => p.value.join(',')))
    const pairs = lines.map(([a, b]) => [a.join(','), b.join(',')].sort())
    expect(pairs.every(([a, b]) => a !== b && locations.has(a) && locations.has(b))).toBe(true)
    expect(new Set(pairs.map(pair => pair.join('|'))).size).toBe(lines.length)
  })
})
