import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import BigNumber from 'bignumber.js'
import {
  ArrowUpRight,
  BookOpen,
  ChartNoAxesCombined,
  Boxes,
  Clock3,
  Landmark,
  RefreshCw,
  ScanLine,
  Search,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import Content from '../../components/Content'
import { Link } from '../../components/Link'
import { IS_MAINNET } from '../../constants/common'
import Loading from '../../components/Loading'
import { explorerService, QuantumStats } from '../../services/ExplorerService'
import type { RequestError } from '../../services/ExplorerService/requester'
import Trend from './Trend'
import { compactCkb, formatPercent } from './format'
import { matchesAddress, maxAddressLength, validAddress, validStats } from './validation'
import styles from './index.module.scss'

const Capacity = ({ shannon }: { shannon?: string }) => {
  const { t, i18n } = useTranslation()
  const amount = new BigNumber(shannon ?? '').shiftedBy(-8)
  if (!amount.isFinite()) return <>—</>
  const exact = amount.toFormat()
  const compact = compactCkb(amount, i18n.language)
  if (compact === `${exact} CKB`) return <>{exact} CKB</>
  return (
    <details className={styles.capacity}>
      <summary title={t('quantum.exact')}>{compact}</summary>
      <span>{exact} CKB</span>
    </details>
  )
}

const network = IS_MAINNET ? 'mainnet' : 'testnet'
const prefix = IS_MAINNET ? 'ckb1' : 'ckt1'

const backendSource = 'https://github.com/nervosnetwork/ckb-explorer/blob/5474c0ed8d8252c24d97900a78be7ef293c734f4'
const sources = {
  adoption: `https://github.com/nervosnetwork/quantum-resistant-lock-script#${network}`,
  supply: `${backendSource}/app/models/market_data.rb#L111-L115`,
  updates: `${backendSource}/app/services/quantum_stats/collector.rb`,
}

const Methodology = () => {
  const { t } = useTranslation()
  return (
    <section className={styles.method}>
      <div>
        <h2>
          <BookOpen size={20} />
          {t('quantum.lock.title')}
        </h2>
        <p>{t('quantum.lock.intro')}</p>
        <a href="https://docs.nervos.org/docs/ckb-features/native-quantum-resistance" target="_blank" rel="noreferrer">
          {t('quantum.lock.article')} <ArrowUpRight size={14} />
        </a>
        <div className={styles.wallet}>
          <h2>
            <Wallet size={20} />
            {t('quantum.wallet.title')}
          </h2>
          <p>{t('quantum.wallet.intro')}</p>
          <a href="https://www.quantumpurse.org/" target="_blank" rel="noreferrer">
            {t('quantum.wallet.link')} <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
      <div>
        <h2>
          <ChartNoAxesCombined size={20} />
          {t('quantum.method.title')}
        </h2>
        <p>{t('quantum.method.intro')}</p>
        {Object.entries(sources).map(([key, url]) => (
          <details key={key} open={key === 'adoption'}>
            <summary>{t(`quantum.method.${key}.question`)}</summary>
            <p>{t(`quantum.method.${key}.answer`)}</p>
            <a href={url} target="_blank" rel="noreferrer">
              {t(`quantum.method.${key}.source`, { network: t(`quantum.${network}`) })} <ArrowUpRight size={14} />
            </a>
          </details>
        ))}
      </div>
    </section>
  )
}

const Overview = ({ stats }: { stats: QuantumStats.Current }) => {
  const { t, i18n } = useTranslation()
  const total = new BigNumber(stats.sphincsCapacity)
  const daoShare = total.gt(0) ? new BigNumber(stats.sphincsDaoCapacity).div(total).toNumber() : null
  const count = new Intl.NumberFormat(i18n.language)

  return (
    <section className={styles.overview} aria-label={t('quantum.title')}>
      <div className={styles.hero}>
        <div className={styles.kicker}>
          <ShieldCheck size={18} />
          {t('quantum.ratio_label')}
        </div>
        <div className={styles.heroValue}>{formatPercent(Number(stats.circulationRatio))}</div>
        <dl className={styles.totals}>
          <div>
            <dt>{t('quantum.sphincs_capacity')}</dt>
            <dd>
              <Capacity shannon={stats.sphincsCapacity} />
            </dd>
          </div>
          <div>
            <dt>{t('quantum.circulating_supply')}</dt>
            <dd>
              <Capacity shannon={stats.circulatingSupply} />
            </dd>
          </div>
        </dl>
      </div>
      <dl className={styles.breakdown}>
        <div>
          <dt>
            <Wallet size={17} />
            {t('quantum.addresses')}
          </dt>
          <dd>{count.format(stats.sphincsAddressesCount)}</dd>
        </div>
        <div>
          <dt>
            <Boxes size={17} />
            {t('quantum.live_cells')}
          </dt>
          <dd>{count.format(stats.sphincsLiveCellsCount)}</dd>
        </div>
        <div className={styles.dao}>
          <dt>
            <Landmark size={17} />
            {t('quantum.dao_capacity')}
          </dt>
          <dd>
            <Capacity shannon={stats.sphincsDaoCapacity} />
            <div className={styles.bar} aria-hidden="true">
              <div style={{ width: `${(daoShare ?? 0) * 100}%` }} />
            </div>
            <div className={styles.daoLabel}>
              {t('quantum.dao_share')}
              <strong>{daoShare === null ? '—' : `${(daoShare * 100).toFixed(2)}%`}</strong>
            </div>
          </dd>
        </div>
      </dl>
    </section>
  )
}

const AddressLookup = () => {
  const { t } = useTranslation()
  const [address, setAddress] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [invalid, setInvalid] = useState(false)
  const { data, isFetching, error, refetch } = useQuery<QuantumStats.AddressInfo, RequestError>(
    ['quantum-stats-address', submitted],
    async () => {
      const result = await explorerService.api.fetchQuantumStatsAddress(submitted)
      if (!matchesAddress(result, submitted)) throw new Error('Unexpected address response')
      return result
    },
    { enabled: submitted !== '', retry: false },
  )
  return (
    <section className={styles.lookup}>
      <div>
        <h2>
          <ScanLine size={21} />
          {t('quantum.check_address')}
        </h2>
        <p>{t('quantum.address_intro')}</p>
      </div>
      <form
        className={styles.search}
        onSubmit={event => {
          event.preventDefault()
          const value = address.trim()
          if (!value || isFetching) return
          if (!validAddress(value, prefix)) {
            setInvalid(true)
            return
          }
          if (value === submitted) refetch()
          else setSubmitted(value)
        }}
      >
        <input
          aria-label={t('quantum.address_placeholder', { prefix })}
          placeholder={t('quantum.address_placeholder', { prefix })}
          value={address}
          maxLength={maxAddressLength}
          aria-invalid={invalid || error?.response?.status === 422}
          autoComplete="off"
          spellCheck={false}
          onChange={event => {
            setAddress(event.target.value)
            setSubmitted('')
            setInvalid(false)
          }}
        />
        <button type="submit" disabled={!address.trim() || isFetching}>
          <Search size={17} />
          {t(isFetching ? 'quantum.checking' : 'quantum.check')}
        </button>
      </form>
      {(invalid || (submitted && error)) && (
        <p role="alert" className={styles.error}>
          {t(invalid || error?.response?.status === 422 ? 'quantum.invalid_address' : 'quantum.load_failed', {
            prefix,
          })}
        </p>
      )}
      {submitted && data && !error && !isFetching && (
        <div className={styles.result} aria-live="polite">
          <strong data-match={data.quantumResistant}>
            {t(data.quantumResistant ? 'quantum.safe' : 'quantum.not_safe')}
          </strong>
          <dl>
            <dt>code_hash</dt>
            <dd>{data.codeHash}</dd>
            <dt>hash_type</dt>
            <dd>{data.hashType}</dd>
            <dt>args</dt>
            <dd>{data.args}</dd>
            <dt>{t('quantum.balance')}</dt>
            <dd>
              <Capacity shannon={data.balance} />
            </dd>
          </dl>
        </div>
      )}
    </section>
  )
}

const QuantumPage = () => {
  const { t, i18n } = useTranslation()
  const {
    data: current,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery(['quantum-stats'], () => explorerService.api.fetchQuantumStats(), { refetchInterval: 1000 * 60 * 10 })
  if (isLoading) return <Loading show />
  const wrongNetwork = current && current.network !== network
  const ready = current && !wrongNetwork && validStats(current) && Number.isFinite(Date.parse(current.updatedAt))

  return (
    <Content style={{ background: '#0b1012' }}>
      <div className={`${styles.page} container`}>
        <div className={styles.heading}>
          <div>
            <h1>{t('quantum.title')}</h1>
            <p>{t('quantum.subtitle', { network: t(`quantum.${network}`) })}</p>
          </div>
          <div className={styles.timestamp}>
            {ready && (
              <>
                {current.blockNumber != null && (
                  <Link to={`/block/${current.blockNumber}`}>#{current.blockNumber.toLocaleString(i18n.language)}</Link>
                )}
                <Clock3 size={15} />
                {t('quantum.as_of')}
                <time dateTime={current.updatedAt}>
                  {new Date(current.updatedAt).toLocaleString(i18n.language, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </time>
              </>
            )}
            <button
              type="button"
              title={t('quantum.refresh')}
              aria-label={t('quantum.refresh')}
              disabled={isFetching}
              onClick={() => refetch()}
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>
        {(isError || !ready) && (
          <p className={styles.error} role="alert">
            {t(wrongNetwork ? 'quantum.wrong_network' : 'quantum.load_failed')}
          </p>
        )}
        {ready && <Overview stats={current} />}
        {!wrongNetwork && <Trend />}
        {!wrongNetwork && <AddressLookup />}
        <Methodology />
      </div>
    </Content>
  )
}

export default QuantumPage
