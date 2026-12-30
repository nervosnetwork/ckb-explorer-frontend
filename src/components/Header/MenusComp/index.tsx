import { memo, ReactElement, useState } from 'react'
import { matchPath, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Ellipsis, Languages, Server, Wrench } from 'lucide-react'
import { Link } from '../../Link'
import { MobileMenuItem } from './MobileMenuItem'
import headerStyles from '../index.module.scss'
import styles from './index.module.scss'
import ThemeControl from '../ThemeControl'
import { CKBNodeModal } from '../CKBNodeComp/CKBNodeModal'
import { ReactComponent as ArrowIcon } from './arrow.svg'
import { IS_MAINNET } from '../../../constants/common'
import { useCKBNode } from '../../../hooks/useCKBNode'
import { removeI18nPrefix, useCurrentLanguage } from '../../../utils/i18n'
import { NervosDao, RGBPP, Faucet, Home, Charts, Assets, FeeRate, Fiber, NodesMap, Quantum } from './icons'
import NewBadge from './NewBadge'
import Popover from '../../Popover'

export enum LinkType {
  Inner,
  Outer,
}

type Attr = 'inset' | 'new' | 'hidden' | 'divider'

interface MenuData {
  type: LinkType
  name: string
  url?: string
  aliases?: string[]
  children?: MenuData[]
  icon?: ReactElement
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
        {
          type: LinkType.Inner,
          name: t('navbar.xUDT'),
          url: '/xudts',
          aliases: ['/xudt', '/export-xudt-holders'],
          attrs: ['divider', 'inset'],
        },
        {
          type: LinkType.Inner,
          name: t('navbar.sUDT'),
          url: '/tokens',
          aliases: ['/sudt'],
          attrs: ['inset'],
        },
        {
          type: LinkType.Inner,
          name: t('navbar.inscriptions'),
          url: '/inscriptions',
          aliases: ['/inscription'],
          attrs: ['divider'],
        },
        {
          type: LinkType.Inner,
          name: t('navbar.nft_collections'),
          url: '/nft-collections',
          aliases: ['/dob-collections', '/nft-info', '/dob-info'],
          attrs: ['divider'],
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

function SubmenuDropdown({ menu, isMobile, trigger }: { menu: MenuData[]; isMobile: boolean; trigger: ReactElement }) {
  const [open, setOpen] = useState(false)
  const current = useMenuAriaCurrent()
  return (
    <Popover
      trigger={trigger}
      forceClick
      open={open}
      onOpenChange={setOpen}
      showArrow={false}
      contentClassName={styles.submenu}
      contentStyle={{ width: isMobile ? 'var(--radix-popper-anchor-width)' : 'auto' }}
    >
      {menu.map(item => (
        <Link
          key={item.name}
          className={styles.link}
          to={item.url ?? '/'}
          aria-current={current(item)}
          data-inset={item.attrs?.includes('inset')}
          data-divider={item.attrs?.includes('divider')}
          onClick={() => setOpen(false)}
        >
          {item.name}
        </Link>
      ))}
    </Popover>
  )
}

export const MoreMenu = ({ isMobile = false }: { isMobile?: boolean }) => {
  const { t } = useTranslation()
  const current = useMenuAriaCurrent()
  const tools = { type: LinkType.Inner, name: t('footer.tools'), url: '/tools/address-conversion', aliases: ['/tools'] }
  const toolsCurrent = current(tools)
  const { pathname, search, hash } = useLocation()
  const targetLanguage = useCurrentLanguage() === 'zh' ? 'en' : 'zh'
  const { isActivated } = useCKBNode()
  const [open, setOpen] = useState(false)
  const [nodeOpen, setNodeOpen] = useState(false)

  const items = (
    <>
      <Link className={styles.link} to={tools.url} aria-current={toolsCurrent} onClick={() => setOpen(false)}>
        <Wrench size={17} />
        {tools.name}
      </Link>
      <button
        type="button"
        className={styles.link}
        onClick={() => {
          setOpen(false)
          setNodeOpen(true)
        }}
      >
        <Server size={17} />
        {t('navbar.node')}
        {isActivated && <span className={styles.nodeStatus} />}
      </button>
      <ThemeControl />
      <Link
        className={styles.link}
        to={`${removeI18nPrefix(pathname) || '/'}${search}${hash}`}
        lng={targetLanguage}
        hrefLang={targetLanguage}
        onClick={() => setOpen(false)}
      >
        <Languages size={17} aria-hidden="true" />
        {t('navbar.language')}
        <span className={styles.languageTarget} lang={targetLanguage}>
          {t(`navbar.language_${targetLanguage}`)}
        </span>
      </Link>
    </>
  )

  return (
    <>
      {isMobile ? (
        <MobileMenuItem>{items}</MobileMenuItem>
      ) : (
        <Popover
          forceClick
          align="end"
          onOpenChange={setOpen}
          open={open}
          showArrow={false}
          contentClassName={styles.submenu}
          trigger={
            <button
              type="button"
              className={headerStyles.iconButton}
              aria-label={t('navbar.more')}
              aria-current={toolsCurrent && 'location'}
            >
              <Ellipsis size={21} />
              <span>{t('navbar.more')}</span>
            </button>
          }
        >
          {items}
        </Popover>
      )}
      {nodeOpen && <CKBNodeModal onClose={() => setNodeOpen(false)} />}
    </>
  )
}

export default memo(({ isMobile }: { isMobile: boolean }) => {
  const menuList = useMenuDataList()
  const current = useMenuAriaCurrent()

  return (
    <nav className={isMobile ? styles.mobileNavigation : styles.headerMenuPanel}>
      {menuList.map(menu => {
        if (menu.attrs?.includes('hidden')) return null
        const content = (
          <>
            {menu.icon}
            {menu.name}
            {menu.attrs?.includes('new') && <NewBadge />}
          </>
        )
        if (menu.children) {
          return (
            <SubmenuDropdown
              key={menu.name}
              menu={menu.children}
              isMobile={isMobile}
              trigger={
                <button type="button" className={styles.item} aria-label={menu.name} aria-current={current(menu)}>
                  {content}
                  <ArrowIcon className={styles.arrow} />
                </button>
              }
            />
          )
        }
        return menu.type === LinkType.Inner ? (
          <Link
            className={styles.item}
            key={menu.name}
            aria-label={menu.name}
            to={menu.url ?? '/'}
            aria-current={current(menu)}
          >
            {content}
          </Link>
        ) : (
          <a
            className={styles.item}
            key={menu.name}
            aria-label={menu.name}
            href={menu.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {content}
          </a>
        )
      })}
    </nav>
  )
})
