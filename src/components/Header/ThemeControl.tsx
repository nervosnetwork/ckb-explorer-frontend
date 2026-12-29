import { useContext, useState } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ThemeContext } from '../../theme'
import Popover from '../Popover'
import headerStyles from './index.module.scss'
import styles from './ThemeControl.module.scss'

const icons = { system: Monitor, light: Sun, dark: Moon }

export default function ThemeControl() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const { preference, changeTheme } = useContext(ThemeContext)
  const Icon = icons[preference]
  const title = t('appearance.title')

  return (
    <Popover
      forceClick
      showArrow={false}
      open={open}
      onOpenChange={setOpen}
      contentClassName={styles.menu}
      trigger={
        <button className={headerStyles.iconButton} type="button" aria-label={title}>
          <Icon size={18} />
          <span>{title}</span>
        </button>
      }
    >
      <div role="group" aria-label={title}>
        {(['system', 'light', 'dark'] as const).map(mode => {
          const ModeIcon = icons[mode]
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={preference === mode}
              onClick={() => {
                changeTheme(mode)
                setOpen(false)
              }}
            >
              <ModeIcon size={16} />
              {t(`appearance.${mode}`)}
              {mode === preference && <Check size={16} />}
            </button>
          )
        })}
      </div>
    </Popover>
  )
}
