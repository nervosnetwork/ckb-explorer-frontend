import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import '../../utils/i18n'
import { SmartChartPage } from '../../pages/StatisticsChart/common'

jest.mock('../../hooks/browser', () => ({ ...jest.requireActual('../../hooks/browser'), useIsMobile: () => false }))
jest.mock('echarts/core', () => ({ use: jest.fn() }))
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
