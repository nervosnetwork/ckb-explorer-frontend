import { act, fireEvent, render, screen } from '@testing-library/react'
import i18n from 'i18next'
import { MemoryRouter, Route } from 'react-router-dom'
import Footer from '../../../components/Footer'
import NodeGeoGlobe from '../../../pages/StatisticsChart/mining/NodeGeoGlobe'
import { SupportedLngs } from '../../../utils/i18n'

const mockSetOption = jest.fn()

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
    return { setOption: mockSetOption }
  },
}))

beforeEach(() => {
  mockSetOption.mockClear()
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as WebGLRenderingContext)
})
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

async function renderGlobe(prefix = '') {
  await i18n.changeLanguage(prefix === '/zh' ? 'zh' : 'en')
  return render(
    <MemoryRouter initialEntries={[`${prefix}/charts/node-geo-distribution`]}>
      <Route path={`/:locale(${SupportedLngs.join('|')})?`}>
        <NodeGeoGlobe
          data={{
            points: [],
            lines: [
              [
                [0, 0],
                [10, 20],
              ],
            ],
            total: 2,
          }}
          color="#00CC9B"
        />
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

it('starts globe rotation and arcs on load and lets the user pause and resume both', async () => {
  await renderGlobe()
  const expectAnimation = (enabled: boolean) => {
    const [option] = mockSetOption.mock.calls[mockSetOption.mock.calls.length - 1]
    expect(option.globe.viewControl.autoRotate).toBe(enabled)
    expect(option.series[0].effect.show).toBe(enabled)
  }
  expectAnimation(true)
  fireEvent.click(screen.getByRole('button', { name: 'Pause animation' }))
  expectAnimation(false)
  fireEvent.click(screen.getByRole('button', { name: 'Play animation' }))
  expectAnimation(true)
})

it.each([-50, 50])('shows the zoom shortcut once on the first vertical scroll (%i)', async deltaY => {
  jest.useFakeTimers()
  const { container } = await renderGlobe('/zh')
  const canvas = container.querySelector('canvas')!
  fireEvent.wheel(canvas, { deltaX: 10 })
  expect(screen.queryByRole('status')).toBeNull()
  fireEvent.wheel(canvas, { deltaY })
  expect(screen.getByRole('status').textContent).toContain('按住 Ctrl 或 ⌘ Cmd')
  act(() => {
    jest.advanceTimersByTime(3000)
  })
  expect(screen.queryByRole('status')).toBeNull()
  fireEvent.wheel(canvas, { deltaY: -deltaY })
  expect(screen.queryByRole('status')).toBeNull()
  expect(mockSetOption).toHaveBeenCalledTimes(1)
})

it.each(['wheel', 'mousewheel'])('reserves unmodified %s events for page scrolling', async type => {
  const { container, unmount } = await renderGlobe()
  const canvas = container.querySelector('canvas')!
  const zoom = jest.fn()
  canvas.addEventListener(type, zoom)
  const wheel = (options: WheelEventInit = {}) =>
    fireEvent(canvas, new WheelEvent(type, { bubbles: true, cancelable: true, deltaY: 50, ...options }))

  expect(wheel({ metaKey: true })).toBe(false)
  expect(screen.queryByRole('status')).toBeNull()
  zoom.mockClear()
  expect(wheel()).toBe(true)
  expect(screen.getByRole('status').textContent).toContain('Hold Ctrl or ⌘ Cmd')
  expect(zoom).not.toHaveBeenCalled()
  expect(wheel({ ctrlKey: true })).toBe(false)
  expect(screen.queryByRole('status')).toBeNull()
  expect(wheel({ metaKey: true })).toBe(false)
  expect(zoom).toHaveBeenCalledTimes(2)

  unmount()
  expect(wheel({ ctrlKey: true })).toBe(true)
})
