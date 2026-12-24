import BigNumber from 'bignumber.js'

export const formatPercent = (ratio: number) => {
  if (!Number.isFinite(ratio) || ratio < 0) return '—'
  if (ratio > 0 && ratio < 0.000001) return '<0.0001%'
  return `${Number((ratio * 100).toFixed(4))}%`
}

export const compactCkb = (amount: BigNumber, language: string) => {
  if (!amount.isFinite() || amount.isNegative()) return '—'
  const formatted = new Intl.NumberFormat(language, {
    notation: 'compact',
    maximumFractionDigits: amount.lt(1) ? 8 : 2,
  }).format(amount.toNumber())
  return `${formatted} CKB`
}
