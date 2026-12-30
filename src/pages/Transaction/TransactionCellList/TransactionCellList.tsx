import { FC, PropsWithChildren } from 'react'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useIsMobile } from '../../../hooks'
import Tooltip from '../../../components/Tooltip'
import { ReactComponent as DeprecatedAddrOn } from './deprecated_addr_on.svg'
import { ReactComponent as DeprecatedAddrOff } from './deprecated_addr_off.svg'
import { ReactComponent as Warning } from './warning.svg'
import styles from './styles.module.scss'

export const TransactionCellList: FC<
  PropsWithChildren<{
    isInput: boolean
    count?: number
    deprecated: boolean
    toggleUrl: string
    extra?: React.ReactNode
  }>
> = ({ isInput, count, deprecated, toggleUrl, extra, children }) => {
  const isMobile = useIsMobile()
  const { t } = useTranslation()
  const Direction = isInput ? ArrowDownLeft : ArrowUpRight
  const formatLabel = deprecated ? t('address.view-new-address') : t('address.view-deprecated-address')
  return (
    <div className={styles.transactionCellListPanel}>
      <div className={styles.transactionCellListTitlePanel}>
        <div className="transactionCellListTitles">
          <div className={styles.cellListTitle}>
            <Direction className={styles.direction} aria-hidden size={19} />
            {isInput ? t('transaction.input') : t('transaction.output')}
            <span className={styles.count}>{count ?? '—'}</span>
            <Tooltip
              trigger={
                <Link className={styles.newAddrToggle} to={toggleUrl} aria-label={formatLabel}>
                  {deprecated ? <DeprecatedAddrOn /> : <DeprecatedAddrOff />}
                </Link>
              }
            >
              {formatLabel}
            </Tooltip>
            {deprecated && <Tooltip trigger={<Warning />}>{t('address.displaying-deprecated-address')}</Tooltip>}
          </div>
          {!isMobile && extra}
        </div>
      </div>
      {children}
    </div>
  )
}
