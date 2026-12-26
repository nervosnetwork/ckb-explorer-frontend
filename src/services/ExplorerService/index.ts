import { BehaviorSubject, EMPTY, Subscription, catchError, defer, exhaustMap, timeout, timer } from 'rxjs'
import {
  BLOCKCHAIN_ALERT_POLLING_TIME,
  BLOCK_POLLING_TIME,
  FLUSH_CHART_CACHE_POLLING_TIME,
} from '../../constants/common'
import { APIReturn, apiFetcher } from './fetcher'
import { networkErrMsgs$ } from './requester'
import { CacheService, cacheService } from '../CacheService'

export const initStatistics: APIReturn<'fetchStatistics'> = {
  tipBlockNumber: '0',
  averageBlockTime: '0',
  currentEpochDifficulty: '0',
  hashRate: '0',
  epochInfo: {
    epochNumber: '0',
    epochLength: '0',
    index: '0',
  },
  estimatedEpochTime: '0',
  transactionsLast24Hrs: '0',
  transactionsCountPerMinute: '0',
  reorgStartedAt: null,
}

interface PollState<T> {
  data?: T
  isError: boolean
}

// Catch each request inside the timer so a failed refresh never terminates the subscription.
// Let slow responses finish without starting overlapping requests or waiting indefinitely.
const poll = <T>(interval: number, request: () => Promise<T>, onError?: () => void) =>
  timer(0, interval).pipe(
    exhaustMap(() =>
      defer(request).pipe(
        timeout(30_000),
        catchError(() => {
          onError?.()
          return EMPTY
        }),
      ),
    ),
  )

function pollBlockMetric<T>(state: BehaviorSubject<PollState<T>>, request: () => Promise<T>) {
  return poll(BLOCK_POLLING_TIME, request, () => {
    if (!state.value.isError) state.next({ ...state.value, isError: true })
  }).subscribe(data => {
    if (state.value.isError || state.value.data !== data) state.next({ data, isError: false })
  })
}

class ExplorerService {
  api = apiFetcher

  statisticsState$ = new BehaviorSubject<PollState<APIReturn<'fetchStatistics'>>>({ isError: false })

  // The tip endpoint has a shorter cache lifetime than the general statistics endpoint.
  latestBlockNumberState$ = new BehaviorSubject<PollState<number>>({ isError: false })

  blockchainAlerts$ = new BehaviorSubject<string[]>([])

  networkErrMsgs$ = networkErrMsgs$

  private callbacksAtStop?: Subscription

  constructor(private cacheService: CacheService) {
    this.start()
  }

  start() {
    this.callbacksAtStop?.unsubscribe()
    this.callbacksAtStop = new Subscription()

    this.callbacksAtStop.add(pollBlockMetric(this.statisticsState$, this.api.fetchStatistics))
    this.callbacksAtStop.add(
      pollBlockMetric(this.latestBlockNumberState$, async () => {
        const tip = await this.api.fetchTipBlockNumber()
        const height = Number(tip)
        if (tip == null || String(tip).trim() === '' || !Number.isSafeInteger(height) || height < 0) {
          throw new Error('Invalid tip block number')
        }
        return height
      }),
    )

    this.callbacksAtStop.add(
      poll(BLOCKCHAIN_ALERT_POLLING_TIME, async () => {
        const wrapper = await this.api.fetchBlockchainInfo()
        return (wrapper?.attributes.blockchainInfo.alerts ?? []).map(alert => alert.message)
      }).subscribe(this.blockchainAlerts$),
    )

    this.callbacksAtStop.add(
      poll(FLUSH_CHART_CACHE_POLLING_TIME, this.api.fetchFlushChartCache).subscribe(result => {
        if (result?.flushCacheInfo?.length) this.cacheService.clear()
      }),
    )
  }

  stop() {
    this.callbacksAtStop?.unsubscribe()
  }
}

export const explorerService = new ExplorerService(cacheService)

export * from './hooks'
export * from './types'
export type { APIFetcher, APIReturn, AggregateSearchResult } from './fetcher'
export { SearchResultType } from './fetcher'
