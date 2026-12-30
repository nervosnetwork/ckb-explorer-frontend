import '../../../pages/NodeMap/Map/util'

it('includes the Leaflet plugins in the map route without CDN scripts', () => {
  expect(window.L.map).toEqual(expect.any(Function))
  expect(window.L.heatLayer).toEqual(expect.any(Function))
  expect(window.L.control.fullscreen).toEqual(expect.any(Function))
})
