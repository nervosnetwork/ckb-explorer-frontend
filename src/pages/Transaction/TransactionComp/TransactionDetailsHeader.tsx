import { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { LayoutLiteProfessional } from '../../../constants/common'
import { LayoutSwitch } from '../../../components/DetailOverview'
import styles from './TransactionDetailsHeader.module.scss'

export const TransactionDetailsHeader: FC<{
  layout: LayoutLiteProfessional
  showLayoutSwitcher?: boolean
}> = ({ showLayoutSwitcher = true, layout }) => {
  const { t } = useTranslation()
  return (
    <div className={styles.transactionHeader}>
      <h2>{t('transaction.transaction_details')}</h2>
      {showLayoutSwitcher && <LayoutSwitch layout={layout} />}
    </div>
  )
}
