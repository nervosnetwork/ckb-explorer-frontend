import type { UseQueryResult } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { useResizeDetector } from 'react-resize-detector'
import ChartNoDataImage from '../../assets/chart_no_data_white.png'
import { Link } from '../../components/Link'
import SmallLoading from '../../components/Loading/SmallLoading'
import { QueryError } from '../../components/QueryResult'
import { useIsExtraLarge } from '../../hooks'
import styles from './HomeChart.module.scss'

interface HomeChartProps {
  title: string
  to: string
  query: Pick<UseQueryResult, 'isLoading' | 'isError' | 'refetch'>
  points: { timestamp: number; value: number }[]
  formatValue: (value: number) => string
}

// Choose round tick values and leave room on both sides of a flat series.
function getTicks(values: number[]) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  // Nearly identical large hash rates can round to the same tick at display precision.
  const magnitude = Math.max(Math.abs(min), Math.abs(max))
  const padding = max - min <= magnitude * 1e-10 ? magnitude * 0.05 || 1 : 0
  const target = (max - min + 2 * padding) / 5
  const unit = 10 ** Math.floor(Math.log10(target))
  const step = ([1, 2, 3, 5].find(n => n * unit >= target) ?? 10) * unit
  const first = Math.floor((min - padding) / step)
  const last = Math.ceil((max + padding) / step)
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)))
}

export default function HomeChart({ title, to, query, points, formatValue }: HomeChartProps) {
  const height = useIsExtraLarge() ? 136 : 190
  const { ref, width = 320 } = useResizeDetector<HTMLDivElement>({ handleHeight: false })
  const values = points.map(point => point.value).filter(Number.isFinite)
  if (!values.length) {
    let content = <img src={ChartNoDataImage} alt="chart no data" />
    if (query.isLoading) content = <SmallLoading isWhite />
    if (query.isError) content = <QueryError onRetry={() => query.refetch()} />
    return (
      <div ref={ref} className={styles.chartLoadingPanel}>
        {content}
      </div>
    )
  }

  const ticks = getTicks(values)
  const labels = ticks.map(formatValue)
  const left = Math.max(...labels.map(label => label.length)) * 7 + 14
  const right = Math.max(left + 1, width - 19)
  const top = 28
  const bottom = height - 24
  const last = points.length - 1
  const x = (i: number) => left + (right - left) * (last ? i / last : 0.5)
  const y = (v: number) => bottom - ((v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0])) * (bottom - top)
  const intervals = Math.min(last, Math.max(1, Math.floor((right - left) / 50)))
  const dates = Array.from({ length: intervals + 1 }, (_, i) => Math.round((i * last) / (intervals || 1)))

  // Restart the line after gaps instead of connecting unrelated samples.
  const isolated: number[] = []
  const path = points.map(({ value }, i) => {
    if (!Number.isFinite(value)) return ''
    const command = Number.isFinite(points[i - 1]?.value) ? 'L' : 'M'
    if (command === 'M' && !Number.isFinite(points[i + 1]?.value)) isolated.push(i)
    return `${command}${x(i).toFixed(2)} ${y(value).toFixed(2)}`
  })

  return (
    <div ref={ref}>
      <Link to={to} aria-label={title}>
        <svg className={styles.chart} width="100%" height={height} role="img" aria-label={title}>
          <text x={5} y={15} fontFamily="Lato" fontWeight="lighter">
            {title}
          </text>
          {ticks.map((tick, i) => (
            <g key={tick} transform={`translate(0 ${y(tick)})`}>
              <text x={left - 8} dy="0.35em" textAnchor="end">
                {labels[i]}
              </text>
              <line x1={left} x2={right} stroke="white" strokeOpacity={i ? 0.1 : 1} />
            </g>
          ))}
          {dates.map(i => (
            <text key={i} x={x(i)} y={height - 5} textAnchor="middle">
              {dayjs(points[i].timestamp * 1000).format('MM/DD')}
            </text>
          ))}
          <path d={path.join('')} stroke="white" fill="none" />
          {isolated.map(i => (
            <circle key={i} cx={x(i)} cy={y(points[i].value)} r={2} />
          ))}
        </svg>
      </Link>
    </div>
  )
}
