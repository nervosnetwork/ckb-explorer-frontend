import { useTranslation } from 'react-i18next'
import type { Cell } from '@ckb-ccc/core'
import { IOType } from '../../../constants/common'
import NodeTransactionCell from '../TransactionCell/NodeTransactionCell'
import { TransactionCellList } from './TransactionCellList'
import styles from './styles.module.scss'
import { useIsDeprecatedAddressesDisplayed } from './useIsDeprecatedAddressesDisplayed'

export default ({ cells = [], ioType }: { cells?: Cell[]; ioType: IOType }) => {
  const { t } = useTranslation()

  const [isDeprecatedAddressesDisplayed, addrFormatToggleURL] = useIsDeprecatedAddressesDisplayed()

  return (
    <TransactionCellList
      isInput={ioType === IOType.Input}
      count={cells.length}
      deprecated={isDeprecatedAddressesDisplayed}
      toggleUrl={addrFormatToggleURL}
      extra={
        <>
          <div>{t('transaction.detail')}</div>
          <div>{t('transaction.capacity_amount')}</div>
        </>
      }
    >
      {!cells.length ? (
        <div className={styles.dataBeingProcessed}>{t('transaction.data-being-processed')}</div>
      ) : (
        cells?.map((cell, index) => (
          <NodeTransactionCell
            key={`${cell.outPoint?.txHash}#${cell.outPoint?.index}`}
            cell={cell}
            ioType={ioType}
            index={index}
            isAddrNew={!isDeprecatedAddressesDisplayed}
          />
        ))
      )}
    </TransactionCellList>
  )
}
