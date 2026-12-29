import { memo, useEffect, useState } from 'react'
import { useHistory } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Search as SearchIcon } from 'lucide-react'
import { useMediaQuery } from '../../../hooks'
import Popover from '../../Popover'
import Search from '../../Search'
import headerStyles from '../index.module.scss'
import styles from './index.module.scss'

export const SearchComp = memo(({ inline = false }: { inline?: boolean }) => {
  const { t } = useTranslation()
  const compact = useMediaQuery('(max-width: 1399px)')
  const [open, setOpen] = useState(false)
  const history = useHistory()

  useEffect(() => {
    if (open) return history.listen(() => setOpen(false))
  }, [history, open])

  if (inline || !compact) {
    return (
      <div className={styles.headerSearchPanel}>
        <Search />
      </div>
    )
  }

  return (
    <Popover
      forceClick
      open={open}
      onOpenChange={setOpen}
      showArrow={false}
      contentClassName={styles.searchPopover}
      trigger={
        <button type="button" className={headerStyles.iconButton} aria-label={t('search.search')}>
          <SearchIcon size={18} />
          <span>{t('search.search')}</span>
        </button>
      }
    >
      <div className={styles.headerSearchPanel}>
        <Search />
      </div>
    </Popover>
  )
})
