import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import '../../utils/i18n'
import { QueryResult } from '../../components/QueryResult'

jest.mock('../../hooks/browser', () => ({ ...jest.requireActual('../../hooks/browser'), useIsMobile: () => false }))

function Amount({ load }: { load: () => Promise<number> }) {
  const query = useQuery(['amount'], load)
  return <QueryResult query={query}>{value => <span>Amount {value}</span>}</QueryResult>
}

function renderAmount(load: () => Promise<number>) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, cacheTime: Infinity } },
    logger: { ...console, error: jest.fn() },
  })
  render(
    <QueryClientProvider client={client}>
      <Amount load={load} />
    </QueryClientProvider>,
  )
  return client
}

it('distinguishes an initial failure from zero and keeps real data through a failed refresh', async () => {
  const load = jest
    .fn()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(0)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(42)
  const client = renderAmount(load)
  expect(screen.getByAltText('loading')).toBeTruthy()
  await screen.findByText('Could not load data.')
  expect(screen.queryByText(/Amount/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await screen.findByText('Amount 0')

  await act(async () => {
    await client.refetchQueries(['amount'])
  })
  await screen.findByText(/Refresh failed/)
  expect(screen.getByText('Amount 0')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await screen.findByText('Amount 42')
  expect(screen.queryByRole('status')).toBeNull()
})

it('keeps the not-found state for an HTTP 404', async () => {
  renderAmount(jest.fn().mockRejectedValue({ isRequestError: true, response: { status: 404 } }))
  await screen.findByAltText('data not found')
  expect(screen.queryByRole('button')).toBeNull()
})
