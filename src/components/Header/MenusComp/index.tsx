/* eslint-disable jsx-a11y/click-events-have-key-events */
import { FC, memo, PropsWithChildren, useRef, useState } from 'react'
import { matchPath, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import classNames from 'classnames'
import dayjs from 'dayjs'
import { Link } from '../../Link'
import { MobileMenuItem } from './MobileMenuItem'
import styles from './index.module.scss'
import { LanguageModal } from '../LanguageComp/LanguageModal'
import { CKBNodeModal } from '../CKBNodeComp/CKBNodeModal'
import { ReactComponent as ArrowIcon } from './arrow.svg'
import { IS_MAINNET } from '../../../constants/common'
import { ReactComponent as MenuIcon } from './menu.svg'
import { ReactComponent as NewIcon } from './new.svg'
import { useCKBNode } from '../../../hooks/useCKBNode'
import { removeI18nPrefix } from '../../../utils/i18n'
import { NervosDao, RGBPP, Faucet, Home, Charts, Assets, FeeRate, Fiber, NodesMap, Quantum } from './icons'
import NewBadge from './NewBadge'
import Popover from '../../Popover'

export enum LinkType {
  Inner,
  Outer,
}

interface MenuSeparator {
  type: 'separator'
}

interface MenuItemLabel {
  type: 'label'
  name: string
}

type Attr = 'inset' | 'new' | 'hot' | 'hidden'

interface MenuData {
  type: LinkType
  name: string
  url?: string
  aliases?: string[]
  children?: (MenuItemLabel | MenuSeparator | MenuData)[]
  icon?: React.ReactElement
  attrs?: Attr[]
}

function useMenuAriaCurrent() {
  const { pathname } = useLocation()
  const path = removeI18nPrefix(pathname) || '/'

  function current(item: MenuData): 'page' | 'location' | undefined {
    if (item.type !== LinkType.Inner) return undefined
    if (item.children?.some(child => child.type === LinkType.Inner && current(child))) return 'location'
    if (!item.url) return undefined

    const match = matchPath(path, { path: [item.url, ...(item.aliases ?? [])], exact: item.url === '/' })
    if (!match) return undefined
    return match.isExact && match.path === item.url ? 'page' : 'location'
  }

  return current
}

const useMenuDataList = () => {
  const { t } = useTranslation()
  const FiberMenuItem: MenuData = {
    type: LinkType.Inner,
    name: t('navbar.fiber_network'),
    icon: <Fiber />,
    attrs: ['new', 'hidden'],
    children: [
      {
        type: LinkType.Inner,
        name: t('navbar.fiber_statistics'),
        url: '/fiber/statistics',
      },
      {
        type: LinkType.Inner,
        name: t('navbar.fiber_graph_nodes'),
        url: '/fiber/graph/nodes',
      },
    ],
  }

  const FaucetMenuItem = {
    type: LinkType.Outer,
    name: t('navbar.faucet'),
    url: 'https://faucet.nervos.org/',
    icon: <Faucet />,
  }

  const list: MenuData[] = [
    {
      type: LinkType.Inner,
      name: t('navbar.home'),
      url: '/',
      icon: <Home />,
    },
    {
      type: LinkType.Inner,
      name: t('navbar.nervos_dao'),
      url: '/nervosdao',
      icon: <NervosDao />,
    },
    {
      type: LinkType.Inner,
      name: t('navbar.charts'),
      url: '/charts',
      icon: <Charts />,
    },
    {
      type: LinkType.Inner,
      name: t('navbar.tokens'),
      icon: <Assets />,
      children: [
        { type: LinkType.Inner, name: t('navbar.coins'), url: '/udts', attrs: [] },
        { type: 'separator' },
        {
          type: LinkType.Inner,
          name: t('navbar.xUDT'),
          url: '/xudts',
          aliases: ['/xudt', '/export-xudt-holders'],
          attrs: ['inset'],
        },
        {
          type: LinkType.Inner,
          name: t('navbar.sUDT'),
          url: '/tokens',
          aliases: ['/sudt'],
          attrs: ['inset'],
        },
        { type: 'separator' },
        {
          type: LinkType.Inner,
          name: t('navbar.inscriptions'),
          url: '/inscriptions',
          aliases: ['/inscription'],
        },
        { type: 'separator' },
        {
          type: LinkType.Inner,
          name: t('navbar.nft_collections'),
          url: '/nft-collections',
          aliases: ['/dob-collections', '/nft-info', '/dob-info'],
          attrs: [],
        },
      ],
    },
    {
      type: LinkType.Inner,
      name: t('navbar.rgbpp'),
      url: '/rgbpp/transaction/list',
      icon: <RGBPP />,
    },
    {
      type: LinkType.Inner,
      name: t('navbar.fee_rate'),
      url: '/fee-rate-tracker',
      icon: <FeeRate />,
    },
    {
      type: LinkType.Inner,
      name: t('navbar.nodes_map'),
      url: '/nodes-map',
      icon: <NodesMap />,
    },
    {
      type: LinkType.Inner,
      name: t('navbar.quantum'),
      url: '/quantum',
      icon: <Quantum />,
      attrs: IS_MAINNET ? ['hidden'] : [],
    },
    ...(IS_MAINNET ? [] : [FiberMenuItem, FaucetMenuItem]),
  ]
  return list
}

const SubmenuDropdown: FC<
  PropsWithChildren<{ menu: (MenuData | MenuItemLabel | MenuSeparator)[]; isMobile?: boolean }>
> = ({ children, menu, isMobile, ...props }) => {
  const portalContainer = useRef<HTMLDivElement>(null)
  const current = useMenuAriaCurrent()

  return (
    <Popover
      {...props}
      trigger={children}
      showArrow={false}
      contentStyle={{
        padding: 0,
        fontSize: 14,
        width: isMobile ? 'var(--radix-popper-anchor-width)' : 'auto',
      }}
      portalContainer={portalContainer.current}
    >
      <div className={styles.submenu} ref={portalContainer}>
        {menu.map(menuItem => {
          switch (menuItem.type) {
            case 'separator':
              return <div key={Math.random()} className={styles.separator} />
            case 'label':
              return (
                <div key={menuItem.name} className={styles.label}>
                  {menuItem.name}
                </div>
              )
            case LinkType.Inner: {
              const isHot = menuItem.attrs?.includes('hot')
              const isInset = menuItem.attrs?.includes('inset')
              return (
                <Link
                  key={menuItem.name}
                  className={styles.link}
                  to={menuItem.url ?? '/'}
                  aria-current={current(menuItem)}
                  data-is-inset={isInset}
                >
                  {menuItem.name}
                  {/* {isHot ? <Hot className={styles.hot} title="HOT" /> : null} */}
                  {isHot ? <img alt="hot" className={styles.hot} title="HOT" src="/images/Hot.gif" /> : null}
                </Link>
              )
            }
            default: {
              return (
                <a
                  key={menuItem.name}
                  className={styles.link}
                  href={menuItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {menuItem.name}
                </a>
              )
            }
          }
        })}
      </div>
    </Popover>
  )
}

export const MoreMenu = ({ isMobile = false }: { isMobile?: boolean }) => {
  const { t } = useTranslation()
  const current = useMenuAriaCurrent()
  const tools = { type: LinkType.Inner, name: t('footer.tools'), url: '/tools/address-conversion', aliases: ['/tools'] }
  const toolsCurrent = current(tools)
  const { isActivated } = useCKBNode()
  const [open, setOpen] = useState(false)
  const [languageModalVisible, setLanguageModalVisible] = useState(false)
  const [nodeModalVisible, setNodeModalVisible] = useState(false)

  const Wrapper = isMobile ? MobileMenuItem : ({ children }: PropsWithChildren<{}>) => <>{children}</>

  return (
    <Wrapper>
      <Popover
        onOpenChange={setOpen}
        open={open}
        showArrow={false}
        contentStyle={{
          padding: 0,
          width: isMobile ? 'var(--radix-popper-anchor-width)' : 'auto',
        }}
        trigger={
          isMobile ? (
            <span
              className={classNames(styles.mobileMenuOuterLink, styles.mobileSubmenuTrigger)}
              aria-current={toolsCurrent && 'location'}
            >
              {t('navbar.more')}
              <ArrowIcon className={styles.icon} />
            </span>
          ) : (
            <span
              className={classNames(styles.headerMenusItem, styles.submenuTrigger, styles.moreMenus)}
              aria-label={t('navbar.more')}
              aria-current={toolsCurrent && 'location'}
            >
              <MenuIcon className={styles.moreIcon} />
              {/* TODO: remove this after 2024-08-01 */}
              {dayjs().isBefore(dayjs('2024-08-01')) && <NewIcon className={styles.newIcon} />}
            </span>
          )
        }
      >
        <div className={styles.submenu}>
          <Link className={styles.link} to={tools.url} aria-current={toolsCurrent}>
            {tools.name}
          </Link>
          <span
            className={classNames(styles.link, styles.clickable)}
            onClick={() => {
              setOpen(false)
              setLanguageModalVisible(true)
            }}
          >
            {t('navbar.language')}
          </span>
          <span
            className={classNames(styles.link, styles.clickable, styles.linkWithBadge)}
            onClick={() => {
              setOpen(false)
              setNodeModalVisible(true)
            }}
          >
            {t('navbar.node')}
            <span className={classNames(styles.nodeStatus, { [styles.activate]: isActivated })} />
          </span>
        </div>
      </Popover>
      {languageModalVisible ? <LanguageModal onClose={() => setLanguageModalVisible(false)} /> : null}
      {nodeModalVisible ? <CKBNodeModal onClose={() => setNodeModalVisible(false)} /> : null}
    </Wrapper>
  )
}

export default memo(({ isMobile }: { isMobile: boolean }) => {
  const menuList = useMenuDataList()
  const current = useMenuAriaCurrent()

  return isMobile ? (
    <MobileMenuItem>
      {menuList
        .filter(menu => menu.name !== undefined)
        .map(menu => {
          const isHidden = menu.attrs?.includes('hidden')
          if (isHidden) return null
          const isNew = menu.attrs?.includes('new')
          if (menu.children) {
            return (
              <SubmenuDropdown key={menu.name} menu={menu.children} isMobile={isMobile}>
                <span
                  className={classNames(styles.mobileMenuOuterLink, styles.mobileSubmenuTrigger)}
                  aria-current={current(menu)}
                >
                  {menu.icon}
                  {menu.name}
                  {isNew ? <NewBadge /> : null}
                  <ArrowIcon className={styles.icon} />
                </span>
              </SubmenuDropdown>
            )
          }

          if (menu.type === LinkType.Inner) {
            return (
              <Link
                className={styles.mobileMenuInnerLink}
                key={menu.name}
                to={menu.url ?? '/'}
                aria-current={current(menu)}
              >
                {menu.icon}
                {menu.name}
                {isNew ? <NewBadge /> : null}
              </Link>
            )
          }
          if (menu.type === LinkType.Outer) {
            return (
              <a
                className={styles.mobileMenuOuterLink}
                key={menu.name}
                href={menu.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {menu.icon}
                {menu.name}
                {isNew ? <NewBadge /> : null}
              </a>
            )
          }
          return null
        })}
    </MobileMenuItem>
  ) : (
    <div className={styles.headerMenuPanel}>
      {menuList.map(menu => {
        const isHidden = menu.attrs?.includes('hidden')
        if (isHidden) return null
        const isNew = menu.attrs?.includes('new')
        if (menu.children) {
          return (
            <SubmenuDropdown key={menu.name} menu={menu.children}>
              {/* eslint-disable-next-line jsx-a11y/anchor-is-valid */}
              <a
                className={classNames(styles.headerMenusItem, styles.submenuTrigger)}
                title={menu.name}
                aria-label={menu.name}
                aria-current={current(menu)}
              >
                {menu.icon}
                <ArrowIcon className={styles.icon} />
                {isNew ? <NewBadge /> : null}
              </a>
            </SubmenuDropdown>
          )
        }

        if (menu.type === LinkType.Inner) {
          return (
            <Link
              className={styles.headerMenusItem}
              to={menu.url ?? '/'}
              key={menu.name}
              aria-label={menu.name}
              aria-current={current(menu)}
              data-popup={menu.name}
            >
              {menu.icon}
              {isNew ? <NewBadge /> : null}
            </Link>
          )
        }
        if (menu.type === LinkType.Outer) {
          return (
            <a
              className={styles.headerMenusItem}
              href={menu.url}
              target="_blank"
              rel="noopener noreferrer"
              key={menu.name}
              aria-label={menu.name}
              data-popup={menu.name}
            >
              {menu.icon}
              {isNew ? <NewBadge /> : null}
            </a>
          )
        }
        return null
      })}
    </div>
  )
})
