const originalFetch = global.fetch

afterEach(() => {
  global.fetch = originalFetch
  jest.resetModules()
})

it.each([
  ['mainnet', 'main'],
  ['testnet', 'test'],
])('requests the %s peer list with network=%s', async (chain, network) => {
  jest.doMock('../../config', () => ({ CHAIN_TYPE: chain, PROB_NODE: 'https://example.test' }))
  const { getPeers } = await import('../../services/NodeProbService')
  const fetchPeers = jest.fn().mockResolvedValue({ ok: true, json: async () => [] })
  global.fetch = fetchPeers

  await getPeers()

  const url = new URL(fetchPeers.mock.calls[0][0])
  expect(url.pathname).toBe('/peer')
  expect(url.searchParams.get('network')).toBe(network)
})

export {}
