import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useCotaItems } from '../../../pages/Address/useCotaItems'
import { explorerService } from '../../../services/ExplorerService'

jest.mock('../../../services/ExplorerService', () => ({
  explorerService: { api: { fetchNFTItemByOwner: jest.fn() } },
}))

const fetchItems = explorerService.api.fetchNFTItemByOwner as jest.Mock

function Assets({ owner }: { owner: string }) {
  const { items, isError, retry } = useCotaItems(owner)
  return (
    <>
      <div>{items.map(item => item.name).join(',')}</div>
      {isError && (
        <button type="button" onClick={retry}>
          Retry
        </button>
      )}
    </>
  )
}

function renderItems(owner: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60000 } },
    logger: { ...console, error: jest.fn() },
  })
  const view = (address: string) => (
    <QueryClientProvider client={client}>
      <Assets owner={address} />
    </QueryClientProvider>
  )
  const { rerender } = render(view(owner))
  return { changeOwner: (address: string) => rerender(view(address)), client }
}

beforeEach(() => {
  fetchItems.mockReset()
})

it('isolates owners with identical pagination and reuses each cached page on return', async () => {
  fetchItems.mockImplementation(async (owner, _standard, page) => ({
    data: [{ name: owner + page }],
    pagination: { series: ['1', 2] },
  }))
  const { changeOwner } = renderItems('A')
  await screen.findByText('A1,A2')
  changeOwner('B')
  expect(screen.queryByText(/A[12]/)).toBeNull()
  await screen.findByText('B1,B2')
  changeOwner('A')
  await act(async () => {
    // Flush the batched query notifications even when cached data renders synchronously.
    await new Promise(resolve => setTimeout(resolve, 0))
  })
  expect(screen.getByText('A1,A2')).toBeTruthy()
  expect(fetchItems.mock.calls).toEqual([
    ['A', 'cota', '1'],
    ['A', 'cota', '2'],
    ['B', 'cota', '1'],
    ['B', 'cota', '2'],
  ])
})

it('skips missing owners and empty results without requesting additional pages', async () => {
  fetchItems.mockResolvedValue({ data: [], pagination: { series: ['1', 2] } })
  const { changeOwner, client } = renderItems('')
  expect(fetchItems).not.toHaveBeenCalled()
  changeOwner('B')
  await waitFor(() => expect(client.isFetching()).toBe(0))
  expect(fetchItems.mock.calls).toEqual([['B', 'cota', '1']])
})

it('ignores pagination markers and duplicates, and retries only the failed page', async () => {
  fetchItems
    .mockResolvedValueOnce({ data: [{ name: 'A1' }], pagination: { series: ['1', 2, '2', 'gap', 0, -1, '3.5', 12] } })
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ data: [{ name: 'A12' }] })
    .mockResolvedValueOnce({ data: [{ name: 'A2' }] })
  renderItems('A')
  await screen.findByText('A1,A12')
  fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
  await screen.findByText('A1,A2,A12')
  expect(screen.queryByRole('button')).toBeNull()
  expect(fetchItems.mock.calls.map(call => call[2])).toEqual(['1', '2', '12', '2'])
})

it('ignores an late page from a previous owner after the address changes', async () => {
  let resolvePage: (page: { data: { name: string }[] }) => void
  const delayed = new Promise(resolve => {
    resolvePage = resolve
  })
  fetchItems
    .mockResolvedValueOnce({ data: [{ name: 'A1' }], pagination: { series: [1, 2] } })
    .mockReturnValueOnce(delayed)
    .mockResolvedValueOnce({ data: [{ name: 'B1' }], pagination: { series: [1, 2] } })
    .mockResolvedValueOnce({ data: [{ name: 'B2' }] })

  const { changeOwner, client } = renderItems('A')
  await screen.findByText('A1')
  changeOwner('B')
  await screen.findByText('B1,B2')
  await act(async () => {
    resolvePage({ data: [{ name: 'A2' }] })
    await delayed
  })
  await waitFor(() => expect(client.isFetching()).toBe(0))
  expect(screen.getByText('B1,B2')).toBeTruthy()
  expect(screen.queryByText(/A[12]/)).toBeNull()
})
