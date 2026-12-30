import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { localeNumberString } from '../../../utils/number'
import { explorerService } from '../../../services/ExplorerService'
import HomeChart from '../HomeChart'

const SAMPLE_COUNT = 14 * 24

export default memo(() => {
  const { t } = useTranslation()
  const query = useQuery(
    ['fetchStatisticAverageBlockTimes', SAMPLE_COUNT],
    () => explorerService.api.fetchStatisticAverageBlockTimes(SAMPLE_COUNT),
    {
      refetchOnWindowFocus: false,
    },
  )
  const points = (query.data ?? []).map(({ timestamp, avgBlockTimeDaily }) => ({
    timestamp,
    value: String(avgBlockTimeDaily ?? '').trim() ? Number((Number(avgBlockTimeDaily) / 1000).toFixed(2)) : NaN,
  }))

  return (
    <HomeChart
      title={t('statistic.average_block_time_title')}
      to="/charts/average-block-time"
      query={query}
      points={points}
      formatValue={localeNumberString}
    />
  )
})
