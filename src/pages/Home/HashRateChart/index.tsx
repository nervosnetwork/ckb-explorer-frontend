import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { handleAxis } from '../../../utils/chart'
import { explorerService } from '../../../services/ExplorerService'
import HomeChart from '../HomeChart'

const SAMPLE_COUNT = 15

export default memo(() => {
  const { t } = useTranslation()
  const query = useQuery(
    ['fetchStatisticHashRate', SAMPLE_COUNT],
    () => explorerService.api.fetchStatisticHashRate(SAMPLE_COUNT),
    {
      refetchOnWindowFocus: false,
    },
  )
  const points = (query.data ?? []).map(({ createdAtUnixtimestamp, avgHashRate }) => ({
    timestamp: Number(createdAtUnixtimestamp),
    value: String(avgHashRate ?? '').trim() ? Number(avgHashRate) : NaN,
  }))

  return (
    <HomeChart
      title={t('block.hash_rate_hps')}
      to="/charts/hash-rate"
      query={query}
      points={points}
      formatValue={value => handleAxis(value)}
    />
  )
})
