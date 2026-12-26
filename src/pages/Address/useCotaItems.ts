import { useQueries, useQuery } from '@tanstack/react-query'
import { explorerService } from '../../services/ExplorerService'

const cotaPage = (owner: string, page: number) => ({
  queryKey: ['nft-items', owner, 'cota', page],
  queryFn: () => explorerService.api.fetchNFTItemByOwner(owner, 'cota', String(page)),
})

export function useCotaItems(owner: string) {
  const first = useQuery({ ...cotaPage(owner, 1), enabled: !!owner })
  // Pagy includes the current page and may collapse ranges into a "gap" marker.
  const series = first.data?.data.length ? first.data.pagination?.series ?? [] : []
  const pages = new Set(series.map(Number).filter(page => Number.isSafeInteger(page) && page > 1))
  const remaining = useQueries({ queries: [...pages].map(page => cotaPage(owner, page)) })
  const queries = [first, ...remaining]
  const failed = queries.filter(query => query.isError)

  return {
    items: queries.flatMap(query => query.data?.data ?? []),
    isError: failed.length > 0,
    retry: () => failed.forEach(query => query.refetch()),
  }
}
