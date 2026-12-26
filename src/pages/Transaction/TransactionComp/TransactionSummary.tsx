import { ReactNode, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  FileJson2,
  HelpCircle,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DetailHeader, Metric, MetricGrid } from '../../../components/DetailOverview'
import Capacity from '../../../components/Capacity'
import { Link } from '../../../components/Link'
import RawTransactionView from '../../../components/RawTransactionView'
import TransactionParameters from '../../../components/TransactionParameters'
import { localeNumberString } from '../../../utils/number'
import { shannonToCkb, useFormatConfirmation } from '../../../utils/util'
import { useLatestBlockNumberState } from '../../../services/ExplorerService'
import styles from './TransactionOverview.module.scss'

interface TransactionSummaryProps {
  hash: string
  status: string
  reason?: string
  blockNumber?: number
  timestamp: string
  fee?: string | number
  feeRate?: string
  size: ReactNode
  cycles: ReactNode
  rgb?: boolean
  rgbStep?: string
  professional: boolean
  onExport: () => void
}

export function TransactionSummary({
  hash,
  status: txStatus,
  reason,
  blockNumber,
  timestamp,
  fee,
  feeRate,
  size,
  cycles,
  rgb,
  rgbStep,
  professional,
  onExport,
}: TransactionSummaryProps) {
  const { t } = useTranslation()
  const [detailTab, setDetailTab] = useState<'params' | 'raw' | null>(null)
  const { data: tipBlockNumber } = useLatestBlockNumberState()
  const formatConfirmation = useFormatConfirmation()
  const confirmations = tipBlockNumber != null && blockNumber != null ? tipBlockNumber - blockNumber : undefined
  const status = txStatus === 'proposed' ? 'pending' : txStatus
  const committed = status === 'committed'
  const state = committed || status === 'pending' || status === 'rejected' ? status : 'untracked'
  const StateIcon = { committed: CheckCircle2, pending: Clock3, rejected: XCircle, untracked: HelpCircle }[state]
  const confirmationLabel = confirmations != null && confirmations >= 0 ? formatConfirmation(confirmations) : '—'
  const statusLabel = committed ? confirmationLabel : t(`transaction.status_label.${state}.label`)
  const items: Metric[] = [
    {
      title: t('transaction.status'),
      tooltip: t('glossary.transaction_status'),
      content: (
        <span className={styles.status} data-status={state}>
          <StateIcon size={17} aria-hidden />
          {statusLabel}
        </span>
      ),
      contentTooltip: committed
        ? undefined
        : (state === 'rejected' && reason) || t(`transaction.status_label.${state}.tooltip`),
    },
  ]

  if (state !== 'untracked') {
    items.push(
      {
        title: t('block.block_height'),
        tooltip: t('glossary.block_height'),
        content:
          committed && blockNumber != null ? (
            <Link className={styles.block} to={`/block/${blockNumber}`}>
              {localeNumberString(blockNumber)}
            </Link>
          ) : (
            '—'
          ),
      },
      {
        title: t('block.timestamp'),
        wide: true,
        tooltip: t('glossary.timestamp'),
        content: committed ? timestamp : '—',
      },
    )
  }

  if (professional) {
    if (committed) {
      items.push({
        title: t('transaction.transaction_fee'),
        wide: true,
        content:
          fee != null ? (
            <div className={styles.fee}>
              <Capacity capacity={shannonToCkb(fee)} />
              {feeRate && (
                <small>
                  {t('transaction.fee_rate')} {feeRate} shannons/kB
                </small>
              )}
            </div>
          ) : (
            '—'
          ),
      })
    }

    items.push({ title: t('transaction.size'), content: size }, { title: t('transaction.cycles'), content: cycles })
  }

  if (rgbStep) {
    items.push({ title: 'RGB++', content: t(`rgbpp.transaction.step.${rgbStep}`) })
  }

  const tabs = [
    { key: 'params', label: t('transaction.transaction_parameters'), Icon: SlidersHorizontal },
    { key: 'raw', label: t('transaction.raw_transaction'), Icon: FileJson2 },
  ] as const

  return (
    <>
      <DetailHeader
        title={t('transaction.transaction')}
        kind="transaction"
        hash={hash}
        rightContent={rgb && <span className={styles.rgbPlus}>RGB++</span>}
      >
        <button
          type="button"
          title={t('transaction.export-transaction')}
          aria-label={t('transaction.export-transaction')}
          onClick={onExport}
        >
          <Download size={18} aria-hidden />
        </button>
      </DetailHeader>
      <section className={styles.transactionOverviewCard}>
        <MetricGrid kind="transaction" items={items} />
        {professional && (
          <>
            <div className={styles.toggles}>
              {tabs.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  aria-expanded={detailTab === key}
                  onClick={() => setDetailTab(current => (current === key ? null : key))}
                >
                  <Icon size={16} aria-hidden />
                  {label}
                  <ChevronDown size={16} aria-hidden />
                </button>
              ))}
            </div>
            {detailTab === 'params' && <TransactionParameters hash={hash} />}
            {detailTab === 'raw' && <RawTransactionView hash={hash} />}
          </>
        )}
      </section>
    </>
  )
}
