import { useEffect, useRef, useState } from 'react'
import { useHistory, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Menu, X } from 'lucide-react'
import LogoIcon from './ckb_logo.png'
import MenusComp, { MoreMenu } from './MenusComp'
import { SearchComp } from './SearchComp'
import BlockchainComp from './BlockchainComp'
import { useMediaQuery } from '../../hooks'
import styles from './index.module.scss'
import MaintainAlert from './MaintainAlert'
import NodeAlert from './CKBNodeComp/NodeAlert'
import Sheet from './Sheet'
import ThemeControl from './ThemeControl'
import LanguageSwitch from './LanguageComp'
import { createGlobalState, useGlobalState } from '../../utils/state'
import MobileMenu from './MobileMenu'
import { useCKBNode } from '../../hooks/useCKBNode'
import { Link } from '../Link'
import { removeI18nPrefix } from '../../utils/i18n'

const globalShowHeaderSearchBarCounter = createGlobalState<number>(0)

export function useShowSearchBarInHeader(show: boolean) {
  const [, setCounter] = useGlobalState(globalShowHeaderSearchBarCounter)

  useEffect(() => {
    if (!show) return

    setCounter(counter => counter + 1)
    return () => setCounter(counter => counter - 1)
  }, [show, setCounter])
}

export function useIsShowSearchBarInHeader() {
  const [counter] = useGlobalState(globalShowHeaderSearchBarCounter)
  return counter > 0
}

export default function Header() {
  const { t } = useTranslation()
  const isMobile = useMediaQuery('(max-width: 1023px)')
  const { isActivated } = useCKBNode()
  const { pathname } = useLocation()
  const history = useHistory()
  const pagePath = removeI18nPrefix(pathname) || '/'
  const defaultSearchBarVisible = pagePath !== '/' && pagePath !== '/search/fail'
  const isShowSearchBar = useIsShowSearchBarInHeader()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => history.listen(() => setMenuOpen(false)), [history])
  useEffect(() => {
    if (!isMobile) setMenuOpen(false)
  }, [isMobile])

  return (
    <header className={styles.stickyContainer} data-expanded={menuOpen}>
      <div className={styles.headerPanel}>
        <Link className={styles.headerLogoPanel} to="/" aria-label={t('common.ckb_explorer')}>
          <img src={LogoIcon} alt="" width="114" height="30" />
        </Link>
        {!isMobile && <MenusComp isMobile={false} />}
        <div className={styles.actions}>
          {(defaultSearchBarVisible || isShowSearchBar) && !menuOpen && <SearchComp />}
          <BlockchainComp />
          <LanguageSwitch />
          <ThemeControl />
          {isMobile ? (
            <button
              className={styles.menuButton}
              type="button"
              ref={menuButton}
              aria-label={t('navbar.more')}
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? 'mobile-navigation' : undefined}
              onClick={() => setMenuOpen(open => !open)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          ) : (
            <MoreMenu />
          )}
        </div>
      </div>
      <MaintainAlert />
      {isActivated && <NodeAlert />}
      <Sheet />
      {menuOpen && isMobile && (
        <MobileMenu
          hideMobileMenu={() => {
            setMenuOpen(false)
            menuButton.current?.focus()
          }}
        />
      )}
    </header>
  )
}
