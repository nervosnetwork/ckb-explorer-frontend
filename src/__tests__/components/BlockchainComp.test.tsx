import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route } from 'react-router-dom'
import BlockchainComp from '../../components/Header/BlockchainComp'
import { cacheService } from '../../services/CacheService'
import { explorerService } from '../../services/ExplorerService'

jest.mock('../../config', () => ({ CHAIN_TYPE: 'mainnet', BASE_URL: 'explorer.test' }))
jest.mock('../../hooks/useCKBNode', () => ({ useChainName: () => 'meepo Mainnet' }))
jest.mock('../../services/ExplorerService', () => ({
  explorerService: { api: { fetchNodeVersion: jest.fn() } },
}))
jest.mock(
  '../../components/Popover',
  () =>
    ({ trigger, children }: React.PropsWithChildren<{ trigger: React.ReactNode }>) =>
      (
        <>
          {trigger}
          {children}
        </>
      ),
)

function renderNetwork() {
  const client = new QueryClient({ defaultOptions: { queries: { cacheTime: Infinity } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/zh/charts']}>
        <Route path="/:locale">
          <BlockchainComp />
        </Route>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  jest.mocked(explorerService.api.fetchNodeVersion).mockResolvedValue({ version: '0.211.0 (build)' })
})

afterEach(() => {
  cacheService.clear()
  jest.clearAllMocks()
})

it('shows the chain name and version before opening the picker and reuses the version on reload', async () => {
  const view = renderNetwork()
  const trigger = screen.getByRole('button', { name: /meepo mainnet/i })
  expect(trigger.textContent).toMatch(/meepo mainnet/i)
  await within(trigger).findByText('v0.211.0')
  view.unmount()

  renderNetwork()
  expect(within(screen.getByRole('button')).getByText('v0.211.0')).toBeTruthy()
  expect(explorerService.api.fetchNodeVersion).toHaveBeenCalledTimes(1)
})

it('preserves the locale in both network links', () => {
  renderNetwork()
  expect(screen.getByRole('link', { name: /meepo mainnet/i }).getAttribute('href')).toBe('https://explorer.test/zh/')
  expect(screen.getByRole('link', { name: /meepo testnet/i }).getAttribute('href')).toBe(
    'https://testnet.explorer.test/zh/',
  )
})
