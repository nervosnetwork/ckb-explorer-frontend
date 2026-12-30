import { fireEvent, render, screen } from '@testing-library/react'
import i18n from 'i18next'
import { MemoryRouter, Route } from 'react-router-dom'
import HeaderMenus, { MoreMenu } from '../../components/Header/MenusComp'
import { SupportedLngs } from '../../utils/i18n'

jest.mock('../../config', () => ({ CHAIN_TYPE: 'mainnet' }))
jest.mock('../../hooks/useCKBNode', () => ({ useCKBNode: () => ({ isActivated: false }) }))
jest.mock('../../components/Header/CKBNodeComp/CKBNodeModal', () => ({ CKBNodeModal: () => null }))
// Keep the submenu visible so the trigger and its links can be checked together.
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

async function renderMenus(path: string, isMobile = false) {
  await i18n.changeLanguage(path.startsWith('/zh') ? 'zh' : 'en')
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Route path={`/:locale(${SupportedLngs.join('|')})?`}>
        <HeaderMenus isMobile={isMobile} />
        <MoreMenu isMobile={isMobile} />
      </Route>
    </MemoryRouter>,
  )
}

it('moves the current page from Home to DAO to Nodes Map on navigation', async () => {
  const { container } = await renderMenus('/')
  const expectCurrent = (name: string) => {
    expect(Array.from(container.querySelectorAll('[aria-current]'))).toEqual([screen.getByRole('link', { name })])
  }
  expectCurrent('Home')
  fireEvent.click(screen.getByRole('link', { name: 'Nervos DAO' }))
  expectCurrent('Nervos DAO')
  fireEvent.click(screen.getByRole('link', { name: 'Nodes Map' }))
  expectCurrent('Nodes Map')
})

it.each([
  ['/zh', '/zh/', 'page'],
  ['/en/', '/en/', 'page'],
  ['/nervosdao/?tab=depositors#top', '/nervosdao', 'page'],
  ['/en/nervosdao/transaction/export', '/en/nervosdao', 'location'],
  ['/zh/charts/node-geo-distribution', '/zh/charts', 'location'],
  ['/nodes-map/find-node', '/nodes-map', 'location'],
  ['/fee-rate-tracker', '/fee-rate-tracker', 'page'],
  ['/rgbpp/transaction/list', '/rgbpp/transaction/list', 'page'],
])('identifies the current section on direct entry to %s', async (path, href, expected) => {
  const { container } = await renderMenus(path)
  const current = container.querySelectorAll('[aria-current]')
  expect(current).toHaveLength(1)
  expect(current[0].getAttribute('href')).toBe(href)
  expect(current[0].getAttribute('aria-current')).toBe(expected)
})

it.each(['/block/list', '/nodes-map-other', '/charts-old'])('leaves unrelated routes unselected on %s', async path => {
  const { container } = await renderMenus(path)
  expect(container.querySelector('[aria-current]')).toBeNull()
})

it.each([
  ['/udts', 'Tokens', '/udts'],
  ['/zh/xudt/0xabc', '代币', '/zh/xudts'],
  ['/en/sudt/0xabc', 'Tokens', '/en/tokens'],
  ['/inscription/0xabc', 'Tokens', '/inscriptions'],
  ['/dob-info/collection/42', 'Tokens', '/nft-collections'],
  ['/tools/hasher', 'More', '/tools/address-conversion'],
])('marks the parent and the matching submenu link on %s', async (path, parent, href) => {
  const { container } = await renderMenus(path)
  expect(screen.getByLabelText(parent).getAttribute('aria-current')).toBe('location')
  const links = container.querySelectorAll('a[href][aria-current]')
  expect(links).toHaveLength(1)
  expect(links[0].getAttribute('href')).toBe(href)
})

it.each([false, true])('hides the quantum link on mainnet (mobile %s)', async isMobile => {
  const { container } = await renderMenus('/zh/quantum', isMobile)
  expect(container.querySelector('a[href="/zh/nodes-map"]')).toBeTruthy()
  expect(screen.queryByRole('link', { name: i18n.t('navbar.quantum') })).toBeNull()
  expect(container.querySelector('[aria-current]')).toBeNull()
})

it('also follows navigation in the mobile menu', async () => {
  const { container } = await renderMenus('/zh/nodes-map', true)
  expect(screen.getByText('节点地图').getAttribute('aria-current')).toBe('page')
  fireEvent.click(screen.getByText('xUDT'))
  expect(screen.getByText('节点地图').hasAttribute('aria-current')).toBe(false)
  expect(screen.getByText('代币').getAttribute('aria-current')).toBe('location')
  expect(container.querySelector('a[aria-current]')?.getAttribute('href')).toBe('/zh/xudts')
})

it.each(['/charts', '/zh/charts'])('shows localized desktop labels alongside their icons at %s', async path => {
  await renderMenus(path)
  const labels = [
    ['link', 'navbar.home'],
    ['link', 'navbar.nervos_dao'],
    ['link', 'navbar.charts'],
    ['button', 'navbar.tokens'],
    ['link', 'navbar.rgbpp'],
    ['link', 'navbar.fee_rate'],
    ['link', 'navbar.nodes_map'],
    ['button', 'navbar.more'],
  ]
  for (const [role, key] of labels) {
    const name = i18n.t(key)
    const control = screen.getByRole(role, { name })
    expect(control.querySelector('svg')).not.toBeNull()
    expect(control.textContent).toContain(name)
  }
})

it('offers native buttons for the desktop menus and settings', async () => {
  await renderMenus('/')
  for (const name of ['Tokens', 'More', 'Node']) {
    expect(screen.getByRole('button', { name }).getAttribute('type')).toBe('button')
  }
})

it.each([false, true])(
  'places the inline theme picker above language at the end of More (mobile: %s)',
  async isMobile => {
    await renderMenus('/', isMobile)
    const picker = screen.getByRole('group', { name: 'Appearance' })
    const language = screen.getByRole('link', { name: 'Language 中文' })
    expect(picker.previousElementSibling).toBe(screen.getByRole('button', { name: 'Node' }))
    expect(picker.nextElementSibling).toBe(language)
    expect(language.nextElementSibling).toBeNull()
    expect(screen.getByRole('button', { name: 'System' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.queryByRole('button', { name: 'Appearance' })).toBeNull()
  },
)

it('switches languages directly from the mobile menu and updates the tools link', async () => {
  await renderMenus('/zh/', true)
  const tools = screen.getByRole('link', { name: '工具箱' })
  expect(tools.getAttribute('href')).toBe('/zh/tools/address-conversion')
  fireEvent.click(screen.getByRole('link', { name: '语言 English' }))
  expect(tools.getAttribute('href')).toBe('/en/tools/address-conversion')
  expect(screen.queryByRole('dialog')).toBeNull()
})

it.each([
  ['/', '中文', '/zh/'],
  ['/zh', 'English', '/en/'],
  ['/en?tab=blocks#latest', '中文', '/zh/?tab=blocks#latest'],
  ['/zh/transaction/0xabc?view=lite#inputs', 'English', '/en/transaction/0xabc?view=lite#inputs'],
  ['/charts?type=foo%2Fbar&page=2#activities', '中文', '/zh/charts?type=foo%2Fbar&page=2#activities'],
])('links directly to the other language on %s without losing the query or anchor', async (path, label, href) => {
  await renderMenus(path)
  const link = screen.getByRole('link', { name: `${i18n.t('navbar.language')} ${label}` })
  expect(link.getAttribute('href')).toBe(href)
  expect(link.getAttribute('hreflang')).toBe(href.slice(1, 3))
})
