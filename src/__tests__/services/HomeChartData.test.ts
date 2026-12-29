import { apiFetcher } from '../../services/ExplorerService/fetcher'
import { requesterV1 } from '../../services/ExplorerService/requester'

jest.mock('../../services/ExplorerService/requester', () => ({ requesterV1: { get: jest.fn() } }))

const get = requesterV1.get as jest.Mock

it('keeps only recent hourly samples on Home and the full history for the chart page', async () => {
  const samples = [1, 2, 3].map(timestamp => ({
    timestamp,
    avg_block_time_daily: String(timestamp * 1000),
    avg_block_time_weekly: '1234',
  }))
  get.mockResolvedValue({ data: { data: { attributes: { average_block_time: samples } } } })

  const recent = await apiFetcher.fetchStatisticAverageBlockTimes(2)
  const full = await apiFetcher.fetchStatisticAverageBlockTimes()
  expect(full).toHaveLength(3)
  expect(recent).toEqual(full.slice(-2))
  expect(recent[1]).toEqual({ timestamp: 3, avgBlockTimeDaily: '3000', avgBlockTimeWeekly: '1234' })
})

it('filters incomplete hash rates before selecting the last daily samples', async () => {
  const rows = ['1', '0.0', '3.5', '0.0', '0.0'].map((rate, i) => ({
    attributes: { avg_hash_rate: rate, created_at_unixtimestamp: String(i) },
  }))
  get.mockResolvedValue({ data: { data: rows } })

  const recent = await apiFetcher.fetchStatisticHashRate(2)
  const full = await apiFetcher.fetchStatisticHashRate()
  expect(full.map(row => row.avgHashRate)).toEqual(['1000', '0', '3500'])
  expect(recent).toEqual(full.slice(-2))
  expect(recent[1].createdAtUnixtimestamp).toBe('2')
})
