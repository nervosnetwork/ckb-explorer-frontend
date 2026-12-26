import { render, waitFor } from '@testing-library/react'
import * as echarts from 'echarts/core'
import GraphNodeIps from '../../components/GraphNodeIps'

let mockIps: Record<string, { lon: number; lat: number; city: string }>
const mockChart = { setOption: jest.fn(), resize: jest.fn(), dispose: jest.fn() }
const mockNodes = [
  { nodeId: 'a', addresses: ['/ip4/192.0.2.1/tcp/1234'], connections: ['b', 'missing'] },
  { nodeId: 'b', addresses: ['/ip4/192.0.2.2/tcp/1234'], connections: [] },
]

jest.mock('../../services/ExplorerService', () => ({ explorerService: { api: {} } }))
jest.mock('../../utils/fiber', () => ({ getIpFromP2pAddr: (address: string) => address.split('/')[2] }))
jest.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => ({
    data: queryKey[0] === 'fiber_graph_node_addresses' ? { data: mockNodes } : { ips: mockIps },
  }),
}))
jest.mock('../../components/GraphNodeIps/worldMap.json', () => ({}))
jest.mock('echarts/charts', () => ({}))
jest.mock('echarts/components', () => ({}))
jest.mock('echarts/renderers', () => ({}))
jest.mock('echarts/core', () => ({ use: jest.fn(), registerMap: jest.fn(), init: jest.fn() }))

it('loads the Fiber map only with coordinates, reuses the chart, and disposes it on exit', async () => {
  jest.mocked(echarts.init).mockReturnValue(mockChart as unknown as echarts.ECharts)
  mockIps = {}
  const view = render(<GraphNodeIps />)
  expect(echarts.registerMap).not.toHaveBeenCalled()

  mockIps = {
    '192.0.2.1': { lon: 1, lat: 2, city: 'A' },
    '192.0.2.2': { lon: 3, lat: 4, city: 'B' },
  }
  view.rerender(<GraphNodeIps />)
  await waitFor(() => expect(mockChart.setOption).toHaveBeenCalledTimes(1))
  expect(echarts.registerMap).toHaveBeenCalledTimes(1)
  expect(mockChart.setOption.mock.calls[0][0].series[1].data).toEqual([
    [
      [1, 2, 'A'],
      [3, 4, 'B'],
    ],
  ])

  view.rerender(<GraphNodeIps />)
  expect(echarts.init).toHaveBeenCalledTimes(1)
  window.dispatchEvent(new Event('resize'))
  expect(mockChart.resize).toHaveBeenCalledTimes(1)
  view.unmount()
  expect(mockChart.dispose).toHaveBeenCalledTimes(1)
  window.dispatchEvent(new Event('resize'))
  expect(mockChart.resize).toHaveBeenCalledTimes(1)
})
