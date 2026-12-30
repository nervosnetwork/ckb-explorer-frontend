import { IS_MAINNET } from '../../constants/common'
import type { NodePeer, PeerStatus } from './types'

const getApiHost = () => (window.location.hostname === 'localhost' ? 'nodes-dev.ckbapp.dev' : 'nodes.ckb.dev')

export const getNetworkType = () => (IS_MAINNET ? 'main' : 'test')

export const fetchPeers = async (network: string): Promise<NodePeer[]> => {
  const url = `//api-${getApiHost()}/peer?staging=true&unknown_offline_timeout=10080&network=${network}`
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to fetch peers: ${response.status}`)
  }
  return response.json()
}

export const fetchPeerStatus = async (peerId: string): Promise<PeerStatus> => {
  const url = `//api-${getApiHost()}/peer_status?peer_id=${peerId}`
  const response = await fetch(url, { cache: 'no-cache' })
  if (!response.ok) {
    throw new Error(`Failed to fetch peer status: ${response.status}`)
  }
  return response.json()
}
