import { render, screen } from '@testing-library/react'
import i18n from 'i18next'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route } from 'react-router-dom'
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
      fetchQuantumStats: async () => ({ sphincsCapacity: '0', circulatingSupply: '100', circulationRatio: '0' }),
      fetchQuantumStatsHistory: async () => [],
    },
  },
}))

beforeEach(async () => {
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
