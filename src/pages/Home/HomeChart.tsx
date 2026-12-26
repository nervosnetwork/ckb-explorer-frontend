import type { UseQueryResult } from '@tanstack/react-query'
import dayjs from 'dayjs'
import ChartNoDataImage from '../../assets/chart_no_data_white.png'
import { Link } from '../../components/Link'
import SmallLoading from '../../components/Loading/SmallLoading'
import { QueryError } from '../../components/QueryResult'
import styles from './HomeChart.module.scss'

interface HomeChartProps {
  title: string
  to: string
  query: Pick<UseQueryResult, 'isLoading' | 'isError' | 'refetch'>
  points: { timestamp: number; value: number }[]
  formatValue: (value: number) => string
}

export default function HomeChart({ title, to, query, points, formatValue }: HomeChartProps) {
  const values = points.map(point => point.value).filter(Number.isFinite)
  if (!values.length) {
    let content = <img src={ChartNoDataImage} alt="chart no data" />
    if (query.isLoading) content = <SmallLoading />
    if (query.isError) content = <QueryError onRetry={() => query.refetch()} />
    return <div className={styles.chartLoadingPanel}>{content}</div>
  }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const last = points.length - 1
  const x = (i: number) => 2 + (last ? (i / last) * 96 : 48)
  const y = (value: number) => (max === min ? 18 : 33 - ((value - min) / (max - min)) * 30)
  const date = (i: number) => dayjs(points[i].timestamp * 1000).format('MM/DD')
  const range = `${date(0)} – ${date(last)} · ${formatValue(min)} – ${formatValue(max)}`
  const gradient = `preview-${to.split('/').pop()}`

  // Restart the line after gaps instead of connecting unrelated samples.
  const isolated: number[] = []
  const path = points.map(({ value }, i) => {
    if (!Number.isFinite(value)) return ''
    const command = Number.isFinite(points[i - 1]?.value) ? 'L' : 'M'
    if (command === 'M' && !Number.isFinite(points[i + 1]?.value)) isolated.push(i)
    return `${command}${x(i).toFixed(2)} ${y(value).toFixed(2)}`
  })

  return (
    <Link className={styles.chart} to={to} aria-label={title} title={`${title} · ${range}`}>
      <svg viewBox="0 0 100 36" preserveAspectRatio="none" role="img" aria-label={title}>
        <title>{range}</title>
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".22" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d={path.join('')}
          stroke="currentColor"
          vectorEffect="non-scaling-stroke"
          strokeWidth="1.5"
          strokeLinejoin="round"
          fill="none"
        />
        {values.length === points.length && <path d={`${path.join('')}L98 36H2Z`} fill={`url(#${gradient})`} />}
        {isolated.map(i => (
          <circle key={i} cx={x(i)} cy={y(points[i].value)} r={2} fill="currentColor" />
        ))}
      </svg>
    </Link>
  )
}
