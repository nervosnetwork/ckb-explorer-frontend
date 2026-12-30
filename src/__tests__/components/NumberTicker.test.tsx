import { act, render, screen } from '@testing-library/react'
import { NumberTicker } from '../../components/ui/NumberTicker'

const initialMatchMedia = window.matchMedia
let frame: FrameRequestCallback
let media: EventTarget & { matches: boolean }

beforeEach(() => {
  media = Object.assign(new EventTarget(), { matches: false })
  window.matchMedia = jest.fn().mockReturnValue(media)
  jest.spyOn(performance, 'now').mockReturnValue(0)
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
    frame = callback
    return 42
  })
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
})

afterEach(() => {
  jest.restoreAllMocks()
  window.matchMedia = initialMatchMedia
})

it('counts up and down while exposing only the final reading to assistive technology', () => {
  const ticker = (value: number) => (
    <a href="/charts/knowledge-size">
      <NumberTicker value={value} /> CKBytes
    </a>
  )
  const { rerender } = render(ticker(1600))
  const counter = screen.getByRole('link', { name: '1,600 CKBytes' }).querySelector('[aria-hidden]')!
  expect(counter.textContent).toBe('0')
  act(() => frame(500))
  expect(counter.textContent).toBe('1,400')
  rerender(ticker(600))
  expect(counter.textContent).toBe('1,400')
  act(() => frame(500))
  expect(counter.textContent).toBe('700')
  act(() => frame(1000))
  expect(screen.getByRole('link').textContent).toBe('600 CKBytes')
})

it('cancels pending frames on missing data or unmount and skips unchanged readings', () => {
  const { container, rerender, unmount } = render(<NumberTicker value={0} />)
  expect(window.requestAnimationFrame).not.toHaveBeenCalled()
  rerender(<NumberTicker value={500} />)
  rerender(<NumberTicker value={null} />)
  expect(window.cancelAnimationFrame).toHaveBeenCalledTimes(1)
  expect(container.textContent).toBe('—')
  rerender(<NumberTicker value={100} />)
  unmount()
  expect(window.cancelAnimationFrame).toHaveBeenCalledTimes(2)
})

it('honors reduced motion on load and when the preference changes mid-animation', () => {
  media.matches = true
  const { container, rerender } = render(<NumberTicker value={1234} />)
  expect(window.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)')
  expect(container.textContent).toBe('1,234')
  expect(window.requestAnimationFrame).not.toHaveBeenCalled()
  media.matches = false
  act(() => {
    media.dispatchEvent(new Event('change'))
  })
  rerender(<NumberTicker value={1240} />)
  expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1)
  media.matches = true
  act(() => {
    media.dispatchEvent(new Event('change'))
  })
  expect(window.cancelAnimationFrame).toHaveBeenCalledTimes(1)
  expect(container.textContent).toBe('1,240')
})
