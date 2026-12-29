import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import HomeChart from './HomeChart'

jest.mock('../../hooks', () => ({ useIsExtraLarge: () => false }))
jest.mock('react-resize-detector', () => ({ useResizeDetector: () => ({ width: 339 }) }))
jest.mock('../../components/Link', () => ({ Link: jest.requireActual('react-router-dom').Link }))

function renderChart(values: number[]) {
  const points = values.map((value, i) => ({ value, timestamp: 1700000000 + 86400 * i }))
  return render(
    <MemoryRouter>
      <HomeChart
        title="Hash Rate (H/s)"
        to="/charts/hash-rate"
        points={points}
        formatValue={String}
        query={{ isError: false, isLoading: false, refetch: jest.fn() }}
      />
    </MemoryRouter>,
  )
}

it('keeps the detail link and draws a flat series without invalid coordinates', () => {
  renderChart([10, 10, 10])
  const link = screen.getByRole('link', { name: 'Hash Rate (H/s)' })
  expect(link.getAttribute('href')).toBe('/charts/hash-rate')
  const path = link.querySelector('path')!.getAttribute('d')!
  expect(path).toMatch(/^M[\d.]+ ([\d.]+)L[\d.]+ \1L[\d.]+ \1$/)
})

it('keeps distinct ticks for nearly equal hash rates', () => {
  renderChart([1e17, 1e17 + 960])
  const chart = screen.getByRole('img')
  expect(chart.querySelector('path')!.getAttribute('d')).not.toMatch(/NaN|Infinity/)
  const ticks = Array.from(chart.querySelectorAll('g text'), el => el.textContent)
  expect(new Set(ticks).size).toBeGreaterThan(1)
})

it('leaves gaps for missing samples and marks isolated points', () => {
  renderChart([10, NaN, 12, 14])
  const chart = screen.getByRole('img')
  expect(chart.querySelectorAll('circle')).toHaveLength(1)
  expect(chart.querySelector('path')!.getAttribute('d')!.match(/[ML]/g)).toEqual(['M', 'M', 'L'])
})

it('shows the empty state if none of the samples are usable', () => {
  renderChart([NaN, Infinity])
  expect(screen.getByAltText('chart no data')).toBeTruthy()
})
