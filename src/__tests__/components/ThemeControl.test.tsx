import { act, fireEvent, render, screen } from '@testing-library/react'
import i18n from 'i18next'
import '../../utils/i18n'
import ThemeControl from '../../components/Header/ThemeControl'
import { ThemeContext, useThemeSettings } from '../../theme'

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

function Picker() {
  const theme = useThemeSettings()
  return (
    <ThemeContext.Provider value={theme}>
      <ThemeControl />
    </ThemeContext.Provider>
  )
}

const initialMatchMedia = window.matchMedia
const key = 'ckb-explorer-theme'
const mode = () => document.documentElement.dataset.theme

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

afterEach(() => {
  jest.restoreAllMocks()
  localStorage.removeItem(key)
  delete document.documentElement.dataset.theme
  window.matchMedia = initialMatchMedia
})

it('follows OS changes until overridden, saves the choice, and releases the media listener', () => {
  const events = new EventTarget()
  const remove = jest.spyOn(events, 'removeEventListener')
  let matches = true
  window.matchMedia = jest.fn().mockReturnValue({
    get matches() {
      return matches
    },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  })
  localStorage.setItem(key, 'unsupported')
  const picker = render(<Picker />)
  expect(mode()).toBe('dark')
  matches = false
  act(() => {
    events.dispatchEvent(new Event('change'))
  })
  expect(mode()).toBe('light')
  fireEvent.click(screen.getByRole('button', { name: 'Light' }))
  expect(localStorage.getItem(key)).toBe('light')
  matches = true
  act(() => {
    events.dispatchEvent(new Event('change'))
  })
  expect(mode()).toBe('light')
  picker.unmount()
  expect(remove).toHaveBeenCalledWith('change', expect.any(Function))
  render(<Picker />)
  expect(mode()).toBe('light')
  fireEvent.click(screen.getByRole('button', { name: 'System' }))
  expect(localStorage.getItem(key)).toBeNull()
  expect(mode()).toBe('dark')
})

it('responds to preference changes made in another tab', () => {
  render(<Picker />)
  localStorage.setItem(key, 'dark')
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key }))
  })
  expect(screen.getByRole('button', { name: 'Dark' }).getAttribute('aria-pressed')).toBe('true')
  expect(mode()).toBe('dark')
})

it('allows switching without storage and shows translated options', async () => {
  await i18n.changeLanguage('zh')
  const unavailable = () => {
    throw new Error('unavailable')
  }
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(unavailable)
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(unavailable)
  render(<Picker />)
  fireEvent.click(screen.getByRole('button', { name: '深色' }))
  expect(mode()).toBe('dark')
  fireEvent.click(screen.getByRole('button', { name: '浅色' }))
  expect(mode()).toBe('light')
})
