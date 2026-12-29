import { render, screen } from '@testing-library/react'
import i18n from 'i18next'
import { MemoryRouter, Route } from 'react-router-dom'
import NodeMap from '../../../pages/NodeMap/Map'
import { SupportedLngs } from '../../../utils/i18n'

jest.mock('../../../pages/NodeMap/Map/util')

it.each([
  ['', '3D Globe', 'Node Geo Distribution'],
  ['zh', '3D 地球', '节点地理分布'],
  ['en', '3D Globe', 'Node Geo Distribution'],
])('links from the node map to the localized globe for locale "%s"', async (locale, name, title) => {
  const prefix = locale ? `/${locale}` : ''
  await i18n.changeLanguage(locale || 'en')
  render(
    <MemoryRouter initialEntries={[`${prefix}/nodes-map`]}>
      <Route path={`/:locale(${SupportedLngs.join('|')})?/nodes-map`}>
        <NodeMap data={[]} />
      </Route>
    </MemoryRouter>,
  )
  const link = screen.getByRole('link', { name })
  expect(link.getAttribute('href')).toBe(`${prefix}/charts/node-geo-distribution`)
  expect(link.title).toBe(title)
})
