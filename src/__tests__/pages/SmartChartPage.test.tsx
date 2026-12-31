import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import * as echarts from 'echarts/core'
import '../../utils/i18n'
import { ThemeContext } from '../../theme'
import { explorerService } from '../../services/ExplorerService'
import StatisticsChart from '../../pages/StatisticsChart'
import { ReactChartCore, SmartChartPage } from '../../pages/StatisticsChart/common'

jest.mock('../../hooks/browser', () => ({ ...jest.requireActual('../../hooks/browser'), useIsMobile: () => false }))
jest.mock('../../services/ExplorerService', () => ({
  explorerService: { api: { fetchStatisticAddressCount: jest.fn(), fetchStatisticTransactionCount: jest.fn() } },
}))
jest.mock('../../pages/StatisticsChart/activities/CellCount', () => {
  throw new Error('chunk unavailable')
})
jest.mock('echarts/core', () => ({ use: jest.fn(), init: jest.fn() }))
jest.mock('echarts/components', () => ({}))
jest.mock('echarts/charts', () => ({}))
jest.mock('echarts/renderers', () => ({}))

function renderChart(isThumbnail: boolean) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, cacheTime: Infinity } },
    logger: { ...console, error: jest.fn() },
  })
  const fetchData = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([])
  const toCSV = jest.fn()
  render(
    <QueryClientProvider client={client}>
      <SmartChartPage
        title="Transactions"
        isThumbnail={isThumbnail}
        fetchData={fetchData}
        getEChartOption={() => ({})}
        toCSV={toCSV}
      />
    </QueryClientProvider>,
  )
  return toCSV
}

it('shows a failed thumbnail without nesting a button in the chart link', async () => {
  renderChart(true)
  await screen.findByText('Could not load data.')
  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.queryByAltText('no data')).toBeNull()
})

it('allows retrying on the chart page and reserves no data for an empty response', async () => {
  const toCSV = renderChart(false)
  fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
  await screen.findByAltText('no data')
  expect(screen.queryByRole('status')).toBeNull()
  expect(toCSV).not.toHaveBeenCalled()
})

function mockChart() {
  const chart = { setOption: jest.fn(), resize: jest.fn(), on: jest.fn(), off: jest.fn(), dispose: jest.fn() }
  ;(echarts.init as jest.Mock).mockReturnValueOnce(chart)
  return chart
}

it('replaces click handlers and releases the chart and resize listener on unmount', () => {
  const chart = mockChart()
  const first = jest.fn()
  const second = jest.fn()
  const { rerender, unmount } = render(<ReactChartCore option={{}} onClick={first} />)
  expect(chart.on).toHaveBeenCalledWith('click', first)
  rerender(<ReactChartCore option={{}} onClick={second} />)
  expect(chart.off).toHaveBeenCalledWith('click', first)
  expect(chart.on).toHaveBeenCalledWith('click', second)
  expect(chart.setOption).toHaveBeenCalledTimes(1)
  fireEvent.resize(window)
  unmount()
  expect(chart.off).toHaveBeenCalledWith('click', second)
  expect(chart.dispose).toHaveBeenCalledTimes(1)
  fireEvent.resize(window)
  expect(chart.resize).toHaveBeenCalledTimes(1)
})

it('reapplies unchanged options and listeners to a new canvas only when the theme changes', () => {
  const light = mockChart()
  const dark = mockChart()
  const onClick = jest.fn()
  const option = { dataset: { source: [[1, 2]] } }
  const chart = (dark: boolean) => (
    <ThemeContext.Provider value={{ preference: 'system', dark, changeTheme: jest.fn() }}>
      <ReactChartCore option={option} onClick={onClick} />
    </ThemeContext.Provider>
  )
  const { rerender, unmount } = render(chart(false))
  expect(light.setOption).toHaveBeenCalledWith(option, expect.anything())

  rerender(chart(true))
  expect(light.off).toHaveBeenCalledWith('click', onClick)
  expect(light.dispose).toHaveBeenCalledTimes(1)
  expect(echarts.init).toHaveBeenLastCalledWith(expect.any(HTMLElement), 'dark')
  expect(dark.setOption).toHaveBeenCalledWith({ ...option, backgroundColor: 'transparent' }, expect.anything())
  expect(dark.on).toHaveBeenCalledWith('click', onClick)
  fireEvent.resize(window)
  expect(light.resize).not.toHaveBeenCalled()
  expect(dark.resize).toHaveBeenCalledTimes(1)
  unmount()
  expect(dark.dispose).toHaveBeenCalledTimes(1)
})

it('loads only nearby thumbnails and recreates their charts from cached data when scrolling back', async () => {
  const observers = new Map<Element, (visible: boolean) => void>()
  const original = window.IntersectionObserver
  window.IntersectionObserver = jest.fn(callback => ({
    observe: (element: Element) => observers.set(element, visible => callback([{ isIntersecting: visible }])),
    unobserve: (element: Element) => observers.delete(element),
    disconnect: jest.fn(),
  })) as unknown as typeof IntersectionObserver

  try {
    // Match the application query client's freshness window.
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } })
    const { fetchStatisticAddressCount, fetchStatisticTransactionCount } = explorerService.api
    ;(fetchStatisticAddressCount as jest.Mock).mockResolvedValue([
      { createdAtUnixtimestamp: '1700000000', addressesCount: '12' },
    ])
    const first = mockChart()
    const second = mockChart()
    const { container, unmount } = render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <StatisticsChart />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    const card = container.querySelector('a[href$="/charts/address-count"]')!.parentElement!
    const show = observers.get(card)!
    expect(fetchStatisticAddressCount).not.toHaveBeenCalled()
    act(() => show(true))
    await waitFor(() => expect(first.setOption).toHaveBeenCalled())
    expect(first.setOption.mock.calls[0][0].dataset.source).toEqual([[expect.any(String), 12]])
    act(() => show(false))
    expect(first.dispose).toHaveBeenCalledTimes(1)
    act(() => show(true))
    await waitFor(() => expect(second.setOption).toHaveBeenCalled())
    expect(fetchStatisticAddressCount).toHaveBeenCalledTimes(1)
    expect(fetchStatisticTransactionCount).not.toHaveBeenCalled()

    const brokenCard = container.querySelector('a[href$="/charts/cell-count"]')!.parentElement!
    const logError = jest.spyOn(console, 'error').mockImplementation(() => {})
    try {
      act(() => observers.get(brokenCard)!(true))
      await screen.findByText('Could not load data.')
      expect(container.contains(card)).toBe(true)
      expect(second.dispose).not.toHaveBeenCalled()
    } finally {
      logError.mockRestore()
    }
    unmount()
    expect(observers.size).toBe(0)
    expect(second.dispose).toHaveBeenCalledTimes(1)
    client.clear()
  } finally {
    window.IntersectionObserver = original
  }
})
