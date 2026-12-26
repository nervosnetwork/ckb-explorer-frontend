export type IpPoint = {
  id: string
  ip: string
  lon: number
  lat: number
  city: string
  connections: string[] // other node id
}

export const isValidIpPoint = (ip: unknown): ip is IpPoint => {
  if (typeof ip !== 'object' || ip === null) return false
  if (typeof (ip as IpPoint).ip !== 'string') return false
  if (typeof (ip as IpPoint).lon !== 'number') return false
  if (typeof (ip as IpPoint).lat !== 'number') return false
  if (typeof (ip as IpPoint).city !== 'string') return false
  return true
}
