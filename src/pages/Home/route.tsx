import { lazy, Suspense } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BLOCK_POLLING_TIME } from '../../constants/common'
import { useCKBNode } from '../../hooks/useCKBNode'
import { explorerService } from '../../services/ExplorerService'

const Home = lazy(() => import('./index'))
const HOME_ROW_COUNT = 15

function useHomeLists() {
  const { isActivated: nodeConnectModeActivated } = useCKBNode()
  const listOptions = {
    enabled: !nodeConnectModeActivated,
    refetchInterval: BLOCK_POLLING_TIME,
    staleTime: BLOCK_POLLING_TIME,
  }
  const blocksQuery = useQuery(
    ['latest_blocks', HOME_ROW_COUNT],
    async () => {
      const { data } = await explorerService.api.fetchLatestBlocks(HOME_ROW_COUNT)
      return data.slice(0, HOME_ROW_COUNT).map(wrapper => wrapper.attributes)
    },
    listOptions,
  )

  const transactionsQuery = useQuery(
    ['latest_transactions', HOME_ROW_COUNT],
    async () => {
      const { transactions } = await explorerService.api.fetchLatestTransactions(HOME_ROW_COUNT)
      return transactions.slice(0, HOME_ROW_COUNT)
    },
    listOptions,
  )

  return { nodeConnectModeActivated, blocksQuery, transactionsQuery, rowCount: HOME_ROW_COUNT }
}

export type HomeLists = ReturnType<typeof useHomeLists>

// Start both requests on a route match, while the browser loads the home view.
export default function HomeRoute() {
  const lists = useHomeLists()
  return (
    <Suspense fallback={<span />}>
      <Home lists={lists} />
    </Suspense>
  )
}
