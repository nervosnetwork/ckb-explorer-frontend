import { useQuery } from '@tanstack/react-query'
import { BarChartIcon } from '@radix-ui/react-icons'
import { useTranslation } from 'react-i18next'
import React, { useState, useCallback, useEffect } from 'react'
import { Link } from '../../../components/Link'
import config from '../../../config'
import styles from './index.module.scss'
import { getKnowledgeSize } from './utils'
import { NumberTicker } from '../../../components/ui/NumberTicker'
import { IS_MAINNET } from '../../../constants/common'
import HardforkBanner from './Hardfork'
import ForceBridge from './ForceBridge'
import Tooltip from '../../../components/Tooltip'

const backupNodes = config.BACKUP_NODES.filter(Boolean)

// 定义轮播图内容类型
type BannerItem = {
  key: string
  component: React.ReactNode
  isHidden?: boolean
}

export default () => {
  const [t] = useTranslation()
  const { data: size } = useQuery(['backnode_tip_header'], ({ signal }) => getKnowledgeSize(backupNodes, signal), {
    enabled: IS_MAINNET && backupNodes.length > 0,
    refetchInterval: 12 * 1000,
    retry: false,
  })

  const banners: BannerItem[] = [
    {
      key: 'hardfork',
      component: <HardforkBanner />,
      isHidden: true,
    },
    {
      key: 'knowledge',
      component: (
        <div className={styles.root}>
          <div className={styles.knowledgeBase}>
            <span>Knowledge Size</span>
            <br />
            <div className={styles.ticker}>
              <NumberTicker value={size ? +size : null} />
              <span>CKBytes</span>
              <Link to="/charts/knowledge-size">
                <BarChartIcon color="white" />
              </Link>
            </div>
          </div>
        </div>
      ),
      isHidden: !IS_MAINNET,
    },
    {
      key: 'force-bridge',
      component: <ForceBridge />,
      isHidden: true,
    },
    {
      key: 'fiber',
      component: (
        <div className={styles.fiberBanner}>
          <div className={styles.slogan}>
            <h1>{t(`banner.fiber_title`)}</h1>
            <h3>{t(`banner.fiber_subtitle`)}</h3>
          </div>
          <div className={styles.links}>
            <Link to="https://www.fiber.world/" target="_blank" rel="noopener noreferrer">
              <span>{t(`banner.learn_more`)}</span>
            </Link>
            <Tooltip
              trigger={
                <Link
                  to="/fiber/graph/nodes"
                  aria-disabled
                  onClick={(e: React.SyntheticEvent<HTMLAnchorElement>) => {
                    e.preventDefault()
                  }}
                >
                  <span>{t('banner.find_nodes')}</span>
                </Link>
              }
            >
              {t('banner.coming_soon')}
            </Tooltip>
          </div>
        </div>
      ),
      isHidden: IS_MAINNET,
    },
  ].filter(b => !b.isHidden)

  const [currentIndex, setCurrentIndex] = useState(0)
  const [exitingIndex, setExitingIndex] = useState<number | null>(null)

  const goToBanner = useCallback(
    (index: number) => {
      if (banners.length <= 1) return

      if (exitingIndex !== null) return
      if (index === currentIndex) return

      setExitingIndex(currentIndex)
      setCurrentIndex(index)
    },
    [currentIndex, banners.length, exitingIndex],
  )

  useEffect(() => {
    if (banners.length <= 1) return

    if (exitingIndex !== null) {
      const timer = setTimeout(() => setExitingIndex(null), 800)
      return () => clearTimeout(timer)
    }

    const timer = setTimeout(() => goToBanner((currentIndex + 1) % banners.length), 7000)
    return () => clearTimeout(timer)
  }, [goToBanner, currentIndex, banners.length, exitingIndex])

  return (
    <div className={styles.bannerCarousel}>
      <div className={styles.bannerContainer}>
        {banners.map((banner, index) => {
          const isActive = index === currentIndex || index === exitingIndex
          if (!isActive) return null

          return (
            <div
              key={banner.key}
              className={`
                ${styles.bannerItem}
                ${index === currentIndex ? styles.currentBanner : ''}
                ${index === exitingIndex ? styles.exitingBanner : ''}
              `}
            >
              {banner.component}
              {index === exitingIndex && <div className={styles.pixelDissolve} />}
            </div>
          )
        })}
      </div>

      {banners.length > 1 && (
        <div className={styles.carouselDots}>
          {banners.map((banner, index) => (
            <div
              key={banner.key}
              className={`${styles.dot} ${index === currentIndex ? styles.activeDot : ''}`}
              onClick={() => goToBanner(index)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
