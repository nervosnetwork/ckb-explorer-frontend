import { Component, lazy, ReactNode, Suspense, useRef } from 'react'
import 'default-passive-events'
import { useTranslation } from 'react-i18next'
import Content from '../../components/Content'
import SmallLoading from '../../components/Loading/SmallLoading'
import { useElementIntersecting, useIsMobile } from '../../hooks'
import { HelpTip } from '../../components/HelpTip'
import { Link } from '../../components/Link'
import { QueryError } from '../../components/QueryResult'
import styles from './index.module.scss'

const DifficultyHashRateChart = lazy(() => import('./mining/DifficultyHashRate'))
const DifficultyUncleRateEpochChart = lazy(() => import('./mining/DifficultyUncleRateEpoch'))
const TransactionCountChart = lazy(() => import('./activities/TransactionCount'))
const AddressCountChart = lazy(() => import('./activities/AddressCount'))
const KnowledgeSizeChart = lazy(() => import('./activities/KnowledgeSize'))
const CellCountChart = lazy(() => import('./activities/CellCount'))
const CkbHodlWaveChart = lazy(() => import('./activities/CkbHodlWave'))
const TotalDaoDepositChart = lazy(() => import('./nervosDao/TotalDaoDeposit'))
const AddressBalanceRankChart = lazy(() => import('./activities/AddressBalanceRank'))
const DifficultyChart = lazy(() => import('./mining/Difficulty'))
const HashRateChart = lazy(() => import('./mining/HashRate'))
const UncleRateChart = lazy(() => import('./mining/UncleRate'))
const BalanceDistributionChart = lazy(() => import('./activities/BalanceDistribution'))
const ContractResourceDistributedChart = lazy(() => import('./activities/ContractResourceDistributed'))
const ActiveAddressesChart = lazy(() => import('./activities/ActiveAddressesChart'))
const AssetActivityChart = lazy(() => import('./activities/AssetActivity'))
const TxFeeHistoryChart = lazy(() => import('./activities/TxFeeHistory'))
const BlockTimeDistributionChart = lazy(() => import('./block/BlockTimeDistribution'))
const EpochTimeDistributionChart = lazy(() => import('./block/EpochTimeDistribution'))
const NewDaoDepositChart = lazy(() => import('./nervosDao/NewDaoDeposit'))
const CirculationRatioChart = lazy(() => import('./nervosDao/CirculationRatio'))
const AverageBlockTimeChart = lazy(() => import('./block/AverageBlockTime'))
const TotalSupplyChart = lazy(() => import('./monetary/TotalSupply'))
const AnnualPercentageCompensationChart = lazy(() => import('./monetary/AnnualPercentageCompensation'))
const SecondaryIssuanceChart = lazy(() => import('./monetary/SecondaryIssuance'))
const InflationRateChart = lazy(() => import('./monetary/InflationRate'))
const LiquidityChart = lazy(() => import('./monetary/Liquidity'))
const MinerAddressDistributionChart = lazy(() => import('./mining/MinerAddressDistribution'))
const MinerVersionDistributionChart = lazy(() => import('./mining/MinerVersionDistribution'))
const NodeCountryDistributionChart = lazy(() => import('./mining/NodeCountryDistribution'))
const NodeGeoDistributionChart = lazy(() => import('./mining/NodeGeoDistribution'))

interface ChartData {
  title: string
  chart: ReactNode
  path: string
  description?: string
}

interface ChartCategory {
  category: string
  charts: ChartData[]
}

const ChartTitle = ({ chartData }: { chartData: ChartData }) => (
  <div className="chartCardTitlePenal">
    <div className="chartCardTitle">{chartData.title}</div>
    {chartData.description && <HelpTip iconProps={{ alt: 'chart help' }}>{chartData.description}</HelpTip>}
  </div>
)

// A failed chunk should not take down the other charts or their detail links.
class Thumbnail extends Component<{ children: ReactNode }, { failed: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    const { failed } = this.state
    const { children } = this.props
    return failed ? <QueryError /> : <Suspense fallback={<SmallLoading />}>{children}</Suspense>
  }
}

// Keep one extra row mounted on each side of the viewport for smooth scrolling.
const thumbnailOptions = { rootMargin: '260px 0px' }

const ChartCard = ({ chartData, isMobile }: { chartData: ChartData; isMobile: boolean }) => {
  const cardRef = useRef<HTMLDivElement>(null)
  const nearViewport = useElementIntersecting(cardRef, thumbnailOptions, typeof IntersectionObserver === 'undefined')
  return (
    <div className={styles.chartCardPanel} ref={cardRef}>
      {isMobile && <ChartTitle chartData={chartData} />}
      <Link to={chartData.path}>
        {!isMobile && <ChartTitle chartData={chartData} />}
        <div className="chartCardBody">{nearViewport && <Thumbnail>{chartData.chart}</Thumbnail>}</div>
      </Link>
    </div>
  )
}

const useChartsData = () => {
  const { t } = useTranslation()
  return (): ChartCategory[] => [
    {
      category: t('statistic.category_activities'),
      charts: [
        {
          title: `${t('statistic.top_50_holders')}`,
          chart: <AddressBalanceRankChart isThumbnail />,
          path: '/charts/address-balance-rank',
          description: t('statistic.balance_ranking_description'),
        },
        {
          title: `${t('statistic.transaction_count')}`,
          chart: <TransactionCountChart isThumbnail />,
          path: '/charts/transaction-count',
        },
        {
          title: `${t('statistic.address_count')}`,
          chart: <AddressCountChart isThumbnail />,
          path: '/charts/address-count',
          description: t('statistic.address_count_description'),
        },
        {
          title: t('statistic.cell_count'),
          chart: <CellCountChart isThumbnail />,
          path: '/charts/cell-count',
        },
        {
          title: t('statistic.ckb_hodl_wave'),
          chart: <CkbHodlWaveChart isThumbnail />,
          path: '/charts/ckb-hodl-wave',
        },
        {
          title: `${t('statistic.balance_distribution')}`,
          chart: <BalanceDistributionChart isThumbnail />,
          path: '/charts/balance-distribution',
          description: t('statistic.balance_distribution_description'),
        },
        {
          title: `${t('statistic.tx_fee_history')}`,
          chart: <TxFeeHistoryChart isThumbnail />,
          path: '/charts/tx-fee-history',
          description: t('statistic.tx_fee_description'),
        },
        {
          title: `${t('statistic.contract_resource_distributed')}`,
          chart: <ContractResourceDistributedChart isThumbnail />,
          path: '/charts/contract-resource-distributed',
          description: t('statistic.contract_resource_distributed_description'),
        },
        {
          title: `${t('statistic.active_addresses')}`,
          chart: <ActiveAddressesChart isThumbnail />,
          path: '/charts/active-addresses',
          description: t('statistic.active_addresses_description'),
        },
        {
          title: t('statistic.asset_activity'),
          chart: <AssetActivityChart isThumbnail />,
          path: '/charts/asset-activity',
          description: t('statistic.asset_activity_description'),
        },
        {
          title: `${t('statistic.knowledge_size')}`,
          chart: <KnowledgeSizeChart isThumbnail />,
          path: '/charts/knowledge-size',
          description: t('statistic.knowledge_size'),
        },
      ],
    },
    {
      category: t('statistic.category_block'),
      charts: [
        {
          title: `${t('statistic.block_time_distribution')}`,
          chart: <BlockTimeDistributionChart isThumbnail />,
          path: '/charts/block-time-distribution',
          description: t('statistic.block_time_distribution_description'),
        },
        {
          title: `${t('statistic.epoch_time_distribution')}`,
          chart: <EpochTimeDistributionChart isThumbnail />,
          path: '/charts/epoch-time-distribution',
          description: t('statistic.epoch_time_distribution_description'),
        },
        {
          title: `${t('statistic.average_block_time')}`,
          chart: <AverageBlockTimeChart isThumbnail />,
          path: '/charts/average-block-time',
          description: t('statistic.average_block_time_description'),
        },
      ],
    },
    {
      category: t('statistic.category_mining'),
      charts: [
        {
          title: `${t('block.difficulty')} & ${t('block.hash_rate')} & ${t('block.uncle_rate')}`,
          chart: <DifficultyHashRateChart isThumbnail />,
          path: '/charts/difficulty-hash-rate',
        },
        {
          title: `${t('block.epoch_time')} & ${t('block.epoch_length')}`,
          chart: <DifficultyUncleRateEpochChart isThumbnail />,
          path: '/charts/epoch-time-length',
        },
        {
          title: `${t('block.difficulty')}`,
          chart: <DifficultyChart isThumbnail />,
          path: '/charts/difficulty',
        },
        {
          title: `${t('block.hash_rate')}`,
          chart: <HashRateChart isThumbnail />,
          path: '/charts/hash-rate',
          description: t('glossary.hash_rate'),
        },
        {
          title: `${t('block.uncle_rate')}`,
          chart: <UncleRateChart isThumbnail />,
          path: '/charts/uncle-rate',
          description: t('statistic.uncle_rate_description'),
        },
        {
          title: `${t('statistic.miner_addresses_rank')}`,
          chart: <MinerAddressDistributionChart isThumbnail />,
          path: '/charts/miner-address-distribution',
        },
        {
          title: `${t('statistic.miner_version_distribution')}`,
          chart: <MinerVersionDistributionChart isThumbnail />,
          path: '/charts/miner-version-distribution',
        },
        {
          title: `${t('statistic.node_country_distribution')}`,
          chart: <NodeCountryDistributionChart isThumbnail />,
          path: '/charts/node-country-distribution',
        },
        {
          title: `${t('statistic.node_geo_distribution')}`,
          chart: <NodeGeoDistributionChart isThumbnail />,
          path: '/charts/node-geo-distribution',
        },
      ],
    },
    {
      category: t('blockchain.nervos_dao'),
      charts: [
        {
          title: `${t('statistic.total_dao_deposit_title')}`,
          chart: <TotalDaoDepositChart isThumbnail />,
          path: '/charts/total-dao-deposit',
          description: t('statistic.total_dao_deposit_description'),
        },
        {
          title: `${t('statistic.new_dao_deposit_title')}`,
          chart: <NewDaoDepositChart isThumbnail />,
          path: '/charts/new-dao-deposit',
        },
        {
          title: `${t('statistic.circulation_ratio')}`,
          chart: <CirculationRatioChart isThumbnail />,
          path: '/charts/circulation-ratio',
          description: t('statistic.deposit_to_circulation_ratio_description'),
        },
      ],
    },
    {
      category: t('statistic.category_monetary'),
      charts: [
        {
          title: `${t('statistic.total_supply')}`,
          chart: <TotalSupplyChart isThumbnail />,
          path: '/charts/total-supply',
          description: t('statistic.total_supply_description'),
        },
        {
          title: `${t('statistic.nominal_apc')}`,
          chart: <AnnualPercentageCompensationChart isThumbnail />,
          path: '/charts/nominal-apc',
          description: t('statistic.nominal_rpc_description'),
        },
        {
          title: `${t('nervos_dao.secondary_issuance')}`,
          chart: <SecondaryIssuanceChart isThumbnail />,
          path: '/charts/secondary-issuance',
          description: t('statistic.secondary_issuance_description'),
        },
        {
          title: `${t('statistic.inflation_rate')}`,
          chart: <InflationRateChart isThumbnail />,
          path: '/charts/inflation-rate',
          description: t('statistic.inflation_rate_description'),
        },
        {
          title: `${t('statistic.liquidity')}`,
          chart: <LiquidityChart isThumbnail />,
          path: '/charts/liquidity',
        },
      ],
    },
  ]
}

export default () => {
  const { t } = useTranslation()
  const chartsData = useChartsData()
  const isMobile = useIsMobile()
  return (
    <Content>
      <div className={`${styles.chartsContent} container`}>
        <div className={styles.chartsTitle}>{t('statistic.charts_title')}</div>
        {chartsData().map(chartData => (
          <div className={styles.chartsPanel} key={chartData.category}>
            <div className="chartsCategoryTitle">{chartData.category}</div>
            <div className="chartsCategoryPanel">
              {chartData.charts.map(chart => (
                <ChartCard chartData={chart} isMobile={isMobile} key={chart.path} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Content>
  )
}
