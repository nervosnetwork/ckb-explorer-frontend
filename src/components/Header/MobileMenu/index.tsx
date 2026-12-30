import { useEffect } from 'react'
import styles from './index.module.scss'
import MenuItems, { MoreMenu } from '../MenusComp'
import { SearchComp } from '../SearchComp'

export default function MobileMenu({ hideMobileMenu }: { hideMobileMenu: () => void }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) hideMobileMenu()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hideMobileMenu])

  return (
    <div id="mobile-navigation" className={styles.mobileMenusPanel}>
      <SearchComp inline />
      <MenuItems isMobile />
      <MoreMenu isMobile />
    </div>
  )
}
