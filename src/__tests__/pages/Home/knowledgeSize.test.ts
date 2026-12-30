import { getKnowledgeSize } from '../../../pages/Home/Banner/utils'

const originalFetch = global.fetch
const fetchMock = jest.fn()
const nodes = ['https://first.invalid', 'https://second.invalid']
const response = {
  ok: true,
  // Little-endian occupied capacity, 1 CKB above the excluded genesis amount.
  json: async () => ({ result: { dao: `0x${'0'.repeat(48)}00e1c16c5491fe06` } }),
}

beforeEach(() => {
  global.fetch = fetchMock.mockReset()
})

afterEach(() => {
  global.fetch = originalFetch
})

it('does not contact the fallback node on success', async () => {
  fetchMock.mockResolvedValue(response)
  await expect(getKnowledgeSize(nodes)).resolves.toBe(1)
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it('falls back after a failed node', async () => {
  fetchMock.mockResolvedValueOnce({ ok: false, status: 503 }).mockResolvedValueOnce(response)
  await expect(getKnowledgeSize(nodes)).resolves.toBe(1)
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(nodes)
})

it('stops trying nodes when the banner unmounts', async () => {
  const controller = new AbortController()
  fetchMock.mockImplementationOnce(
    (_, { signal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('cancelled')))),
  )
  const result = getKnowledgeSize(nodes, controller.signal)
  controller.abort()
  await expect(result).rejects.toThrow('cancelled')
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it('rejects an invalid header that would give a negative knowledge size', async () => {
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ result: { dao: `0x${'0'.repeat(64)}` } }) })
  await expect(getKnowledgeSize(nodes)).rejects.toThrow('Invalid tip header')
})
