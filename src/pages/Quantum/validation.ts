import { addressToScript } from '@nervosnetwork/ckb-sdk-utils'
import BigNumber from 'bignumber.js'
import type { QuantumStats } from '../../services/ExplorerService'

export const maxAddressLength = 1023

export function validAddress(address: string, prefix: string) {
  if (!address.toLowerCase().startsWith(prefix) || address.length > maxAddressLength) return false
  try {
    addressToScript(address)
    return true
  } catch {
    return false
  }
}

export function matchesAddress(result: QuantumStats.AddressInfo, submitted: string) {
  if (result.address !== submitted || typeof result.quantumResistant !== 'boolean') return false
  const script = addressToScript(submitted)
  return script.codeHash === result.codeHash && script.hashType === result.hashType && script.args === result.args
}

function validCount(value: number) {
  return Number.isSafeInteger(value) && value >= 0
}

export function validStats(stats: QuantumStats.Current | QuantumStats.HistoryItem) {
  if (!stats) return false
  const total = new BigNumber(stats.sphincsCapacity)
  const dao = new BigNumber(stats.sphincsDaoCapacity)
  const ratio = new BigNumber(stats.circulationRatio)
  const supply = new BigNumber(stats.circulatingSupply)
  return (
    total.isInteger() &&
    total.gte(0) &&
    dao.isInteger() &&
    dao.gte(0) &&
    dao.lte(total) &&
    supply.isInteger() &&
    supply.gt(0) &&
    ratio.isFinite() &&
    ratio.gte(0) &&
    validCount(stats.sphincsAddressesCount) &&
    validCount(stats.sphincsLiveCellsCount)
  )
}

export function validDay(day: QuantumStats.HistoryItem) {
  return validStats(day) && /^\d{4}-\d{2}-\d{2}$/.test(day.statDate) && Number.isFinite(Date.parse(day.statDate))
}
