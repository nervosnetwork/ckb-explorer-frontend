import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Activity, ArrowLeft, Map as MapIcon, MousePointer2, Orbit, Pause, Play, RotateCcw } from 'lucide-react'
import * as echarts from 'echarts/core'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { Link } from '../../../components/Link'
import { useCurrentLanguage } from '../../../utils/i18n'
import 'echarts-gl/lib/component/globe'
import 'echarts-gl/lib/chart/lines3D'
import 'echarts-gl/lib/chart/scatter3D'
import type { GeoPoint, NodeGeoData } from './nodeGeoData'
import styles from './nodeGeoDistribution.module.scss'

echarts.use([TooltipComponent, CanvasRenderer])

const initialView = { alpha: 28, beta: 191, distance: 255 }

// Intercept both wheel events before zrender handles them on the child canvas.
// Leave ordinary scroll to the page, even when the globe fills the viewport.
function handleGlobeWheel(event: Event) {
  if (event instanceof MouseEvent && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
  } else {
    event.stopPropagation()
  }
}

type Props = {
  data: NodeGeoData & { total: number }
  color: string
}

const NodeGeoGlobe = ({ data, color }: Props) => {
  const { t } = useTranslation()
  const language = useCurrentLanguage()
  const countLabel = t('statistic.node_count')
  const container = useRef<HTMLDivElement>(null)
  const [animated, setAnimated] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [showArcs, setShowArcs] = useState(true)
  const [supported] = useState(() => Boolean(document.createElement('canvas').getContext('webgl')))
  const mapped = useMemo(() => data.points.reduce((sum, point) => sum + point.count, 0), [data.points])
  const resetView = () => {
    if (container.current) {
      echarts.getInstanceByDom(container.current)?.setOption({ globe: { viewControl: initialView } })
    }
  }

  useEffect(() => {
    const element = container.current
    if (!element) return
    const current = echarts.getInstanceByDom(element)
    const chart =
      current ?? echarts.init(element, undefined, { devicePixelRatio: Math.min(window.devicePixelRatio, 1.5) })
    const option = {
      animation: false,
      tooltip: {
        renderMode: 'richText',
        confine: true,
        backgroundColor: '#0b1929',
        borderColor: color,
        textStyle: { color: '#eef5fc' },
        formatter: ({ data: point }: { data: GeoPoint }) =>
          `${point.name || point.value.join(', ')}\n${countLabel}  ${point.count}`,
      },
      globe: {
        baseTexture: '/images/chart/earth.jpg',
        shading: 'lambert',
        light: {
          main: { intensity: 0.85, alpha: 40, beta: 135, shadow: false },
          ambient: { intensity: 0.45 },
        },
        atmosphere: { show: true, color: '#558bca', offset: 2, glowPower: 6 },
        temporalSuperSampling: { enable: false },
        postEffect: { enable: false },
        viewControl: {
          // Preserve zoom and rotation when new data arrives.
          ...(current ? {} : initialView),
          autoRotate: animated,
          autoRotateSpeed: 1,
          minDistance: 30,
          maxDistance: 550,
        },
        silent: true,
      },
      series: [
        {
          type: 'lines3D',
          coordinateSystem: 'globe',
          silent: true,
          blendMode: 'lighter',
          effect: {
            show: animated && showArcs && data.lines.length > 0,
            trailWidth: 1.5,
            trailLength: 0.14,
            trailOpacity: 0.8,
            constantSpeed: 14,
          },
          lineStyle: { width: 1, color, opacity: 0.15 },
          data: showArcs ? data.lines : [],
        },
        {
          type: 'scatter3D',
          coordinateSystem: 'globe',
          itemStyle: { color, opacity: 0.95 },
          emphasis: { label: { show: false } },
          data: data.points,
        },
      ],
    }
    // ECharts' built-in option types do not include echarts-gl series.
    chart.setOption(option as echarts.EChartsCoreOption)
  }, [data, color, countLabel, animated, showArcs])

  useEffect(() => {
    const element = container.current
    if (!element) return
    const chart = echarts.getInstanceByDom(element)
    const resize = () => chart?.resize()
    element.addEventListener('wheel', handleGlobeWheel, { capture: true, passive: false })
    element.addEventListener('mousewheel', handleGlobeWheel, { capture: true, passive: false })
    window.addEventListener('resize', resize)
    return () => {
      element.removeEventListener('wheel', handleGlobeWheel, true)
      element.removeEventListener('mousewheel', handleGlobeWheel, true)
      window.removeEventListener('resize', resize)
      chart?.dispose()
    }
  }, [])

  return (
    <section className={styles.map} lang={language} aria-label={t('statistic.node_geo_distribution')}>
      {supported ? (
        <div className={styles.container} ref={container} />
      ) : (
        <p className={styles.warning} role="alert">
          {t('statistic.node_geo.unavailable')}
        </p>
      )}
      <div className={styles.heading}>
        <h1>{t('statistic.node_geo_distribution')}</h1>
        <Link to="/nodes-map" className={styles.mapLink} title={t('navbar.nodes_map')}>
          <ArrowLeft size={15} aria-hidden="true" />
          <MapIcon size={18} aria-hidden="true" />
          {t('statistic.node_geo.map_link')}
        </Link>
      </div>

      <div className={styles.summary}>
        <div className={styles.eyebrow}>
          <Activity size={15} aria-hidden="true" />
          {t('statistic.node_geo.overview')}
        </div>
        <div>
          <div className={styles.metric}>
            {mapped.toLocaleString(language)}
            <span> / {data.total.toLocaleString(language)}</span>
          </div>
          {t('statistic.node_geo.located')}
        </div>
        <div>
          <div className={styles.metric}>{data.points.length.toLocaleString(language)}</div>
          {t('statistic.node_geo.locations')}
        </div>
      </div>

      {supported && (
        <div className={styles.bottom}>
          <div className={styles.legend}>
            <span className={styles.dotSample} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {t('statistic.node_geo.legend')}
          </div>
          <div className={styles.buttons} role="group" aria-label={t('statistic.node_geo.controls')}>
            <button type="button" onClick={() => setAnimated(value => !value)}>
              {animated ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
              {animated ? t('statistic.node_geo.pause') : t('statistic.node_geo.play')}
            </button>
            <button type="button" aria-pressed={showArcs} onClick={() => setShowArcs(value => !value)}>
              <Orbit aria-hidden="true" />
              {t('statistic.node_geo.arcs')}
              <span className={styles.toggle} aria-hidden="true" />
            </button>
            <button
              type="button"
              title={t('statistic.node_geo.reset')}
              aria-label={t('statistic.node_geo.reset')}
              onClick={resetView}
            >
              <RotateCcw aria-hidden="true" />
            </button>
          </div>
          <div className={styles.hint}>
            <MousePointer2 size={15} aria-hidden="true" />
            {t('statistic.node_geo.hint')}
          </div>
        </div>
      )}
    </section>
  )
}

export default NodeGeoGlobe
