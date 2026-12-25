import { useParams, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ClientBlock } from '@ckb-ccc/core'
import Content from '../../components/Content'
import { NodeBlockTransactionList } from './NodeBlockTransactionList'
import { BlockOverviewCard, BlockOverviewCardProps, BlockComp } from './BlockComp'
import { usePaginationParamsInPage } from '../../hooks'
import { useCKBNode } from '../../hooks/useCKBNode'
import { explorerService } from '../../services/ExplorerService'
import { assert } from '../../utils/error'
import { QueryResult } from '../../components/QueryResult'
import NotFound from '../../components/QueryResult/Error'
import { Block } from '../../models/Block'
import { isBlockNumber, compactToDifficulty } from '../../utils/number'
import { encodeNewAddress } from '../../utils/address'
import styles from './styles.module.scss'

function transformNodeBlock(block: ClientBlock): BlockOverviewCardProps['block'] {
  const [epochLength, epochIndex, epochNumber] = block.header.epoch

  return {
    blockHash: block.header.hash,
    number: Number(block.header.number),
    minerHash: encodeNewAddress(block.transactions[0].outputs[0].lock),
    transactionsRoot: block.header.transactionsRoot,
    transactionsCount: block.transactions.length,
    proposalsCount: block.proposals.length,
    unclesCount: block.uncles.length,
    difficulty: compactToDifficulty(parseInt(block.header.compactTarget.toString(), 10)),
    timestamp: block.header.timestamp.toString(),
    nonce: block.header.nonce.toString(),
    epochLength: Number(epochLength),
    epochIndex: Number(epochIndex),
    epochNumber: Number(epochNumber),
  }
}

function transformBlock(block: Block): BlockOverviewCardProps['block'] {
  return {
    ...block,
    epochIndex: parseInt(block.blockIndexInEpoch, 10),
    epochLength: parseInt(block.length, 10),
    epochNumber: block.epoch,
    timestamp: block.timestamp.toString(),
    cycles: block.cycles ?? undefined,
    maxCycles: block.maxCycles ?? undefined,
    maxCyclesInEpoch: block.maxCyclesInEpoch ?? undefined,
  }
}

export default () => {
  const { nodeService, isActivated: nodeModeActivated } = useCKBNode()
  const { search } = useLocation()
  const { param: blockHeightOrHash } = useParams<{ param: string }>()
  const { currentPage, pageSize: pageSizeParam, setPage } = usePaginationParamsInPage()
  const filter = new URLSearchParams(search).get('filter')

  const nodeBlockQuery = useQuery(
    ['node', 'block', 'info', blockHeightOrHash],
    async () => {
      const result = isBlockNumber(blockHeightOrHash)
        ? await nodeService.rpc.getBlockByNumber(blockHeightOrHash)
        : await nodeService.rpc.getBlockByHash(blockHeightOrHash)
      return result ?? null
    },
    {
      enabled: nodeModeActivated,
    },
  )

  const blockQuery = useQuery(['block', blockHeightOrHash], () => explorerService.api.fetchBlock(blockHeightOrHash), {
    enabled: !nodeModeActivated,
  })

  const blockHash = blockQuery.data?.blockHash
  const queryBlockTransactions = useQuery(
    ['block-transactions', blockHash, currentPage, pageSizeParam, filter],
    () => {
      assert(!!blockHash)
      return explorerService.api.fetchTransactionsByBlockHash(blockHash, {
        page: currentPage,
        size: pageSizeParam,
        filter,
      })
    },
    {
      enabled: !!blockHash && !nodeModeActivated,
    },
  )

  return (
    <Content>
      <div className={`${styles.blockDetailPanel} container`}>
        {nodeModeActivated ? (
          <QueryResult query={nodeBlockQuery} delayLoading>
            {nodeBlock =>
              nodeBlock ? (
                <>
                  <BlockOverviewCard block={transformNodeBlock(nodeBlock)} />
                  <NodeBlockTransactionList
                    transactions={nodeBlock.transactions}
                    blockNumber={Number(nodeBlock.header.number)}
                  />
                </>
              ) : (
                <NotFound />
              )
            }
          </QueryResult>
        ) : (
          <QueryResult query={blockQuery} delayLoading>
            {block => (
              <>
                <BlockOverviewCard block={transformBlock(block)} />
                <QueryResult query={queryBlockTransactions} delayLoading>
                  {data => (
                    <BlockComp
                      onPageChange={setPage}
                      currentPage={currentPage}
                      pageSize={data.pageSize ?? pageSizeParam}
                      total={data.total}
                      transactions={data.transactions}
                    />
                  )}
                </QueryResult>
              </>
            )}
          </QueryResult>
        )}
      </div>
    </Content>
  )
}
