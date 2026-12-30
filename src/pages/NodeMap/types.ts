export interface NodePeer {
  id: number | string
  version: string
  version_short: string
  last_seen?: {
    secs_since_epoch: number
    nanos_since_epoch: number
  }
  country: string
  city: string
  latitude: number
  longitude: number
  node_type?: number
}

export interface PeerStatus {
  in_map: boolean
  peer_id?: string
  info?: NodePeer & { id?: number | string }
}
