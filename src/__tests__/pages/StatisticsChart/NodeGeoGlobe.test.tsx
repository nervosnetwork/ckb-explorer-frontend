import { render, screen } from '@testing-library/react'
import i18n from 'i18next'
import { MemoryRouter, Route } from 'react-router-dom'
import Footer from '../../../components/Footer'
import NodeGeoGlobe from '../../../pages/StatisticsChart/mining/NodeGeoGlobe'
import { SupportedLngs } from '../../../utils/i18n'

jest.mock('../../../components/SubmitTokenInfo', () => ({ SubmitTokenInfo: () => null }))
jest.mock('echarts-gl/lib/component/globe', () => ({}))
jest.mock('echarts-gl/lib/chart/lines3D', () => ({}))
jest.mock('echarts-gl/lib/chart/scatter3D', () => ({}))
jest.mock('echarts/components', () => ({}))
jest.mock('echarts/renderers', () => ({}))
jest.mock('echarts/core', () => ({
  use: jest.fn(),
  getInstanceByDom: jest.fn(),
  init: (element: HTMLElement) => {
    element.appendChild(element.ownerDocument.createElement('canvas'))
    return { setOption: jest.fn() }
  },
}))

const originalMatchMedia = window.matchMedia
beforeEach(() => {
  window.matchMedia = jest.fn().mockReturnValue({ matches: false })
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as WebGLRenderingContext)
})
afterEach(() => {
  window.matchMedia = originalMatchMedia
  jest.restoreAllMocks()
})

async function renderGlobe(prefix = '') {
  await i18n.changeLanguage(prefix === '/zh' ? 'zh' : 'en')
  return render(
    <MemoryRouter initialEntries={[`${prefix}/charts/node-geo-distribution`]}>
      <Route path={`/:locale(${SupportedLngs.join('|')})?`}>
        <NodeGeoGlobe data={{ points: [], lines: [], total: 0 }} color="#00CC9B" />
        <Footer />
      </Route>
    </MemoryRouter>,
  )
}

it.each([
  ['', '2D Map', 'Network'],
  ['/en', '2D Map', 'Network'],
  ['/zh', '2D 地图', '网络'],
])('preserves the Explorer locale on map and footer links for "%s"', async (prefix, label, footer) => {
  await renderGlobe(prefix)
  expect(screen.getByRole('link', { name: label }).getAttribute('href')).toBe(`${prefix}/nodes-map`)
  expect(screen.getByRole('link', { name: footer }).getAttribute('href')).toBe(`${prefix}/charts/node-geo-distribution`)
})

it.each(['wheel', 'mousewheel'])('reserves unmodified %s events for page scrolling', async type => {
  const { container, unmount } = await renderGlobe()
  const canvas = container.querySelector('canvas')!
  const zoom = jest.fn()
  canvas.addEventListener(type, zoom)
  const wheel = (options: WheelEventInit = {}) =>
    canvas.dispatchEvent(new WheelEvent(type, { bubbles: true, cancelable: true, deltaY: 50, ...options }))

  expect(wheel()).toBe(true)
  expect(zoom).not.toHaveBeenCalled()
  expect(wheel({ ctrlKey: true })).toBe(false)
  expect(wheel({ metaKey: true })).toBe(false)
  expect(zoom).toHaveBeenCalledTimes(2)

  unmount()
  expect(wheel({ ctrlKey: true })).toBe(true)
})
