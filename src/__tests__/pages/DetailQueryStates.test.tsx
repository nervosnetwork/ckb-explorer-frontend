import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route } from 'react-router-dom'
import '../../utils/i18n'
import { useCKBNode } from '../../hooks/useCKBNode'
import BlockDetail from '../../pages/BlockDetail'
import { defaultBlockInfo } from '../../pages/BlockDetail/state'
import Transaction from '../../pages/Transaction'
import { explorerService, useLatestBlockNumberState } from '../../services/ExplorerService'

jest.mock('../../components/RgbppBanner', () => () => null)
jest.mock('../../hooks/useCKBNode', () => ({ useCKBNode: jest.fn(() => ({ isActivated: false })) }))
jest.mock('../../services/ExplorerService', () => ({
  explorerService: {
    api: { fetchTransactionByHash: jest.fn(), fetchBlock: jest.fn(), fetchTransactionsByBlockHash: jest.fn() },
  },
  useLatestBlockNumberState: jest.fn(),
}))
jest.mock('../../pages/Transaction/TransactionComp/TransactionComp', () => ({ TransactionComp: () => null }))
jest.mock('../../hooks/browser', () => ({ ...jest.requireActual('../../hooks/browser'), useIsMobile: () => false }))
jest.mock('../../components/Card', () => ({
  ...jest.requireActual('../../components/Card'),
  HashCardHeader: ({ hash }: { hash: string }) => <span>{hash}</span>,
  CardCellsLayout: ({ cells }: { cells: (TestCell | { cell: TestCell })[] }) =>
    cells.map(item => {
      const { title, content } = 'cell' in item ? item.cell : item
      return (
        <div key={title}>
          {title}
          <span>{content}</span>
        </div>
      )
    }),
}))

type TestCell = { title: string; content: React.ReactNode }
const tip = useLatestBlockNumberState as jest.MockedFunction<typeof useLatestBlockNumberState>
const api = explorerService.api as jest.Mocked<typeof explorerService.api>
const transaction = { blockNumber: 12, blockTimestamp: 1234567890000, transactionFee: '1000' }
const block = {
  ...defaultBlockInfo,
  number: 12,
  timestamp: 1234567890000,
  blockHash: '0x123',
  length: '100',
  blockIndexInEpoch: '2',
  minerReward: '1000',
}

function openPage(path: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, cacheTime: Infinity } },
    logger: { log: jest.fn(), warn: jest.fn(), error: jest.fn() },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Route path="/transaction/:hash" component={Transaction} />
        <Route path="/block/:param" component={BlockDetail} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  jest.clearAllMocks()
  ;(useCKBNode as jest.Mock).mockReturnValue({ isActivated: false })
  tip.mockReturnValue({ isError: false })
})

it('does not label a loading or failed transaction as untracked', async () => {
  api.fetchTransactionByHash.mockRejectedValueOnce(new Error('timeout'))
  openPage('/transaction/0x123')
  expect(screen.queryByText('Untracked')).toBeNull()
  await screen.findByRole('button', { name: /retry/i })
  expect(screen.queryByText('Untracked')).toBeNull()
})

it.each<[string, number | undefined, string]>([
  ['pending', undefined, 'Pending'],
  ['', undefined, 'Untracked'],
  ['committed', undefined, '—'],
  ['committed', 12, '0 Confirmation'],
  ['committed', 14, '2 Confirmations'],
])('renders a %s transaction at tip %s as %s', async (txStatus, data, expected) => {
  tip.mockReturnValue({ data, isError: false })
  ;(api.fetchTransactionByHash as jest.Mock).mockResolvedValueOnce({ ...transaction, txStatus })
  openPage('/transaction/0x123')
  await screen.findByText(expected, { selector: '[data-status]' })
  if (data == null) expect(screen.queryByText('0 Confirmation')).toBeNull()
})

it('waits for the block before fetching transactions and does not invent block zero on failure', async () => {
  api.fetchBlock.mockRejectedValueOnce(new Error('timeout'))
  openPage('/block/12')
  expect(screen.queryByText('Block Height')).toBeNull()
  await screen.findByRole('button', { name: /retry/i })
  expect(screen.queryByText('Block Height')).toBeNull()
  expect(api.fetchTransactionsByBlockHash).not.toHaveBeenCalled()
})

it('keeps the real block on a list error and shows zero transactions only after a successful retry', async () => {
  api.fetchBlock.mockResolvedValueOnce(block)
  api.fetchTransactionsByBlockHash
    .mockRejectedValueOnce(new Error('timeout'))
    .mockResolvedValueOnce({ transactions: [], total: 0, pageSize: 10 })
  openPage('/block/12')
  const retry = await screen.findByRole('button', { name: /retry/i })
  expect(screen.getByText('0x123')).toBeTruthy()
  expect(screen.queryByText('Transactions (0)')).toBeNull()
  expect(screen.queryByText('Pending')).toBeNull()
  fireEvent.click(retry)
  await screen.findByText('Transactions (0)')
  expect(api.fetchBlock).toHaveBeenCalledTimes(1)
  expect(api.fetchTransactionsByBlockHash).toHaveBeenCalledTimes(2)
})

it.each([
  ['/block/12', 'getBlockByNumber'],
  ['/transaction/0x123', 'getTransaction'],
])('shows just one retry on %s when a connected node fails and handles a missing record', async (path, method) => {
  const load = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined)
  ;(useCKBNode as jest.Mock).mockReturnValue({ isActivated: true, nodeService: { rpc: { [method]: load } } })
  openPage(path)
  const retry = await screen.findByRole('button', { name: /retry/i })
  expect(screen.queryByText('Transactions (0)')).toBeNull()
  fireEvent.click(retry)
  await screen.findByAltText('data not found')
  expect(load).toHaveBeenCalledTimes(2)
  expect(api.fetchBlock).not.toHaveBeenCalled()
  expect(api.fetchTransactionByHash).not.toHaveBeenCalled()
})
