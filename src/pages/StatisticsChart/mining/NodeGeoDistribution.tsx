import { lazy, Suspense } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import Loading from '../../../components/Loading/SmallLoading'
import { getPeers } from '../../../services/NodeProbService'
import { getPrimaryColor, IS_MAINNET } from '../../../constants/common'
import { buildNodeGeoData } from './nodeGeoData'
import styles from './nodeGeoDistribution.module.scss'

// The chart gallery only uses a thumbnail, so defer loading WebGL until the full page opens.
const NodeGeoGlobe = lazy(() => import('./NodeGeoGlobe'))

const fetchData = async () => {
  const peers = await getPeers()
  return { ...buildNodeGeoData(peers), total: peers.length }
}

export const NodeGeoDistribution = ({ isThumbnail = false }: { isThumbnail?: boolean }) => {
  const { t } = useTranslation()
  const { data, isLoading } = useQuery(['node distribution'], fetchData, { enabled: !isThumbnail })

  if (isThumbnail) {
    return (
      <div
        className={styles.thumbnail}
        style={{
          backgroundImage: `url(/images/chart/geo_cover_${IS_MAINNET ? 'mainnet' : 'testnet'}.png)`,
        }}
      />
    )
  }

  if (isLoading) return <Loading />
  if (!data) return <div role="alert">{t('statistic.node_geo.load_error')}</div>
  if (!data.points.length) return <div>{t('statistic.no_data')}</div>

  return (
    <Suspense fallback={<Loading />}>
      <NodeGeoGlobe data={data} color={getPrimaryColor()} />
    </Suspense>
  )
}

export default NodeGeoDistribution
