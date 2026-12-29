import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { Link } from '../../Link'
import { removeI18nPrefix, useCurrentLanguage } from '../../../utils/i18n'
import styles from '../index.module.scss'

export default function LanguageSwitch() {
  const { t } = useTranslation()
  const { pathname, search, hash } = useLocation()
  const target = useCurrentLanguage() === 'zh' ? 'en' : 'zh'
  const label = t(`navbar.language_${target}`)

  return (
    <Link
      className={styles.iconButton}
      to={`${removeI18nPrefix(pathname) || '/'}${search}${hash}`}
      lng={target}
      hrefLang={target}
      aria-label={t('navbar.switch_language', { language: label })}
    >
      <Languages className={styles.languageIcon} size={20} aria-hidden="true" />
      {label}
    </Link>
  )
}
