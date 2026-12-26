import { FC, memo } from 'react'
import { useTranslation } from 'react-i18next'
import classNames from 'classnames'
import styles from './index.module.scss'
import { AggregateSearchResults } from './AggregateSearchResults'
import { ReactComponent as SearchIcon } from './search.svg'
import { ReactComponent as SpinnerIcon } from './spinner.svg'
import { ReactComponent as ClearIcon } from './clear.svg'
import SimpleButton from '../SimpleButton'
import { useIsMobile } from '../../hooks'
import { useSearch } from './useSearch'
import SearchInput from './SearchInput'
import { isMac } from '../../utils/util'

const Search: FC<{
  hero?: boolean
  content?: string
  hasButton?: boolean
  onEditEnd?: () => void
  onClear?: () => void
}> = memo(({ hero, content, hasButton, onEditEnd, onClear }) => {
  const { keyword, searchValue, clear, handleSearch, isFetching, aggregateSearchResults, inputProps } = useSearch({
    content,
    onEditEnd,
    onClear,
  })
  const { t } = useTranslation()
  const isMobile = useIsMobile()

  return (
    <div className={classNames(styles.searchPanel, { [styles.withButton]: hasButton, [styles.hero]: hero })}>
      {isFetching ? (
        <SpinnerIcon className={classNames(styles.preIcon, styles.spinner)} />
      ) : (
        <SearchIcon className={styles.preIcon} />
      )}

      <SearchInput
        {...inputProps}
        autoFocus={!isMobile && !hero}
        value={keyword}
        aria-label={t('navbar.search_placeholder')}
        placeholder={hero ? t(isMobile ? 'home.search_short' : 'home.search_hint') : t('navbar.search_placeholder')}
      />

      {searchValue && (
        <SimpleButton className={styles.clear} title="clear" onClick={clear}>
          <ClearIcon />
        </SimpleButton>
      )}
      <kbd className={styles.shortcut}>{isMac() ? '⌘+K' : 'Ctrl+K'}</kbd>
      {hasButton && (
        <button type="button" className={styles.searchButton} onClick={handleSearch}>
          {t('search.search')}
        </button>
      )}

      {(isFetching || aggregateSearchResults) && (
        <AggregateSearchResults keyword={keyword} results={aggregateSearchResults ?? []} loading={isFetching} />
      )}
    </div>
  )
})

export default Search
