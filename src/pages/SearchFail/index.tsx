import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { addI18nPrefix } from '../../utils/i18n'
import Content from '../../components/Content'
import Search from '../../components/Search'
import { SearchFailType, MAINNET_URL, TESTNET_URL } from '../../constants/common'
import { isMainnet } from '../../utils/chain'
import { useSearchParams } from '../../hooks'
import styles from './index.module.scss'

const targetUrl = isMainnet() ? TESTNET_URL : MAINNET_URL

export default ({ address }: { address?: string }) => {
  const { t } = useTranslation()
  const { locale } = useParams<{ locale?: string }>()
  const params = useSearchParams('q', 'type')
  const { q, type } = params
  const query = address || q || ''
  const addressPath = addI18nPrefix(`/address/${encodeURIComponent(query)}`, locale)

  const chainErrorMessage = () =>
    isMainnet() ? t('search.address_type_testnet_error') : t('search.address_type_mainnet_error')

  const chainUrlMessage = () =>
    isMainnet() ? t('search.address_type_testnet_url') : t('search.address_type_mainnet_url')

  return (
    <Content>
      <div className={`${styles.searchPanel} container`}>
        <div className="searchFailBar">
          <Search key={query} content={query} hasButton />
        </div>
        <div className={styles.searchContent}>
          {type === SearchFailType.CHAIN_ERROR || address ? (
            <div>
              <span>{chainErrorMessage()}</span>
              <a href={new URL(addressPath, targetUrl).href} rel="noopener noreferrer">
                {chainUrlMessage()}
              </a>
            </div>
          ) : (
            <>
              <span>{t('search.empty_result')}</span>
              <span className="searchFailItems">{t('search.empty_result_items')}</span>
            </>
          )}
        </div>
      </div>
    </Content>
  )
}
