import { memo, useState } from 'react'
import { useParams } from 'react-router'
import { Check, ChevronDown } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { ChainName, IS_MAINNET, MAINNET_URL, ONE_DAY_MILLISECOND, TESTNET_URL } from '../../../constants/common'
import { explorerService } from '../../../services/ExplorerService'
import { cacheService } from '../../../services/CacheService'
import { useChainName } from '../../../hooks/useCKBNode'
import Popover from '../../Popover'
import styles from './index.module.scss'

const handleVersion = (nodeVersion: string) => {
  if (nodeVersion && nodeVersion.indexOf('(') !== -1) {
    return `v${nodeVersion.slice(0, nodeVersion.indexOf('('))}`
  }
  return nodeVersion
}

export default memo(() => {
  const [open, setOpen] = useState(false)
  const query = useQuery(
    ['node_version'],
    async () => {
      const { version } = await explorerService.api.fetchNodeVersion()
      cacheService.set<string>('node_version', version, { expireTime: ONE_DAY_MILLISECOND })
      return version
    },
    {
      enabled: open,
      staleTime: ONE_DAY_MILLISECOND,
      initialData: () => cacheService.get<string>('node_version'),
    },
  )
  const { locale } = useParams<{ locale?: string }>()
  const root = locale ? `/${locale}/` : '/'
  const chainName = useChainName()

  return (
    <Popover
      forceClick
      open={open}
      onOpenChange={setOpen}
      showArrow={false}
      contentClassName={styles.networkMenu}
      trigger={
        <button type="button" className={styles.networkButton} aria-label={chainName}>
          <span className={styles.indicator} />
          {IS_MAINNET ? 'Mainnet' : 'Testnet'}
          <ChevronDown size={14} />
        </button>
      }
    >
      <a href={MAINNET_URL + root}>
        {`${ChainName.Mainnet} Mainnet`}
        {IS_MAINNET && <Check size={16} />}
      </a>
      <a href={TESTNET_URL + root}>
        {`${ChainName.Testnet} Testnet`}
        {!IS_MAINNET && <Check size={16} />}
      </a>
      {query.data && <span>{handleVersion(query.data)}</span>}
    </Popover>
  )
})
