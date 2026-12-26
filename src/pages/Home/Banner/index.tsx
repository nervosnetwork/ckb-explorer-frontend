import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Database, Network } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from '../../../components/Link'
import config from '../../../config'
import { IS_MAINNET } from '../../../constants/common'
import { getKnowledgeSize } from './utils'
import styles from './index.module.scss'

const backupNodes = config.BACKUP_NODES.filter(Boolean)

export default function Banner() {
  const { t } = useTranslation()
  const { data: size } = useQuery(['backnode_tip_header'], ({ signal }) => getKnowledgeSize(backupNodes, signal), {
    enabled: IS_MAINNET && backupNodes.length > 0,
    refetchInterval: 12 * 1000,
    retry: false,
  })

  if (!IS_MAINNET) {
    return (
      <a className={styles.summary} href="https://www.fiber.world/" target="_blank" rel="noopener noreferrer">
        <Network size={16} />
        {t('navbar.fiber_network')}
        <ArrowUpRight size={15} />
      </a>
    )
  }

  return (
    <Link className={styles.summary} to="/charts/knowledge-size">
      <Database size={15} />
      {t('statistic.knowledge_size')}
      <strong>{size == null ? '—' : Math.floor(size).toLocaleString('en-US')} CKBytes</strong>
      <ArrowUpRight size={15} />
    </Link>
  )
}
