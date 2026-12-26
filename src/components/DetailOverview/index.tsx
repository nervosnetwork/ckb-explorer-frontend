import { ReactNode, useRef } from 'react'
import { ArrowLeftRight, Copy, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LayoutLiteProfessional } from '../../constants/common'
import { useUpdateSearchParams } from '../../hooks'
import { HelpTip } from '../HelpTip'
import { useSetToast } from '../Toast'
import styles from './styles.module.scss'

interface DetailHeaderProps {
  kind: 'address' | 'transaction'
  title: string
  hash: string
  children?: ReactNode
  rightContent?: ReactNode
}

export function DetailHeader({ kind, title, hash, children, rightContent }: DetailHeaderProps) {
  const { t } = useTranslation()
  const setToast = useSetToast()
  const hashText = useRef<HTMLElement>(null)
  const Icon = kind === 'address' ? Wallet : ArrowLeftRight
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(hash)
      setToast({ message: t('common.copied') })
    } catch {
      // Keep manual copying possible when clipboard access is unavailable.
      if (hashText.current) window.getSelection()?.selectAllChildren(hashText.current)
    }
  }

  return (
    <div className={styles.header}>
      <div className={styles.identity}>
        <span className={styles.symbol}>
          <Icon size={21} aria-hidden />
        </span>
        <h1>{title}</h1>
        {rightContent}
      </div>
      <div className={styles.actions}>
        <button type="button" title={t('common.copy')} aria-label={t('common.copy')} onClick={copy}>
          <Copy size={17} aria-hidden />
        </button>
        {children}
      </div>
      <code ref={hashText} className={`monospace ${styles.hash}`} id="hash__text">
        {hash}
      </code>
    </div>
  )
}

export interface Metric {
  title: string
  tooltip?: ReactNode
  icon?: ReactNode
  content: ReactNode
  contentTooltip?: ReactNode
  contentWrapperClass?: string
  wide?: boolean
}

export function MetricGrid({ items, kind }: { items: Metric[]; kind: 'balances' | 'activity' | 'transaction' }) {
  return (
    <dl className={styles.metrics} data-kind={kind}>
      {items.map(({ title, tooltip, icon, content, contentTooltip, contentWrapperClass, wide }) => (
        <div className={styles.metric} data-wide={wide} key={title}>
          <dt>
            {icon}
            {title}
            {tooltip && <HelpTip>{tooltip}</HelpTip>}
          </dt>
          <dd className={contentWrapperClass}>
            {content}
            {contentTooltip && <HelpTip>{contentTooltip}</HelpTip>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function LayoutSwitch({ layout }: { layout: LayoutLiteProfessional }) {
  const { t } = useTranslation()
  const updateSearchParams = useUpdateSearchParams<'layout'>()
  const onChangeLayout = (layoutType: LayoutLiteProfessional) => {
    updateSearchParams(params =>
      layoutType === LayoutLiteProfessional.Professional
        ? Object.fromEntries(Object.entries(params).filter(entry => entry[0] !== 'layout'))
        : { ...params, layout: layoutType },
    )
  }

  return (
    <div className={styles.switcher}>
      {[LayoutLiteProfessional.Professional, LayoutLiteProfessional.Lite].map(value => (
        <button key={value} type="button" aria-pressed={layout === value} onClick={() => onChangeLayout(value)}>
          {value === LayoutLiteProfessional.Professional ? t('transaction.professional') : t('transaction.lite')}
        </button>
      ))}
    </div>
  )
}
