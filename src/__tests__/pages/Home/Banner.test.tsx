import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route } from 'react-router-dom'
import i18n from 'i18next'
import Banner from '../../../pages/Home/Banner'
import { getKnowledgeSize } from '../../../pages/Home/Banner/utils'
import { explorerService } from '../../../services/ExplorerService'
import '../../../utils/i18n'

jest.mock('../../../config', () => ({ CHAIN_TYPE: 'testnet', BACKUP_NODES: ['https://testnet.invalid'] }))
jest.mock('../../../pages/Home/Banner/utils', () => ({ getKnowledgeSize: jest.fn() }))
jest.mock('../../../services/ExplorerService', () => ({
  explorerService: { api: { fetchStatisticKnowledgeSize: jest.fn() } },
}))

const initialMatchMedia = window.matchMedia
const daily = explorerService.api.fetchStatisticKnowledgeSize as jest.Mock
const tip = getKnowledgeSize as jest.Mock

function renderBanner() {
  const client = new QueryClient({ defaultOptions: { queries: { cacheTime: Infinity } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/zh']}>
        <Route path="/:locale">
          <Banner />
        </Route>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(async () => {
  jest.clearAllMocks()
  window.matchMedia = jest.fn().mockReturnValue({ matches: false, addListener: jest.fn(), removeListener: jest.fn() })
  await i18n.changeLanguage('zh')
})

afterEach(() => {
  window.matchMedia = initialMatchMedia
})

it('shows testnet knowledge size and links to its localized chart without loading history', async () => {
  tip.mockResolvedValue(1861910805.9)
  renderBanner()
  const link = await screen.findByRole('link', { name: /知识总量.*1,861,910,805 CKBytes/ })
  expect(link.getAttribute('href')).toBe('/zh/charts/knowledge-size')
  expect(tip).toHaveBeenCalledWith(['https://testnet.invalid'], expect.anything())
  expect(daily).not.toHaveBeenCalled()
})

it('dates the last daily reading if the network RPC fails', async () => {
  tip.mockRejectedValue(new Error('RPC unavailable'))
  daily.mockResolvedValue([
    { createdAtUnixtimestamp: '1798300800', knowledgeSize: 200 },
    { createdAtUnixtimestamp: '1798387200', knowledgeSize: 150 },
  ])
  renderBanner()
  const link = await screen.findByRole('link', { name: /150 CKBytes/ })
  expect(link.querySelector('time')?.textContent).toMatch(/^2026-12-\d{2}$/)
  expect(daily).toHaveBeenCalledTimes(1)
})
