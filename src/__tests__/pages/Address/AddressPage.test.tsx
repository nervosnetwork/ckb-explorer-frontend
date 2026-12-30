import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route } from 'react-router-dom'
import '../../../utils/i18n'
import AddressPage from '../../../pages/Address/AddressPage'
import { defaultAddressInfo } from '../../../pages/Address/state'
import { explorerService } from '../../../services/ExplorerService'

jest.mock('../../../services/ExplorerService', () => ({
  explorerService: {
    api: {
      fetchAddressInfo: jest.fn(),
      fetchTransactionsByAddress: jest.fn(),
      fetchPendingTransactionsByAddress: jest.fn(),
    },
  },
}))
jest.mock('../../../hooks/browser', () => ({
  ...jest.requireActual('../../../hooks/browser'),
  useIsMobile: () => false,
}))
jest.mock('../../../hooks/useDASAccount', () => ({ useDASAccount: () => null }))
jest.mock('../../../components/RgbppBanner', () => () => null)
jest.mock('../../../components/Qrcode', () => () => null)
jest.mock('../../../pages/Address/BTCAddressComp', () => ({}))
jest.mock('../../../pages/Address/AddressComp', () => ({
  AddressOverviewCard: ({ address }: { address: { balance: string } }) => <span>Balance {address.balance}</span>,
  AddressTransactions: ({ transactions }: { transactions: unknown[] }) => <span>Rows {transactions.length}</span>,
}))

const api = explorerService.api as jest.Mocked<typeof explorerService.api>

function openAddress(path: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, cacheTime: Infinity } },
    logger: { ...console, error: jest.fn() },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Route path="/address/:address" component={AddressPage} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  jest.clearAllMocks()
})

it('renders zero balance only after the address request succeeds and shares the pending query', async () => {
  api.fetchAddressInfo
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce([{ ...defaultAddressInfo, addressHash: '0xabc' }])
  api.fetchTransactionsByAddress.mockResolvedValueOnce({ transactions: [], pageSize: 10, total: 0, totalPages: 0 })
  api.fetchPendingTransactionsByAddress.mockRejectedValueOnce({ isRequestError: true, response: { status: 404 } })
  openAddress('/address/0xabc')
  expect(screen.queryByText(/Balance/)).toBeNull()
  await screen.findByText('Rows 0')
  const retry = await screen.findByRole('button', { name: 'Retry' })
  expect(screen.queryByText(/Balance/)).toBeNull()
  fireEvent.click(retry)
  await screen.findByText('Balance 0')
  expect(api.fetchTransactionsByAddress).toHaveBeenCalledTimes(1)
  expect(api.fetchPendingTransactionsByAddress).toHaveBeenCalledTimes(1)
})

it('does not cache a failed pending request as an empty list', async () => {
  api.fetchAddressInfo.mockResolvedValueOnce([{ ...defaultAddressInfo, addressHash: '0xabc' }])
  api.fetchPendingTransactionsByAddress
    .mockRejectedValueOnce(new Error('offline'))
    .mockRejectedValueOnce({ isRequestError: true, response: { status: 404 } })
  openAddress('/address/0xabc?tx_status=pending')
  const retry = await screen.findByRole('button', { name: 'Retry' })
  expect(screen.queryByText('Rows 0')).toBeNull()
  fireEvent.click(retry)
  await screen.findByText('Rows 0')
  expect(api.fetchPendingTransactionsByAddress).toHaveBeenCalledTimes(2)
})

it('refreshes a stale pending list on tab change without duplicating the count request on mount', async () => {
  api.fetchAddressInfo.mockResolvedValueOnce([{ ...defaultAddressInfo, addressHash: '0xabc' }])
  api.fetchTransactionsByAddress.mockResolvedValueOnce({ transactions: [], pageSize: 10, total: 0, totalPages: 0 })
  api.fetchPendingTransactionsByAddress
    .mockResolvedValueOnce({ transactions: [], pageSize: 10, total: 0 })
    .mockRejectedValueOnce(new Error('offline'))
  openAddress('/address/0xabc')
  const pending = await screen.findByRole('link', { name: /pending.*\(0\)/i })
  expect(api.fetchPendingTransactionsByAddress).toHaveBeenCalledTimes(1)
  expect(pending.getAttribute('aria-current')).toBeNull()
  fireEvent.click(pending)
  expect(pending.getAttribute('aria-current')).toBe('page')
  await screen.findByText(/Refresh failed/)
  expect(api.fetchPendingTransactionsByAddress).toHaveBeenCalledTimes(2)
  expect(screen.getByText('Rows 0')).toBeTruthy()
})

it('keeps the pending address tab active when changing layout', async () => {
  api.fetchAddressInfo.mockResolvedValueOnce([{ ...defaultAddressInfo, addressHash: '0xabc' }])
  api.fetchTransactionsByAddress.mockResolvedValueOnce({ transactions: [], pageSize: 10, total: 0, totalPages: 0 })
  api.fetchPendingTransactionsByAddress.mockResolvedValueOnce({ transactions: [], pageSize: 10, total: 0 })
  openAddress('/address/0xabc?tx_status=pending')
  await screen.findByText('Rows 0')
  expect(screen.getByText('0xabc')).toBeTruthy()
  const lite = screen.getByRole('button', { name: 'Lite' })
  fireEvent.click(lite)
  expect(lite.getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('link', { name: /pending.*\(0\)/i }).getAttribute('aria-current')).toBe('page')
  fireEvent.click(screen.getByRole('button', { name: 'Professional' }))
  expect(lite.getAttribute('aria-pressed')).toBe('false')
  expect(screen.getByRole('link', { name: /pending.*\(0\)/i }).getAttribute('aria-current')).toBe('page')
})
