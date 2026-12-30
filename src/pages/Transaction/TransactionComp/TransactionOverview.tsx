import { FC } from 'react'
import BigNumber from 'bignumber.js'
import { useTranslation } from 'react-i18next'
import ComparedToMaxTooltip from '../../../components/Tooltip/ComparedToMaxTooltip'
import { LayoutLiteProfessional } from '../../../constants/common'
import { parseSimpleDate } from '../../../utils/date'
import { explorerService } from '../../../services/ExplorerService'
import { Transaction } from '../../../models/Transaction'
import { useSetToast } from '../../../components/Toast'

import { TransactionSummary } from './TransactionSummary'

export const TransactionOverviewCard: FC<{
  txHash: string
  transaction: Transaction
  layout: LayoutLiteProfessional
  isRGB?: boolean
}> = ({ txHash, transaction, layout, isRGB }) => {
  const {
    blockNumber,
    blockTimestamp,
    transactionFee,
    txStatus,
    detailedMessage,
    bytes,
    largestTxInEpoch,
    largestTx,
    cycles,
    maxCyclesInEpoch,
    maxCycles,
  } = transaction

  const { t } = useTranslation()
  const isProfessional = layout === LayoutLiteProfessional.Professional

  const liteTxSizeDataContent = bytes ? (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
      }}
    >
      {`${(bytes - 4).toLocaleString('en')} Bytes`}
      <ComparedToMaxTooltip
        numerator={bytes}
        maxInEpoch={largestTxInEpoch}
        maxInChain={largestTx}
        titleInEpoch={t('transaction.compared_to_the_max_size_in_epoch')}
        titleInChain={t('transaction.compared_to_the_max_size_in_chain')}
        unit="Bytes"
      >
        {t('transaction.size_in_block', {
          bytes: bytes.toLocaleString('en'),
        })}
      </ComparedToMaxTooltip>
    </div>
  ) : (
    '—'
  )
  const liteTxCyclesDataContent = cycles ? (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
      }}
    >
      {`${cycles.toLocaleString('en')}`}
      <ComparedToMaxTooltip
        numerator={cycles}
        maxInEpoch={maxCyclesInEpoch}
        maxInChain={maxCycles}
        titleInEpoch={t('transaction.compared_to_the_max_cycles_in_epoch')}
        titleInChain={t('transaction.compared_to_the_max_cycles_in_chain')}
      />
    </div>
  ) : (
    '—'
  )
  const setToast = useSetToast()

  const handleExportTxClick = async () => {
    const raw = await explorerService.api.fetchTransactionRaw(txHash).catch(error => {
      setToast({ message: error.message })
    })
    if (typeof raw !== 'object') return

    const blob = new Blob([JSON.stringify(raw, null, 2)])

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
      reason={detailedMessage}
      blockNumber={blockNumber != null ? Number(blockNumber) : undefined}
      timestamp={Number(blockTimestamp) > 0 ? parseSimpleDate(blockTimestamp) : '—'}
      fee={transactionFee}
      feeRate={
        bytes
          ? new BigNumber(transactionFee)
              .multipliedBy(1000)
              .dividedToIntegerBy(bytes)
              .toFormat({ groupSeparator: ',', groupSize: 3 })
          : undefined
      }
      size={liteTxSizeDataContent}
      cycles={liteTxCyclesDataContent}
      professional={isProfessional}
      rgb={isRGB}
      rgbStep={transaction.rgbTransferStep ?? undefined}
      onExport={handleExportTxClick}
    />
  )
}
