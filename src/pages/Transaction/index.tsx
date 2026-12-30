import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Content from '../../components/Content'
import { explorerService } from '../../services/ExplorerService'
import { QueryResult } from '../../components/QueryResult'
import NotFound from '../../components/QueryResult/Error'
import RgbppBanner from '../../components/RgbppBanner'
import { useSearchParams } from '../../hooks'
import { useCKBNode } from '../../hooks/useCKBNode'
import { LayoutLiteProfessional } from '../../constants/common'
import { TransactionCompLite } from './TransactionComp/TransactionLite/TransactionLite'
import { TransactionComp } from './TransactionComp/TransactionComp'
import { NodeTransactionComp } from './TransactionComp/NodeTransactionComp'
import { TransactionOverviewCard } from './TransactionComp/TransactionOverview'
import { NodeTransactionOverviewCard } from './TransactionComp/NodeTransactionOverview'
import { TransactionDetailsHeader } from './TransactionComp/TransactionDetailsHeader'
import { RGBDigestComp } from './TransactionComp/RGBDigestComp'
import styles from './index.module.scss'

export default () => {
  const { Professional, Lite } = LayoutLiteProfessional
  const { hash: txHash } = useParams<{ hash: string }>()
  const { nodeService, isActivated: nodeActivated } = useCKBNode()

  const query = useQuery(
    ['transaction', txHash],
    async () => {
      const transaction = await explorerService.api.fetchTransactionByHash(txHash)
      if (transaction.displayOutputs && transaction.displayOutputs.length > 0) {
        transaction.displayOutputs[0].isGenesisOutput = transaction.blockNumber === 0
      }
      return transaction
    },
    {
      enabled: !nodeActivated,
    },
  )

  const nodeTxQuery = useQuery(
    ['node', 'transaction', txHash],
    async () => (await nodeService.rpc.getTransaction(txHash)) ?? null,
    {
      enabled: nodeActivated,
    },
  )

  const searchParams = useSearchParams('layout')
  const layout = searchParams.layout === Lite ? Lite : Professional

  return (
    <Content>
      {nodeActivated ? (
        <div className={`${styles.transactionDiv} container`}>
          <QueryResult query={nodeTxQuery} delayLoading>
            {nodeTx =>
              nodeTx?.transaction ? (
                <>
                  <NodeTransactionOverviewCard transactionWithStatus={nodeTx} />
                  <TransactionDetailsHeader showLayoutSwitcher={false} layout={layout} />
                  <NodeTransactionComp transaction={nodeTx.transaction} blockNumber={Number(nodeTx.blockNumber)} />
                </>
              ) : (
                <NotFound />
              )
            }
          </QueryResult>
        </div>
      ) : (
        <QueryResult query={query} delayLoading>
          {transaction => (
            <>
              {transaction.isRgbTransaction && <RgbppBanner path={`/transaction/${transaction.transactionHash}`} />}
              <div className={`${styles.transactionDiv} container`}>
                <TransactionOverviewCard
                  txHash={txHash}
                  transaction={transaction}
                  layout={layout}
                  isRGB={transaction.isRgbTransaction}
                />
                {transaction.isRgbTransaction && (
                  <RGBDigestComp hash={txHash} txid={transaction.rgbTxid ?? undefined} />
                )}
                <TransactionDetailsHeader showLayoutSwitcher layout={layout} />
                {layout === Professional ? (
                  <TransactionComp transaction={transaction} />
                ) : (
                  <TransactionCompLite isCellbase={transaction.isCellbase} />
                )}
              </div>
            </>
          )}
        </QueryResult>
      )}
    </Content>
  )
}
