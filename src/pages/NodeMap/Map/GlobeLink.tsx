import { ArrowRight, Globe2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from '../../../components/Link'
import styles from './index.module.scss'

const GlobeLink = () => {
  const { t } = useTranslation()
  return (
    <Link to="/charts/node-geo-distribution" className={styles.globeLink} title={t('statistic.node_geo_distribution')}>
      <Globe2 size={18} aria-hidden="true" />
      {t('statistic.node_geo.globe_link')}
      <ArrowRight size={15} aria-hidden="true" />
    </Link>
  )
}

export default GlobeLink
