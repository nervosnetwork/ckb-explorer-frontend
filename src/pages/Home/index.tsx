import { FC, lazy, memo, Suspense, useRef, ReactNode } from 'react'
import { Activity, ArrowLeftRight, ArrowRight, Box, Boxes, Clock3, Cpu, Gauge, Layers, Timer, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from '../../components/Link'
import NetworkArt from './NetworkArt'
import Content from '../../components/Content'
import { QueryResult } from '../../components/QueryResult'
import { parseTime, parseTimeNoSecond } from '../../utils/date'
import { DELAY_BLOCK_NUMBER, EPOCHS_PER_HALVING } from '../../constants/common'
import { localeNumberString, handleHashRate, handleDifficulty } from '../../utils/number'
import { handleBigNumber } from '../../utils/string'
import { isMainnet } from '../../utils/chain'
import { BlockCardItem, TransactionCardItem } from './TableCard'
import Loading from '../../components/Loading/SmallLoading'
import { useElementIntersecting, useIsMobile } from '../../hooks'
import { useNodeLatestData } from '../../hooks/block'
import Banner, { FiberLink } from './Banner'
import { HalvingBanner } from './Banner/HalvingBanner'
import Search from '../../components/Search'
import styles from './index.module.scss'
import { useLatestBlockNumberState, useStatisticsState } from '../../services/ExplorerService'
import { useShowSearchBarInHeader } from '../../components/Header'
import type { HomeLists } from './route'

const AverageBlockTimeChart = lazy(() => import(/* webpackChunkName: "home-charts" */ './AverageBlockTimeChart'))
const HashRateChart = lazy(() => import(/* webpackChunkName: "home-charts" */ './HashRateChart'))

function Metric({
  icon,
  label,
  value,
  children,
}: {
  icon: ReactNode
  label: string
  value: string
  children?: ReactNode
}) {
  return (
    <div className={styles.metric}>
      <dt>
        {icon}
        {label}
      </dt>
      <dd>
        {value}
        {children}
      </dd>
    </div>
  )
}

const headerOffset = { rootMargin: '-64px 0px 0px' }
const SearchHero = memo(({ showSummary }: { showSummary: boolean }) => {
  const { t } = useTranslation()
  const ref = useRef<HTMLDivElement>(null)
  const visible = useElementIntersecting(ref, headerOffset, true)
  useShowSearchBarInHeader(!visible)
  return (
    <div className={styles.hero} data-knowledge={showSummary}>
      <div className="container">
        <div className={styles.art}>
          <NetworkArt />
        </div>
        <div className={styles.intro}>
          <h1>{t('common.ckb_explorer')}</h1>
          <div ref={ref} className={styles.search}>
            <Search hasButton hero />
          </div>
          {!isMainnet() && <FiberLink />}
        </div>
        {showSummary && <Banner />}
      </div>
    </div>
  )
})

function SectionHeader({ title, to, children }: { title: string; to: string; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className={styles.feedHeading}>
      <h2>
        {children}
        {title}
      </h2>
      <Link to={to}>
        {t('common.view_all')} <ArrowRight size={15} />
      </Link>
    </div>
  )
}

const BlockList: FC<{
  blocks: {
    number: number
    timestamp: number
    liveCellChanges: string
    reward: string
    transactionsCount: number
    minerHash: string
  }[]
}> = memo(({ blocks }) => {
  return blocks.length > 0 ? (
    <>
      {blocks.map((block, index) => (
        <BlockCardItem key={block.number} block={block} isDelayBlock={index < DELAY_BLOCK_NUMBER} />
      ))}
    </>
  ) : (
    <Loading />
  )
})

const TransactionList: FC<{
  transactions: {
    transactionHash: string
    blockNumber: string | number
    blockTimestamp: string | number
    capacityInvolved: string
    liveCellChanges: string
  }[]
  tipBlockNumber: number | undefined
}> = memo(({ transactions, tipBlockNumber }) => {
  return transactions.length > 0 ? (
    <>
      {transactions.map(transaction => (
        <TransactionCardItem
          key={transaction.transactionHash}
          transaction={transaction}
          tipBlockNumber={tipBlockNumber}
        />
      ))}
    </>
  ) : (
    <Loading />
  )
})

export default function Home({ lists }: { lists: HomeLists }) {
  const isMobile = useIsMobile()
  const { t } = useTranslation()
  const { data: tipBlockNumber, isError: tipError } = useLatestBlockNumberState()
  const { data: statistics, isError: statisticsError } = useStatisticsState()

  const { nodeConnectModeActivated, blocksQuery, transactionsQuery, rowCount } = lists
  const { blocks: nodeLatestBlocks, transactions: nodeLatestTransactions } = useNodeLatestData(rowCount)

  // Only the visible HalvingBanner needs to load the epoch's first block for its countdown.
  const currentEpoch = Number(statistics?.epochInfo.epochNumber)
  const targetEpoch = EPOCHS_PER_HALVING
  const isHalvingHidden =
    !currentEpoch ||
    (currentEpoch > targetEpoch + 6 && // 6 epochs(1 day) after halving
      currentEpoch < targetEpoch + EPOCHS_PER_HALVING - 180) // 180 epochs(30 days) before next halving

  const showHalving = isMainnet() && !isHalvingHidden
  const epoch = statistics?.epochInfo
  const height = tipBlockNumber ?? statistics?.tipBlockNumber
  return (
    <Content>
      {showHalving && <HalvingBanner />}
      <SearchHero showSummary={!showHalving} />
      <div className={`container ${styles.dashboard}`}>
        {!nodeConnectModeActivated && (
          <>
            {(statisticsError || tipError) && (
              <div className={styles.retrying} role="status">
                {t('common.stats_retrying')}
              </div>
            )}
            <dl className={styles.metrics}>
              <Metric
                icon={<Box />}
                label={t('blockchain.latest_block')}
                value={height == null ? '—' : localeNumberString(height)}
              />
              <Metric
                icon={<Clock3 />}
                label={t('blockchain.average_block_time')}
                value={statistics ? parseTime(Number(statistics.averageBlockTime)) : '—'}
              >
                {!isMobile && (
                  <Suspense fallback={null}>
                    <AverageBlockTimeChart />
                  </Suspense>
                )}
              </Metric>
              <Metric
                icon={<Cpu />}
                label={t('blockchain.hash_rate')}
                value={statistics ? handleHashRate(Number(statistics.hashRate) * 1000) : '—'}
              >
                {!isMobile && (
                  <Suspense fallback={null}>
                    <HashRateChart />
                  </Suspense>
                )}
              </Metric>
              <Metric
                icon={<Gauge />}
                label={t('blockchain.difficulty')}
                value={statistics ? handleDifficulty(statistics.currentEpochDifficulty) : '—'}
              />
              <Metric icon={<Layers />} label={t('blockchain.epoch')} value={epoch?.epochNumber ?? '—'}>
                {epoch && (
                  <small>
                    {epoch.index} / {epoch.epochLength}
                  </small>
                )}
              </Metric>
              <Metric
                icon={<Timer />}
                label={t('blockchain.estimated_epoch_time')}
                value={statistics ? parseTimeNoSecond(Number(statistics.estimatedEpochTime)) : '—'}
              />
              <Metric
                icon={<Zap />}
                label={t('blockchain.transactions_per_minute')}
                value={statistics ? handleBigNumber(statistics.transactionsCountPerMinute, 2) : '—'}
              />
              <Metric
                icon={<Activity />}
                label={t('blockchain.transactions_last_24hrs')}
                value={statistics ? handleBigNumber(statistics.transactionsLast24Hrs, 2) : '—'}
              />
            </dl>
          </>
        )}
        <div className={styles.feeds}>
          <section className={styles.feed}>
            <SectionHeader title={t('home.latest_blocks')} to="/block/list">
              <Boxes />
            </SectionHeader>
            {nodeConnectModeActivated ? (
              <BlockList blocks={nodeLatestBlocks} />
            ) : (
              <QueryResult query={blocksQuery} loadingRender={() => <Loading />}>
                {blocks => (blocks.length ? <BlockList blocks={blocks} /> : <div>{t('common.no_data')}</div>)}
              </QueryResult>
            )}
          </section>
          <section className={styles.feed}>
            <SectionHeader title={t('home.latest_transactions')} to="/transaction/list">
              <ArrowLeftRight />
            </SectionHeader>
            {nodeConnectModeActivated ? (
              <TransactionList transactions={nodeLatestTransactions} tipBlockNumber={tipBlockNumber} />
            ) : (
              <QueryResult query={transactionsQuery} loadingRender={() => <Loading />}>
                {transactions =>
                  transactions.length ? (
                    <TransactionList transactions={transactions} tipBlockNumber={tipBlockNumber} />
                  ) : (
                    <div>{t('common.no_data')}</div>
                  )
                }
              </QueryResult>
            )}
          </section>
        </div>
      </div>
    </Content>
  )
}
