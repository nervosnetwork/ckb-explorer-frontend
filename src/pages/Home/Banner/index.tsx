import { useQuery } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { ArrowUpRight, Network } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from '../../../components/Link'
import { NumberTicker } from '../../../components/ui/NumberTicker'
import config from '../../../config'
import { ONE_HOUR_MILLISECOND } from '../../../constants/common'
import { explorerService } from '../../../services/ExplorerService'
import { getKnowledgeSize } from './utils'
import styles from './index.module.scss'

const backupNodes = config.BACKUP_NODES.filter(Boolean)

export function FiberLink() {
  const { t } = useTranslation()
  return (
    <a className={styles.summary} href="https://www.fiber.world/" target="_blank" rel="noopener noreferrer">
      <Network size={16} />
      {t('navbar.fiber_network')}
      <ArrowUpRight size={15} />
    </a>
  )
}

export default function Banner() {
  const { t } = useTranslation()
  const tip = useQuery(
    ['backnode_tip_header', config.CHAIN_TYPE],
    ({ signal }) => getKnowledgeSize(backupNodes, signal),
    {
      enabled: backupNodes.length > 0,
      refetchInterval: 12 * 1000,
      retry: false,
    },
  )

  // Share the chart's daily snapshot only when the network has no usable RPC.
  const showDaily = !backupNodes.length || tip.errorUpdatedAt > tip.dataUpdatedAt
  const { data: daily } = useQuery(
    ['SmartChartPage', 'fetchStatisticKnowledgeSize'],
    explorerService.api.fetchStatisticKnowledgeSize,
    {
      enabled: showDaily,
      select: rows => rows[rows.length - 1],
      staleTime: ONE_HOUR_MILLISECOND,
      refetchInterval: ONE_HOUR_MILLISECOND,
      retry: false,
    },
  )
  const size = showDaily ? daily?.knowledgeSize : tip.data

  return (
    <Link className={styles.knowledge} to="/charts/knowledge-size">
      <span>
        {t('statistic.knowledge_size')}
        {showDaily && daily && <time>{dayjs.unix(+daily.createdAtUnixtimestamp).format('YYYY-MM-DD')}</time>}
        <ArrowUpRight size={15} aria-hidden="true" />
      </span>
      <strong>
        <NumberTicker value={size == null ? null : Math.floor(size)} /> <small>CKBytes</small>
      </strong>
    </Link>
  )
}
