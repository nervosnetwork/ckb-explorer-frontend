import {
  BLOCKCHAIN_ALERT_POLLING_TIME,
  BLOCK_POLLING_TIME,
  FLUSH_CHART_CACHE_POLLING_TIME,
} from '../../constants/common'

const realSetTimeout = setTimeout

const startPolling = async () => {
  jest.useFakeTimers()
  const apiFetcher = {
    fetchStatistics: jest.fn().mockResolvedValue({ tipBlockNumber: '7' }),
    fetchTipBlockNumber: jest.fn().mockResolvedValue('7'),
    fetchBlockchainInfo: jest.fn().mockResolvedValue(null),
    fetchFlushChartCache: jest.fn().mockResolvedValue({ flushCacheInfo: [] }),
  }
  const clear = jest.fn()
  jest.doMock('../../services/ExplorerService/fetcher', () => ({ apiFetcher }))
  jest.doMock('../../services/CacheService', () => ({ cacheService: { clear } }))
  const { explorerService } = await import('../../services/ExplorerService')
  return { explorerService, apiFetcher, clear }
}

async function advance(ms: number) {
  jest.advanceTimersByTime(ms)
  // Settle the mocked requests and their async projections.
  await new Promise(resolve => realSetTimeout(resolve, 0))
}

afterEach(() => {
  jest.clearAllTimers()
  jest.useRealTimers()
  jest.resetModules()
})

it('keeps the last statistics and tip on failure and publishes the next successful values including zero', async () => {
  const { explorerService, apiFetcher } = await startPolling()
  const { statisticsState$, latestBlockNumberState$ } = explorerService
  expect(statisticsState$.value.data).toBeUndefined()
  expect(latestBlockNumberState$.value.data).toBeUndefined()

  await advance(0)
  expect(statisticsState$.value).toEqual({ data: { tipBlockNumber: '7' }, isError: false })
  expect(latestBlockNumberState$.value).toEqual({ data: 7, isError: false })

  apiFetcher.fetchStatistics.mockRejectedValueOnce(new Error('offline'))
  apiFetcher.fetchTipBlockNumber.mockRejectedValueOnce(new Error('offline'))
  await advance(BLOCK_POLLING_TIME)
  expect(statisticsState$.value).toEqual({ data: { tipBlockNumber: '7' }, isError: true })
  expect(latestBlockNumberState$.value).toEqual({ data: 7, isError: true })

  apiFetcher.fetchStatistics.mockResolvedValueOnce({ tipBlockNumber: '0' })
  apiFetcher.fetchTipBlockNumber.mockResolvedValueOnce('0')
  await advance(BLOCK_POLLING_TIME)
  expect(statisticsState$.value).toEqual({ data: { tipBlockNumber: '0' }, isError: false })
  expect(latestBlockNumberState$.value).toEqual({ data: 0, isError: false })

  explorerService.stop()
  await advance(BLOCK_POLLING_TIME)
  expect(apiFetcher.fetchStatistics).toHaveBeenCalledTimes(3)
  expect(apiFetcher.fetchTipBlockNumber).toHaveBeenCalledTimes(3)
})

it('separates a failed first request from a zero tip and lets a slow response complete', async () => {
  const { explorerService, apiFetcher } = await startPolling()
  apiFetcher.fetchTipBlockNumber.mockRejectedValueOnce(new Error('offline'))
  await advance(0)
  expect(explorerService.latestBlockNumberState$.value).toEqual({ isError: true })
  expect(explorerService.statisticsState$.value.isError).toBe(false)

  apiFetcher.fetchTipBlockNumber.mockImplementationOnce(
    () => new Promise(resolve => setTimeout(() => resolve('9'), BLOCK_POLLING_TIME + 1)),
  )
  await advance(BLOCK_POLLING_TIME)
  await advance(BLOCK_POLLING_TIME + 1)
  expect(apiFetcher.fetchTipBlockNumber).toHaveBeenCalledTimes(2)
  expect(explorerService.latestBlockNumberState$.value).toEqual({ data: 9, isError: false })
  explorerService.stop()
})

it('allows another poll after a timeout and ignores late responses', async () => {
  const { explorerService, apiFetcher } = await startPolling()
  apiFetcher.fetchTipBlockNumber.mockImplementationOnce(
    () => new Promise(resolve => setTimeout(() => resolve('1'), 35_000)),
  )
  await advance(0)
  await advance(30_000)
  expect(explorerService.latestBlockNumberState$.value).toEqual({ isError: true })
  await advance(BLOCK_POLLING_TIME)
  expect(explorerService.latestBlockNumberState$.value).toEqual({ data: 7, isError: false })
  await advance(1000)
  expect(explorerService.latestBlockNumberState$.value).toEqual({ data: 7, isError: false })
  explorerService.stop()
})

it('continues to poll for alerts and cache updates after an outage', async () => {
  const { explorerService, apiFetcher, clear } = await startPolling()
  apiFetcher.fetchBlockchainInfo.mockRejectedValueOnce(new Error('offline'))
  apiFetcher.fetchFlushChartCache.mockRejectedValueOnce(new Error('offline'))
  await advance(0)

  apiFetcher.fetchBlockchainInfo.mockResolvedValueOnce({
    attributes: { blockchainInfo: { alerts: [{ message: 'alert' }] } },
  })
  apiFetcher.fetchFlushChartCache.mockResolvedValueOnce({ flushCacheInfo: ['updated'] })
  await advance(BLOCKCHAIN_ALERT_POLLING_TIME)
  expect(explorerService.blockchainAlerts$.value).toEqual(['alert'])
  await advance(FLUSH_CHART_CACHE_POLLING_TIME - BLOCKCHAIN_ALERT_POLLING_TIME)
  expect(clear).toHaveBeenCalledTimes(1)
  explorerService.stop()
})
