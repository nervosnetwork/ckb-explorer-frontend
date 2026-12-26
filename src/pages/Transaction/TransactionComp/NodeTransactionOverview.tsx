import { FC } from 'react'
import { ccc } from '@ckb-ccc/core'
import { useQuery } from '@tanstack/react-query'
import { parseSimpleDate } from '../../../utils/date'
import {
  getTransactionOutputCells,
  calculateFeeByTxIO,
  checkIsCellBase,
  calculateTransactionSize,
} from '../../../utils/transaction'
import { NodeRpc } from '../../../services/NodeService'
import { useCKBNode } from '../../../hooks/useCKBNode'

import { TransactionSummary } from './TransactionSummary'

export const NodeTransactionOverviewCard: FC<{
  transactionWithStatus: NodeRpc.TransactionWithStatus
}> = ({ transactionWithStatus }) => {
  const { transaction, status: txStatus, cycles, blockNumber, reason } = transactionWithStatus
  const { nodeService } = useCKBNode()
  const txHash = transaction.hash()

  const header = useQuery(
    ['node', 'header', blockNumber?.toString()],
    () => (blockNumber ? nodeService.rpc.getHeaderByNumber(blockNumber?.toString()) : null),
    {
      staleTime: Infinity,
      enabled: blockNumber !== undefined,
    },
  )

  const inputCells = useQuery(
    ['node', 'inputCells', transaction.hash()],
    () => (transaction ? nodeService.getInputCells(transaction.inputs?.map(i => i.previousOutput)) : []),
    {
      enabled: !!transaction,
    },
  )

  if (!transaction) {
    return null
  }

  const isCellBase = checkIsCellBase(transaction)
  const txSize = calculateTransactionSize(transaction)
  const outputCells = getTransactionOutputCells(transaction)
  const { fee, feeRate } =
    inputCells.data && !isCellBase
      ? calculateFeeByTxIO(inputCells.data, outputCells, txSize)
      : {
          fee: 0,
          feeRate: 0,
        }

  const handleExportTxClick = () => {
    const blob = new Blob([ccc.stringify(transaction)])

    const link = document.createElement('a')
    link.download = `tx-${txHash}.json`
    link.href = URL.createObjectURL(blob)
    document.body.append(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(link.href)
  }

  return (
    <TransactionSummary
      hash={txHash}
      status={txStatus}
      reason={reason ?? undefined}
      blockNumber={blockNumber != null ? Number(blockNumber) : undefined}
      timestamp={header.data ? parseSimpleDate(header.data.timestamp.toString()) : '—'}
      fee={isCellBase || inputCells.data ? fee : undefined}
      feeRate={Number(feeRate).toLocaleString('en')}
      size={`${(txSize - 4).toLocaleString('en')} Bytes`}
      cycles={cycles != null ? Number(cycles).toLocaleString('en') : '—'}
      professional
      onExport={handleExportTxClick}
    />
  )
}
