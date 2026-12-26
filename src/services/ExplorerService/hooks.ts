import { useObservableState } from 'observable-hooks'
import { explorerService, initStatistics } from '.'

export function useStatisticsState() {
  return useObservableState(explorerService.statisticsState$)
}

export function useLatestBlockNumberState() {
  return useObservableState(explorerService.latestBlockNumberState$)
}

export function useStatistics() {
  return useStatisticsState().data ?? initStatistics
}

export function useLatestBlockNumber() {
  return useLatestBlockNumberState().data ?? 0
}

export function useBlockchainAlerts() {
  return useObservableState(explorerService.blockchainAlerts$)
}

export function useNetworkErrMsgs() {
  return useObservableState(explorerService.networkErrMsgs$)
}
