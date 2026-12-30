import BigNumber from 'bignumber.js'

/**
 * 6/10 of 7th output in the genesis should be excluded because they are expected to be burnt.
 * ref: https://talk.nervos.org/t/how-to-get-the-average-occupied-bytes-per-live-cell-in-ckb/7138/2?u=keith
 * */
const EXCLUDE = BigNumber('504000000000000000')
const CKB_DECIMAL = BigNumber(10).pow(8)

const fetchKnowledgeSize = async (nodeUrl: string, signal: AbortSignal) => {
  const response = await fetch(nodeUrl, {
    signal,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: 1,
      jsonrpc: '2.0',
      method: 'get_tip_header',
      params: [],
    }),
  })
  if (!response.ok) throw new Error(`Failed to fetch tip header (${response.status})`)
  const {
    result: { dao },
  } = await response.json()

  const [, , , u] = dao
    .slice(2)
    .match(/\w{16}/g)
    .map((i: string) => i.match(/\w{2}/g)?.reverse().join('') ?? '')
  const total = BigNumber(`0x${u}`).minus(EXCLUDE).div(CKB_DECIMAL).toNumber()
  if (!Number.isFinite(total) || total < 0) throw new Error('Invalid tip header')
  return total
}

// Avoid racing every configured node on each refresh. A slow or failed node can still fall back.
export const getKnowledgeSize = async ([nodeUrl, ...backups]: string[], signal?: AbortSignal): Promise<number> => {
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort)
  const timer = setTimeout(abort, 3000)
  try {
    return await fetchKnowledgeSize(nodeUrl, controller.signal)
  } catch (error) {
    if (signal?.aborted || !backups.length) throw error
    return getKnowledgeSize(backups, signal)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}
