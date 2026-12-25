import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import BigNumber from 'bignumber.js'
import { ChartNoAxesCombined } from 'lucide-react'
import { explorerService, QuantumStats } from '../../services/ExplorerService'
import { compactCkb, formatPercent } from './format'
import { validDay } from './validation'
import styles from './index.module.scss'

const ranges = ['30d', '90d', 'all'] as const
const metrics = ['share', 'amount', 'addresses'] as const
type Metric = (typeof metrics)[number]

function valueFor(day: QuantumStats.HistoryItem, metric: Metric) {
  if (metric === 'share') return Number(day.circulationRatio)
  if (metric === 'amount') return new BigNumber(day.sphincsCapacity).shiftedBy(-8).toNumber()
  return day.sphincsAddressesCount
}

const Plot = ({ days, metric }: { days: QuantumStats.HistoryItem[]; metric: Metric }) => {
  const { t, i18n } = useTranslation()
  const [cursor, setCursor] = useState<number | null>(null)
  const values = days.map(day => valueFor(day, metric))
  const peak = Math.max(...values)
  // Keep the zero baseline, including when the selected period contains only zeros.
  const step = 10 ** Math.floor(Math.log10(peak || 1))
  const ceiling = peak === 0 ? 1 : Math.ceil(peak / step) * step
  const top = metric === 'addresses' ? Math.ceil(ceiling / 4) * 4 : ceiling
  const format = (value: number) => {
    if (metric === 'share') return formatPercent(value)
    if (metric === 'amount') return compactCkb(new BigNumber(value), i18n.language)
    return value.toLocaleString(i18n.language)
  }
  const last = days.length - 1
  const selected = cursor !== null && Number.isInteger(cursor) ? Math.max(0, Math.min(cursor, last)) : last
  const showYear = days[0].statDate.slice(0, 4) !== days[last].statDate.slice(0, 4)
  const y = (value: number) => 100 - (value / top) * 100
  const x = (index: number) => (index / last) * 100
  const line = values.map((value, index) => `${x(index)},${y(value)}`).join(' ')
  const readout = `${days[selected].statDate} · ${format(values[selected])}`
  return (
    <div className={styles.plot}>
      {[0, 1, 2, 3, 4].map(tick => (
        <div className={styles.gridLine} key={tick} style={{ bottom: `${tick * 25}%` }}>
          <span>{format((top * tick) / 4).replace(' CKB', '')}</span>
        </div>
      ))}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="quantum-area" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <polygon points={`0,100 ${line} 100,100`} fill="url(#quantum-area)" />
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className={styles.marker} style={{ left: `${x(selected)}%` }} data-active={cursor !== null}>
        <i style={{ top: `${y(values[selected])}%` }} />
      </div>
      <div className={styles.readout} style={{ left: `${x(selected)}%`, transform: `translateX(-${x(selected)}%)` }}>
        {readout}
      </div>
      <input
        type="range"
        aria-label={t(`quantum.${metric}`)}
        aria-valuetext={readout}
        min={0}
        max={last}
        value={selected}
        onChange={event => setCursor(event.currentTarget.valueAsNumber)}
        onPointerMove={event => {
          if (event.pointerType !== 'mouse') return
          const { left, width } = event.currentTarget.getBoundingClientRect()
          if (width <= 0) return
          setCursor(Math.round(((event.clientX - left) / width) * last))
        }}
        onPointerLeave={event => {
          if (event.pointerType === 'mouse') setCursor(null)
        }}
        onBlur={() => setCursor(null)}
      />
      <div className={styles.dates}>
        {[...new Set([0, Math.round(last / 4), Math.round(last / 2), Math.round((last * 3) / 4), last])].map(index => (
          <span key={days[index].statDate}>
            {showYear ? days[index].statDate.slice(0, 7) : days[index].statDate.slice(5).replace('-', '/')}
          </span>
        ))}
      </div>
    </div>
  )
}

const Trend = () => {
  const { t } = useTranslation()
  const [range, setRange] = useState<(typeof ranges)[number]>('30d')
  const [metric, setMetric] = useState<Metric>('share')
  const { data, isLoading, isError, refetch } = useQuery(['quantum-stats-history', range], async () => {
    const days = await explorerService.api.fetchQuantumStatsHistory(range)
    if (!Array.isArray(days) || !days.every(validDay)) throw new Error('Invalid quantum statistics history')
    return days
  })

  return (
    <section className={styles.trend}>
      <div className={styles.trendHead}>
        <h2>
          <ChartNoAxesCombined size={20} />
          {t('quantum.trend')}
        </h2>
        <div className={styles.ranges}>
          {ranges.map(r => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>
              {t(`quantum.range_${r}`)}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.metrics}>
        {metrics.map(m => (
          <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}>
            {t(`quantum.${m}`)}
          </button>
        ))}
      </div>
      {data && data.length > 1 ? (
        <Plot days={data} metric={metric} key={range} />
      ) : (
        <div className={styles.empty}>
          {isError ? (
            <button type="button" onClick={() => refetch()}>
              {t('quantum.retry')}
            </button>
          ) : (
            t(isLoading ? 'quantum.loading' : 'quantum.no_history')
          )}
        </div>
      )}
    </section>
  )
}

export default Trend
