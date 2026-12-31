import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import i18n from 'i18next'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route } from 'react-router-dom'
import { scriptToAddress } from '@nervosnetwork/ckb-sdk-utils'
import { explorerService } from '../../services/ExplorerService'
import Menus from '../../components/Header/MenusComp'
import Routes from '../../routes'
import { initI18n } from '../../utils/i18n'

jest.mock('../../config', () => ({ CHAIN_TYPE: 'testnet' }))
jest.mock('../../components/Header', () => () => null)
jest.mock('../../components/Footer', () => () => null)
jest.mock('../../components/KBar', () => () => null)
jest.mock('../../pages/RGBPP/TransactionList', () => () => null)
jest.mock('../../pages/404', () => () => <div>404</div>)
jest.mock('../../components/Popover', () => () => null)
jest.mock('../../services/ExplorerService', () => ({
  explorerService: {
    api: {
      fetchQuantumStats: jest.fn(),
      fetchQuantumStatsHistory: jest.fn(),
      fetchQuantumStatsAddress: jest.fn(),
    },
  },
}))

const stats = {
  network: 'testnet' as const,
  blockNumber: 123,
  updatedAt: '2026-12-20T00:00:00Z',
  sphincsCapacity: '50000000000',
  sphincsDaoCapacity: '25000000000',
  sphincsLiveCellsCount: 2,
  sphincsAddressesCount: 1,
  circulatingSupply: '100000000000',
  circulationRatio: '0.5',
}
const api = jest.mocked(explorerService.api)
const script = {
  codeHash: '0x147ecbb5c5127d982ee1362d2c2bb4267803da2eb006d150e88af6caaa0a7eaf',
  hashType: 'data2' as const,
  args: `0x${'12'.repeat(32)}`,
}
const address = scriptToAddress(script, false)
const match = { ...script, address, quantumResistant: true, balance: '500', liveCellsCount: 1, daoDeposit: '0' }

beforeEach(async () => {
  jest.clearAllMocks()
  api.fetchQuantumStats.mockResolvedValue(stats)
  api.fetchQuantumStatsHistory.mockResolvedValue([])
  await initI18n()
})

test.each([false, true])('testnet includes the quantum page and faucet in the menu (mobile %s)', isMobile => {
  const { container } = render(
    <MemoryRouter initialEntries={['/zh/quantum']}>
      <Route path="/:locale">
        <Menus isMobile={isMobile} />
      </Route>
    </MemoryRouter>,
  )

  expect(container.querySelector('a[href="/zh/nodes-map"]')).toBeTruthy()
  expect(container.querySelectorAll('a[aria-current]')).toHaveLength(1)
  expect(container.querySelector('a[href="/zh/quantum"]')?.getAttribute('aria-current')).toBe('page')
  expect(container.querySelector('a[href="https://faucet.nervos.org/"]')).toBeTruthy()
})

test.each(['zh', 'en'])('the %s testnet route renders testnet address and deployment information', async locale => {
  window.history.replaceState({}, '', `/${locale}/quantum`)
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <Routes />
    </QueryClientProvider>,
  )

  expect(await screen.findByText(String(i18n.t('quantum.no_history')))).toBeTruthy()
  expect(screen.getByPlaceholderText(/ckt1/)).toBeTruthy()
  expect(container.querySelector('a[href$="quantum-resistant-lock-script#testnet"]')).toBeTruthy()
  expect(container.textContent).toContain(locale === 'zh' ? '测试网' : 'testnet')
  expect(container.textContent).not.toMatch(/主网|mainnet/i)
})

function renderPage() {
  window.history.replaceState({}, '', '/en/quantum')
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
    logger: { log: jest.fn(), warn: jest.fn(), error: jest.fn() },
  })
  return render(
    <QueryClientProvider client={client}>
      <Routes />
    </QueryClientProvider>,
  )
}

async function submit(value: string) {
  await screen.findByText(String(i18n.t('quantum.no_history')))
  const field = screen.getByPlaceholderText(/ckt1/)
  fireEvent.change(field, { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: 'Check' }))
}

test.each([scriptToAddress(script, true), `${address}.json`, 'ckt1invalid'])(
  'rejects invalid or wrong-network address %s before requesting a lookup',
  async value => {
    renderPage()
    await submit(value)
    expect((await screen.findByRole('alert')).textContent).toMatch(/valid ckt1/)
    expect(api.fetchQuantumStatsAddress).not.toHaveBeenCalled()
  },
)

test.each([{ address: scriptToAddress(script, true) }, { args: '0x01' }, { codeHash: '0x01' }])(
  'discards a response with a mismatched address or script %o',
  async changes => {
    api.fetchQuantumStatsAddress.mockResolvedValueOnce({ ...match, ...changes })
    renderPage()
    await submit(address)
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByText(script.codeHash)).toBeNull()
  },
)

test('displays a valid non-matching result', async () => {
  api.fetchQuantumStatsAddress.mockResolvedValueOnce({ ...match, quantumResistant: false })
  renderPage()
  await submit(address)
  expect(await screen.findByText('Does not use the tracked SPHINCS+ lock')).toBeTruthy()
})

test('a failed repeat lookup hides the previous match', async () => {
  api.fetchQuantumStatsAddress.mockResolvedValueOnce(match).mockRejectedValueOnce(new Error('offline'))
  renderPage()
  await submit(address)
  expect(await screen.findByText('Matches the tracked SPHINCS+ lock')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Check' }))
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.queryByText(script.codeHash)).toBeNull()
})

test('hides results from a different network', async () => {
  api.fetchQuantumStats.mockResolvedValueOnce({ ...stats, network: 'mainnet' })
  renderPage()
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.queryByText('#123')).toBeNull()
  expect(screen.queryByPlaceholderText(/ckt1/)).toBeNull()
  expect(api.fetchQuantumStatsHistory).not.toHaveBeenCalled()
})

test.each([{ updatedAt: '' }, { sphincsDaoCapacity: '75000000000' }, { circulationRatio: 'NaN' }])(
  'rejects inconsistent statistics %o',
  async changes => {
    api.fetchQuantumStats.mockResolvedValueOnce({ ...stats, ...changes })
    const { container } = renderPage()
    expect(await screen.findByRole('alert')).toBeTruthy()
    await screen.findByText(String(i18n.t('quantum.no_history')))
    expect(container.textContent).not.toMatch(/Invalid Date|NaN|150%/)
  },
)

test('rejects invalid history instead of plotting misleading data', async () => {
  api.fetchQuantumStatsHistory.mockResolvedValueOnce([
    { ...stats, statDate: '2026-12-19', circulationRatio: '-1' },
    { ...stats, statDate: '2026-12-20' },
  ])
  renderPage()
  expect(await screen.findByRole('button', { name: /Could not load data/ })).toBeTruthy()
  expect(screen.queryByRole('slider')).toBeNull()
})

test('zero-width mouse movement leaves the latest day selected', async () => {
  api.fetchQuantumStatsHistory.mockResolvedValueOnce([
    { ...stats, statDate: '2026-12-19' },
    { ...stats, statDate: '2026-12-20' },
  ])
  renderPage()
  const slider = await screen.findByRole('slider')
  const event = createEvent.pointerMove(slider)
  Object.defineProperties(event, { clientX: { value: 0 }, pointerType: { value: 'mouse' } })
  fireEvent(slider, event)
  expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toContain('2026-12-20')
})
