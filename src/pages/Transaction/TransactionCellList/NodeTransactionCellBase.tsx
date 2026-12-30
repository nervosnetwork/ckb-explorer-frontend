import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  TransactionCellCardPanel,
  TransactionCellMobileItem,
  TransactionCellPanel,
  TransactionCellContentPanel,
} from '../TransactionCell/TransactionCellComp'
import { useIsDeprecatedAddressesDisplayed } from './useIsDeprecatedAddressesDisplayed'
import { TransactionCellList } from './TransactionCellList'
import { useCKBNode } from '../../../hooks/useCKBNode'
import { useIsMobile } from '../../../hooks'
import Cellbase from '../../../components/Transaction/Cellbase'
import TransactionReward from '../TransactionReward'
import Loading from '../../../components/Loading'

export default ({ blockHash, blockNumber }: { blockHash?: string; blockNumber?: number }) => {
  const { t } = useTranslation()
  const { nodeService } = useCKBNode()
  const isMobile = useIsMobile()
  const { data: blockEconomic, isLoading } = useQuery(
    ['block', 'economic', blockHash],
    () => (blockHash ? nodeService.getBlockEconomicState(blockHash) : null),
    {
      enabled: Boolean(blockHash),
    },
  )

  const [isDeprecatedAddressesDisplayed, addrFormatToggleURL] = useIsDeprecatedAddressesDisplayed()

  const cellbaseContent = (() => {
    if (isLoading) {
      return <Loading show />
    }

    if (!blockEconomic || !blockNumber || !blockHash || blockNumber < 12) {
      return (
        <TransactionCellCardPanel>
          <TransactionCellMobileItem title={<Cellbase cell={{}} isDetail={false} />} />
        </TransactionCellCardPanel>
      )
    }

    const reward = {
      baseReward: blockEconomic.minerReward.primary,
      secondaryReward: blockEconomic.minerReward.secondary,
      commitReward: blockEconomic.minerReward.committed,
      proposalReward: blockEconomic.minerReward.proposal,
    }

    if (isMobile) {
      return (
        <TransactionCellCardPanel>
          <TransactionCellMobileItem title={<Cellbase cell={{ targetBlockNumber: blockNumber - 11 }} isDetail />} />
          <TransactionReward reward={reward} />
        </TransactionCellCardPanel>
      )
    }

    return (
      <TransactionCellPanel>
        <TransactionCellContentPanel isCellbase>
          <div className="transactionCellAddress">
            <Cellbase cell={{ targetBlockNumber: blockNumber - 11 }} isDetail />
          </div>

          <div className="transactionCellDetail">
            <TransactionReward reward={reward} />
          </div>
        </TransactionCellContentPanel>
      </TransactionCellPanel>
    )
  })()

  return (
    <TransactionCellList
      isInput
      count={1}
      deprecated={isDeprecatedAddressesDisplayed}
      toggleUrl={addrFormatToggleURL}
      extra={
        <>
          <div>{t('transaction.reward_info')}</div>
        </>
      }
    >
      {cellbaseContent}
    </TransactionCellList>
  )
}
