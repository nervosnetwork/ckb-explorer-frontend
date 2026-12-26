import { lazy, Suspense } from 'react'
import { useQuery } from '@tanstack/react-query'
import { explorerService } from '../../services/ExplorerService'
import { fetchIpsInfo } from '../../services/UtilityService'
import { getIpFromP2pAddr } from '../../utils/fiber'
import { isValidIpPoint, type IpPoint } from './point'
import styles from './index.module.scss'

const NodesMap = lazy(() => import('./NodesMap'))

const GraphNodeIps = () => {
  const { data: nodes } = useQuery({
    queryKey: ['fiber_graph_node_addresses'],
    queryFn: explorerService.api.getGraphNodeIPs,
    refetchInterval: 60 * 1000 * 10, // 10 minutes
  })

  const ips =
    (nodes?.data
      .map(i => i.addresses)
      .flat()
      .map(getIpFromP2pAddr)
      .filter(ip => !!ip) as string[]) ?? []

  const { data: ipInfos } = useQuery({
    queryKey: ['fiber_graph_ips_info', ips.join(',')],
    queryFn: () => (ips.length ? fetchIpsInfo(ips) : undefined),
    enabled: !!ips.length,
  })

  const list =
    nodes?.data
      ?.map(node => {
        const ips = node.addresses.map(getIpFromP2pAddr)

        const infos = ips
          .map(ip => {
            const ipInfo = ipInfos?.ips[ip as keyof typeof ipInfos.ips]
            return {
              ...ipInfo,
              ip,
              connections: node.connections,
              id: node.nodeId,
            }
          })
          .filter(p => isValidIpPoint(p)) as IpPoint[]
        return infos
      })
      .flat() ?? []

  const placeholder = <div className={styles.container} />
  if (!list.length) return placeholder
  return (
    <Suspense fallback={placeholder}>
      <NodesMap ips={list} />
    </Suspense>
  )
}

export default GraphNodeIps
