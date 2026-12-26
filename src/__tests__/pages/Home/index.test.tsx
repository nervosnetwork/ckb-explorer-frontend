import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route } from 'react-router-dom'
import '../../../utils/i18n'
import { useIsMobile } from '../../../hooks'
import { useCKBNode } from '../../../hooks/useCKBNode'
import HomeRoute from '../../../pages/Home/route'
import { explorerService } from '../../../services/ExplorerService'

jest.mock('../../../hooks', () => ({
  useIsMobile: jest.fn(),
  useIsExtraLarge: () => false,
  useElementIntersecting: () => true,
  useDelayLoading: () => true,
}))
jest.mock('../../../hooks/useCKBNode', () => ({ useCKBNode: jest.fn() }))
jest.mock('../../../services/ExplorerService', () => ({
  explorerService: {
    api: {
      fetchLatestBlocks: jest.fn(),
      fetchLatestTransactions: jest.fn(),
      fetchStatisticAverageBlockTimes: jest.fn(),
      fetchStatisticHashRate: jest.fn(),
    },
  },
  useLatestBlockNumberState: () => ({ data: 42 }),
  useStatisticsState: () => ({}),
}))
jest.mock('../../../components/Header', () => ({ useShowSearchBarInHeader: jest.fn() }))
jest.mock('../../../components/Search', () => () => null)
jest.mock('../../../pages/Home/Banner', () => () => null)
jest.mock('../../../pages/Home/Banner/HalvingBanner', () => ({ HalvingBanner: () => null }))
jest.mock('../../../pages/Home/TableCard', () => ({
  BlockCardItem: () => <div>Block row</div>,
  TransactionCardItem: () => <div>Transaction row</div>,
}))
jest.mock('../../../utils/address', () => ({ encodeNewAddress: () => 'miner' }))
jest.mock('react-resize-detector', () => ({ useResizeDetector: () => ({}) }))
jest.mock('../../../pages/StatisticsChart/common', () => ({ ReactChartCore: () => null }))
jest.mock('echarts/core', () => ({ use: jest.fn() }))
jest.mock('echarts/components', () => ({}))
jest.mock('echarts/charts', () => ({}))
jest.mock('echarts/features', () => ({}))
jest.mock('echarts/renderers', () => ({}))

const api = explorerService.api as jest.Mocked<typeof explorerService.api>
const nodeService = {
  rpc: { getTip: jest.fn(), getBlockByNumber: jest.fn() },
  getConsensus: jest.fn(),
}

function renderHome() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, cacheTime: Infinity } } })
  const page = () => (
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <HomeRoute />
        <Route render={({ location }) => <output>{location.state ? 'partial page' : location.pathname}</output>} />
      </MemoryRouter>
    </QueryClientProvider>
  )
  const { rerender } = render(page())
  return () => rerender(page())
}

beforeEach(() => {
  jest.clearAllMocks()
  ;(useCKBNode as jest.Mock).mockReturnValue({ isActivated: false, nodeService })
  ;(useIsMobile as jest.Mock).mockReturnValue(true)
  ;(api.fetchLatestBlocks as jest.Mock).mockResolvedValue({ data: [{ attributes: { number: 42 } }] })
  ;(api.fetchLatestTransactions as jest.Mock).mockResolvedValue({ transactions: [{ transactionHash: '0x1' }] })
  api.fetchStatisticAverageBlockTimes.mockResolvedValue([])
  api.fetchStatisticHashRate.mockResolvedValue([])
})

it('fetches only the displayed rows and leaves full pagination to the list pages', async () => {
  renderHome()
  // Both requests start on the route's first commit, before waiting for the lazy view.
  expect(api.fetchLatestBlocks).toHaveBeenCalledWith(15)
  expect(api.fetchLatestTransactions).toHaveBeenCalledWith(15)
  await screen.findByText('Block row')
  await screen.findByText('Transaction row')
  expect(api.fetchLatestBlocks).toHaveBeenCalledTimes(1)
  expect(api.fetchLatestTransactions).toHaveBeenCalledTimes(1)
  expect(nodeService.rpc.getTip).not.toHaveBeenCalled()
  expect(nodeService.getConsensus).not.toHaveBeenCalled()

  const more = screen.getAllByText(/more/i)
  fireEvent.click(more[0])
  expect(screen.getByRole('status').textContent).toMatch(/\/block\/list$/)
  fireEvent.click(more[1])
  expect(screen.getByRole('status').textContent).toMatch(/\/transaction\/list$/)
})

it('loads both chart queries only on desktop and unmounts them when returning to mobile', async () => {
  const refresh = renderHome()
  await screen.findByText('Block row')
  expect(api.fetchStatisticAverageBlockTimes).not.toHaveBeenCalled()
  expect(api.fetchStatisticHashRate).not.toHaveBeenCalled()
  ;(useIsMobile as jest.Mock).mockReturnValue(false)
  refresh()
  await waitFor(() => expect(screen.getAllByAltText('chart no data')).toHaveLength(2))
  expect(api.fetchStatisticAverageBlockTimes).toHaveBeenCalledTimes(1)
  expect(api.fetchStatisticHashRate).toHaveBeenCalledTimes(1)
  ;(useIsMobile as jest.Mock).mockReturnValue(true)
  refresh()
  expect(screen.queryAllByAltText('chart no data')).toHaveLength(0)
  expect(screen.getByText('Transaction row')).toBeTruthy()
})

it('shares node blocks between both lists and only starts REST queries when node mode is disabled', async () => {
  ;(useCKBNode as jest.Mock).mockReturnValue({ isActivated: true, nodeService })
  nodeService.rpc.getTip.mockResolvedValue(42)
  nodeService.getConsensus.mockResolvedValue(null)
  nodeService.rpc.getBlockByNumber.mockImplementation(async (number: string) => ({
    header: { number: Number(number), timestamp: 1 },
    transactions: [{ hash: () => number, outputs: [{ lock: {} }], inputs: [], getOutputsCapacity: () => 1 }],
  }))
  const refresh = renderHome()
  await waitFor(() => expect(screen.getAllByText('Block row')).toHaveLength(15))
  expect(screen.getAllByText('Transaction row')).toHaveLength(15)
  expect(nodeService.rpc.getBlockByNumber).toHaveBeenCalledTimes(15)
  expect(api.fetchLatestBlocks).not.toHaveBeenCalled()
  expect(api.fetchLatestTransactions).not.toHaveBeenCalled()
  ;(useCKBNode as jest.Mock).mockReturnValue({ isActivated: false, nodeService })
  refresh()
  await screen.findByText('Transaction row')
  expect(api.fetchLatestBlocks).toHaveBeenCalledTimes(1)
  expect(api.fetchLatestTransactions).toHaveBeenCalledTimes(1)
})
