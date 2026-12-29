import { ComponentPropsWithoutRef } from 'react'
import styles from './SearchInput.module.scss'

const SearchInput = (props: ComponentPropsWithoutRef<'input'>) => (
  <input enterKeyHint="search" autoComplete="off" spellCheck={false} className={styles.searchInputPanel} {...props} />
)

export default SearchInput
