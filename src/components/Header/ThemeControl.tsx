import { useContext } from 'react'
import { Monitor, Moon, Palette, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ThemeContext } from '../../theme'
import styles from './ThemeControl.module.scss'

const icons = { system: Monitor, light: Sun, dark: Moon }

export default function ThemeControl() {
  const { t } = useTranslation()
  const { preference, changeTheme } = useContext(ThemeContext)
  const title = t('appearance.title')

  return (
    <div className={styles.picker} role="group" aria-label={title}>
      <div className={styles.title}>
        <Palette size={17} aria-hidden="true" />
        {title}
      </div>
      <div className={styles.options}>
        {(['system', 'light', 'dark'] as const).map(mode => {
          const Icon = icons[mode]
          return (
            <button key={mode} type="button" aria-pressed={preference === mode} onClick={() => changeTheme(mode)}>
              <Icon size={15} aria-hidden="true" />
              {t(`appearance.${mode}`)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
