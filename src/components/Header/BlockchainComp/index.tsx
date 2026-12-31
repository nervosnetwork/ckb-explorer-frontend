import { memo } from 'react'
import { useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ChainName, MAINNET_URL, ONE_DAY_MILLISECOND, TESTNET_URL } from '../../../constants/common'
import { explorerService } from '../../../services/ExplorerService'
import { cacheService } from '../../../services/CacheService'
import { useChainName } from '../../../hooks/useCKBNode'
import Popover from '../../Popover'
import { ReactComponent as ArrowIcon } from '../MenusComp/arrow.svg'
import styles from './index.module.scss'

export default memo(() => {
  const query = useQuery(
    ['node_version'],
    async () => {
      const { version } = await explorerService.api.fetchNodeVersion()
      cacheService.set<string>('node_version', version, { expireTime: ONE_DAY_MILLISECOND })
      return version
    },
    {
      staleTime: ONE_DAY_MILLISECOND,
      initialData: () => cacheService.get<string>('node_version'),
    },
  )
  const { locale } = useParams<{ locale?: string }>()
  const root = locale ? `/${locale}/` : '/'
  const chainName = useChainName()
  const version = query.data?.split('(')[0].trim().replace(/^v/i, '')

  return (
    <Popover
      forceClick
      showArrow={false}
      contentClassName={styles.networkMenu}
      trigger={
        <button type="button" className={styles.networkButton}>
          <span className={styles.name}>
            {chainName}
            <ArrowIcon aria-hidden="true" />
          </span>
          <span className={styles.version}>{version && `v${version}`}</span>
        </button>
      }
    >
      <a href={MAINNET_URL + root}>{`${ChainName.Mainnet} Mainnet`}</a>
      <a href={TESTNET_URL + root}>{`${ChainName.Testnet} Testnet`}</a>
    </Popover>
  )
})
