import { Route, MemoryRouter, RouteComponentProps } from 'react-router'
import { act, render, createEvent, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Search from './index'
import { AggregateSearchResult, explorerService, SearchResultType } from '../../services/ExplorerService'
import * as didService from '../../services/DidService'
import { ethToCKb } from '../../utils/did'
import KBar from '../KBar'
import SearchFail from '../../pages/SearchFail'
import { IS_MAINNET, MAINNET_URL, TESTNET_URL } from '../../constants/common'

jest.mock('../EllipsisMiddle', () => ({ children }: { children: string }) => <span>{children}</span>)
jest.mock('./HighlightText', () => ({ HighlightText: ({ text }: { text: string }) => <span>{text}</span> }))

beforeEach(() => {
  jest.useFakeTimers()
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(), // Deprecated
      removeListener: jest.fn(), // Deprecated
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  })
})

test('show clear button when content is available', async () => {
  const { getByRole, queryByTitle } = setup('/')
  const getClearButton = () => queryByTitle('clear')

  const inputEl = getByRole('textbox') as HTMLInputElement
  expect(inputEl).toBeInstanceOf(HTMLInputElement)
  expect(getClearButton()).toBeFalsy()

  fireEvent.change(inputEl, { target: { value: 'test' } })
  expect(inputEl.value).toBe('test')
  expect(getClearButton()).toBeTruthy()

  fireEvent.change(inputEl, { target: { value: '' } })
  expect(getClearButton()).toBeFalsy()

  fireEvent.change(inputEl, { target: { value: 'test' } })
  const btn = getClearButton()
  expect(btn).toBeTruthy()
  fireEvent.click(btn!)
  expect(inputEl.value).toBe('')
  expect(getClearButton()).toBeFalsy()
})

const result: AggregateSearchResult = {
  id: 1,
  type: SearchResultType.BtcAddress,
  attributes: { addressHash: 'matched' },
}

function setup(path: string, element = <Search hasButton />) {
  let history!: RouteComponentProps['history']
  const lookup = jest.spyOn(explorerService.api, 'fetchAggregateSearchResult').mockResolvedValue({ data: [result] })
  const view = render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Route
          path="/:locale(en|zh)?"
          render={props => {
            history = props.history
            return element
          }}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { history, lookup, ...view }
}

function delayLookup(lookup: ReturnType<typeof setup>['lookup']) {
  let resolve!: (value: { data: AggregateSearchResult[] }) => void
  lookup.mockReturnValueOnce(
    new Promise(done => {
      resolve = done
    }),
  )
  return resolve
}

const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })
const submit = (input: HTMLElement) => fireEvent.keyDown(input, { key: 'Enter' })
const advance = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms)
  })
}

afterEach(() => {
  jest.restoreAllMocks()
  jest.useRealTimers()
})

test('debounces edits, shares a pending lookup with Enter and keeps the locale', async () => {
  const { history, lookup, getByRole } = setup('/zh')
  const input = getByRole('textbox')
  type(input, '1')
  await advance(200)
  type(input, ' 1,234,567 ')
  await advance(250)
  expect(lookup).not.toHaveBeenCalled()
  const resolve = delayLookup(lookup)
  await advance(50)
  expect(lookup).toHaveBeenCalledWith('1234567', expect.any(AbortSignal))
  submit(input)
  await act(async () => {
    resolve({ data: [result] })
  })
  expect(lookup).toHaveBeenCalledTimes(1)
  expect(history.location.pathname).toBe('/zh/address/matched')
})

test('prefers the resolved .bit address over other suggestions without a second lookup', async () => {
  const key = '0x1111111111111111111111111111111111111111'
  const resolveDid = jest
    .spyOn(didService, 'getReverseAddresses')
    .mockResolvedValue([{ type: 'address', key_info: { chain_id: '1', coin_type: '60', key } }])
  const { history, lookup, getByRole } = setup('/zh')
  const input = getByRole('textbox')
  type(input, 'example.bit')
  await advance(300)
  await act(async () => {
    submit(input)
  })
  expect(history.location.pathname).toBe(`/zh/address/${ethToCKb(key)}`)
  expect(resolveDid).toHaveBeenCalledTimes(1)
  expect(lookup).toHaveBeenCalledTimes(1)
})

test('allows edits while submitting and ignores a stale response', async () => {
  const { history, lookup, getByRole, unmount } = setup('/en/charts')
  const input = getByRole('textbox') as HTMLInputElement
  const resolve = delayLookup(lookup)
  type(input, 'old')
  submit(input)
  await advance(1)
  const signal = lookup.mock.calls[0][1]
  expect(input.getAttribute('aria-busy')).toBe('true')
  type(input, 'new')
  expect(input.value).toBe('new')
  expect(signal?.aborted).toBe(true)
  await act(async () => {
    resolve({ data: [result] })
  })
  expect(history.location.pathname).toBe('/en/charts')
  unmount()
  await advance(1000)
  expect(lookup).toHaveBeenCalledTimes(1)
})

test('does not search or submit when confirming IME input, then reuses fresh suggestions', async () => {
  const { history, lookup, getByRole } = setup('/en')
  const input = getByRole('textbox')
  fireEvent.compositionStart(input)
  type(input, 'ce')
  submit(input)
  await advance(500)
  expect(lookup).not.toHaveBeenCalled()
  type(input, '测试')
  fireEvent.compositionEnd(input)
  fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
  expect(lookup).not.toHaveBeenCalled()
  await advance(300)
  await advance(1)
  expect(getByRole('link').getAttribute('href')).toBe('/en/address/matched')
  await act(async () => {
    submit(input)
  })
  expect(lookup).toHaveBeenCalledTimes(1)
  expect(history.location.pathname).toBe('/en/address/matched')
})

test.each(['', '/zh'])('keeps "%s" and encodes failure URLs when submitting immediately', async prefix => {
  const { history, lookup, getByRole } = setup(`${prefix}/charts`)
  lookup.mockResolvedValue({ data: [] })
  const value = 'ABC & DEF+#?'
  type(getByRole('textbox'), value)
  await act(async () => {
    submit(getByRole('textbox'))
  })
  expect(history.location.pathname).toBe(`${prefix}/search/fail`)
  expect(new URLSearchParams(history.location.search).get('q')).toBe(value)
  await advance(1000)
  expect(lookup).toHaveBeenCalledTimes(1)
})

test('the network switch uses the supplied address and keeps the current language', () => {
  const { getByRole } = setup('/zh/address/example', <SearchFail address="example" />)
  const url = new URL(getByRole('link').getAttribute('href')!)
  expect(url.origin).toBe(new URL(IS_MAINNET ? TESTNET_URL : MAINNET_URL).origin)
  expect(url.pathname).toBe('/zh/address/example')
})

describe('command palette', () => {
  const { animate } = HTMLElement.prototype
  const { ResizeObserver } = window
  afterEach(() => {
    HTMLElement.prototype.animate = animate
    window.ResizeObserver = ResizeObserver
  })

  function openPalette() {
    HTMLElement.prototype.animate = jest.fn()
    window.ResizeObserver = jest
      .fn()
      .mockImplementation(() => ({ observe: jest.fn(), unobserve: jest.fn(), disconnect: jest.fn() }))
    const view = setup('/', <KBar />)
    act(() => view.history.push('/zh/charts'))
    const shortcut = createEvent.keyDown(document.body, { key: 'k', ctrlKey: true })
    // This jsdom version doesn't expose ctrlKey through getModifierState.
    Object.assign(shortcut, { getModifierState: (key: string) => key === 'Control' })
    fireEvent(document.body, shortcut)
    const input = view.getByRole('combobox')
    type(input, 'test')
    return { ...view, input }
  }

  test('Ctrl+K opens after a route change and immediate Enter uses the current language', async () => {
    const { history, lookup, input, queryByRole } = openPalette()
    await act(async () => {
      submit(input)
    })
    expect(history.location.pathname).toBe('/zh/address/matched')
    expect(lookup).toHaveBeenCalledTimes(1)
    expect(queryByRole('combobox')).toBeNull()
  })

  test('selects the highlighted item with arrow keys and Enter', async () => {
    const { history, input, lookup } = openPalette()
    lookup.mockResolvedValueOnce({
      data: [result, { ...result, id: 2, type: SearchResultType.BtcAddress, attributes: { addressHash: 'second' } }],
    })
    await advance(300)
    await advance(1)
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    submit(input)
    expect(history.location.pathname).toBe('/zh/address/second')
    expect(history.length).toBe(3)
  })

  test('clicking a result navigates only once', async () => {
    const { history, getByRole } = openPalette()
    await advance(300)
    await advance(1)
    fireEvent.click(getByRole('link'))
    expect(history.location.pathname).toBe('/zh/address/matched')
    expect(history.length).toBe(3)
  })
})
