import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import Content from '../../components/Content'
import Loading from '../../components/Loading'
import { explorerService, QuantumStats } from '../../services/ExplorerService'
import { shannonToCkb } from '../../utils/util'
import { localeNumberString } from '../../utils/number'
import styles from './index.module.scss'

const RANGES = ['30d', '90d', 'all'] as const
type Range = (typeof RANGES)[number]

const formatPercent = (ratio: string | undefined) => {
  if (ratio === undefined) return '—'
  if (!ratio) return '0'
  const value = Number(ratio) * 100
  if (!Number.isFinite(value)) return '0'
  if (value > 0 && value < 0.0001) return '<0.0001'
  return value === 0 ? '0' : value.toFixed(4)
}

const formatCkb = (shannon: string | undefined) => (shannon ? localeNumberString(shannonToCkb(shannon)) : '0')

const QuantumPage = () => {
  const { t } = useTranslation()
  const [range, setRange] = useState<Range>('30d')
  const [address, setAddress] = useState('')
  const [submitted, setSubmitted] = useState('')

  const {
    data: current,
    isLoading,
    isError,
    error,
  } = useQuery<QuantumStats.Current>(['quantum-stats'], () => explorerService.api.fetchQuantumStats(), {
    refetchInterval: 1000 * 60 * 10,
  })

  const { data: history } = useQuery<QuantumStats.HistoryItem[]>(['quantum-stats-history', range], () =>
    explorerService.api.fetchQuantumStatsHistory(range),
  )

  const { data: addressInfo, isError: addressError } = useQuery<QuantumStats.AddressInfo>(
    ['quantum-stats-address', submitted],
    () => explorerService.api.fetchQuantumStatsAddress(submitted),
    { enabled: submitted !== '', retry: false },
  )

  if (isLoading) return <Loading show />

  // The v2 API is not part of every deployment yet; say so instead of rendering zeros.
  if (isError) {
    return (
      <Content>
        <div className={`${styles.container} container`}>
          <h1 className={styles.title}>{t('quantum.title')}</h1>
          <p className={styles.error}>
            {t('quantum.load_failed')}: {(error as Error)?.message}
          </p>
        </div>
      </Content>
    )
  }

  const points = history ?? []
  const maxRatio = Math.max(...points.map(p => Number(p.circulationRatio) || 0), 0.00000001)
  const polyline = points
    .map((p, i) => {
      const x = points.length === 1 ? 0 : (i / (points.length - 1)) * 100
      const y = 100 - ((Number(p.circulationRatio) || 0) / maxRatio) * 100
      return `${x},${y}`
    })
    .join(' ')

  return (
    <Content>
      <div className={`${styles.container} container`}>
        <h1 className={styles.title}>{t('quantum.title')}</h1>
        <p className={styles.subtitle}>{t('quantum.subtitle')}</p>

        <div className={styles.hero}>
          <div className={styles.heroValue}>{formatPercent(current?.circulationRatio)}%</div>
          <div className={styles.heroLabel}>{t('quantum.ratio_label')}</div>
          {current && (
            <div className={styles.heroLabel}>
              {t('quantum.as_of')} {new Date(current.updatedAt).toLocaleString()}
            </div>
          )}
        </div>

        <div className={styles.cards}>
          <div className={styles.card}>
            <div className={styles.cardLabel}>{t('quantum.sphincs_capacity')}</div>
            <div className={styles.cardValue}>{formatCkb(current?.sphincsCapacity)} CKB</div>
          </div>
          <div className={styles.card}>
            <div className={styles.cardLabel}>{t('quantum.circulating_supply')}</div>
            <div className={styles.cardValue}>{formatCkb(current?.circulatingSupply)} CKB</div>
          </div>
          <div className={styles.card}>
            <div className={styles.cardLabel}>{t('quantum.addresses')}</div>
            <div className={styles.cardValue}>{localeNumberString(current?.sphincsAddressesCount ?? 0)}</div>
          </div>
          <div className={styles.card}>
            <div className={styles.cardLabel}>{t('quantum.live_cells')}</div>
            <div className={styles.cardValue}>{localeNumberString(current?.sphincsLiveCellsCount ?? 0)}</div>
          </div>
          <div className={styles.card}>
            <div className={styles.cardLabel}>{t('quantum.dao_capacity')}</div>
            <div className={styles.cardValue}>{formatCkb(current?.sphincsDaoCapacity)} CKB</div>
          </div>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2>{t('quantum.trend')}</h2>
            <div className={styles.ranges}>
              {RANGES.map(r => (
                <button
                  key={r}
                  type="button"
                  className={r === range ? styles.rangeActive : styles.range}
                  onClick={() => setRange(r)}
                >
                  {t(`quantum.range_${r}`)}
                </button>
              ))}
            </div>
          </div>
          {points.length > 1 ? (
            <>
              <svg className={styles.chart} viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline
                  points={polyline}
                  fill="none"
                  stroke="#00A7F1"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div className={styles.sectionHeader}>
                <span>
                  {points[0].statDate} · {formatPercent(points[0].circulationRatio)}%
                </span>
                <span>
                  {points[points.length - 1].statDate} · {formatPercent(points[points.length - 1].circulationRatio)}%
                </span>
              </div>
            </>
          ) : (
            <p className={styles.empty}>{t('quantum.no_history')}</p>
          )}
        </div>

        <div className={styles.section}>
          <h2>{t('quantum.check_address')}</h2>
          <div className={styles.search}>
            <input
              placeholder={t('quantum.address_placeholder')}
              value={address}
              onChange={e => setAddress(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') setSubmitted(address.trim())
              }}
            />
            <button type="button" onClick={() => setSubmitted(address.trim())}>
              {t('quantum.check')}
            </button>
          </div>
          {submitted && addressError && <p className={styles.error}>{t('quantum.invalid_address')}</p>}
          {addressInfo && (
            <div className={styles.addressResult}>
              <div className={styles.badge} data-safe={addressInfo.quantumResistant}>
                {addressInfo.quantumResistant ? t('quantum.safe') : t('quantum.not_safe')}
              </div>
              <dl>
                <dt>code_hash</dt>
                <dd className={styles.mono}>{addressInfo.codeHash}</dd>
                <dt>hash_type</dt>
                <dd className={styles.mono}>{addressInfo.hashType}</dd>
                <dt>args</dt>
                <dd className={styles.mono}>{addressInfo.args}</dd>
                <dt>{t('quantum.balance')}</dt>
                <dd>{formatCkb(addressInfo.balance)} CKB</dd>
              </dl>
            </div>
          )}
        </div>
      </div>
    </Content>
  )
}

export default QuantumPage
