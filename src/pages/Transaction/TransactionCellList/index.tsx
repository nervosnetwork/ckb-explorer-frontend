import { useTranslation } from 'react-i18next'
import { IOType } from '../../../constants/common'
import TransactionCell from '../TransactionCell'
import styles from './styles.module.scss'
import { Cell } from '../../../models/Cell'
import { useIsDeprecatedAddressesDisplayed } from './useIsDeprecatedAddressesDisplayed'
import { TransactionCellList } from './TransactionCellList'

export default ({
  total,
  inputs,
  outputs,
  txHash,
  showReward,
  startIndex,
}: {
  total?: number
  inputs?: Cell[]
  outputs?: Cell[]
  txHash?: string
  showReward?: boolean
  startIndex: number
}) => {
  const { t } = useTranslation()
  const cells = inputs || outputs || []
  const isCellbaseInput = inputs && inputs.length > 0 && inputs[0].fromCellbase

  const [isDeprecatedAddressesDisplayed, addrFormatToggleURL] = useIsDeprecatedAddressesDisplayed()

  return (
    <TransactionCellList
      isInput={Boolean(inputs)}
      count={total}
      deprecated={isDeprecatedAddressesDisplayed}
      toggleUrl={addrFormatToggleURL}
      extra={
        <>
          <div>{isCellbaseInput ? t('transaction.reward_info') : t('transaction.detail')}</div>
          <div>{isCellbaseInput ? '' : t('transaction.capacity_amount')}</div>
        </>
      }
    >
      {!cells.length ? (
        <div className={styles.dataBeingProcessed}>{t('transaction.data-being-processed')}</div>
      ) : (
        cells?.map((cell, index) => (
          <TransactionCell
            key={cell.id}
            cell={cell}
            ioType={inputs ? IOType.Input : IOType.Output}
            index={index + startIndex}
            txHash={txHash}
            showReward={showReward}
            isAddrNew={!isDeprecatedAddressesDisplayed}
          />
        ))
      )}
    </TransactionCellList>
  )
}
