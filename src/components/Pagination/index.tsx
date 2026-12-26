import { useEffect, useState } from 'react'
import classNames from 'classnames'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { HelpTip } from '../HelpTip'
import styles from './index.module.scss'

const Pagination = ({
  currentPage,
  totalPages,
  gotoPage = currentPage === totalPages ? totalPages : currentPage + 1,
  onChange,
  className,
  annotation,
  pageSize,
  presetPageSizes,
}: {
  currentPage: number
  totalPages: number
  gotoPage?: number
  onChange: (page: number, size?: number) => void
  className?: string
  annotation?: string
  pageSize?: number
  presetPageSizes?: number[]
}) => {
  const { t } = useTranslation()
  const total = Math.max(totalPages, 1)
  const current = Math.min(Math.max(currentPage, 1), total)
  const suggestedPage = Math.max(1, Math.min(gotoPage, total))
  const [inputPage, setInputPage] = useState(String(suggestedPage))

  useEffect(() => {
    setInputPage(String(suggestedPage))
  }, [current, suggestedPage])

  const changePage = (page: number) => {
    if (page >= 1 && page <= total && page !== current) {
      onChange(page)
    }
  }

  return (
    <div className={classNames(styles.paginationPanel, className)}>
      <div className={styles.controls}>
        <button type="button" aria-label={t('pagination.first')} disabled={current === 1} onClick={() => changePage(1)}>
          <ChevronsLeft size={18} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`${t('pagination.page')} ${Math.max(1, current - 1)}`}
          disabled={current === 1}
          onClick={() => changePage(current - 1)}
        >
          <ChevronLeft size={18} aria-hidden />
        </button>
        <span className={styles.count} aria-live="polite">
          <span className={styles.longCount}>
            {t('pagination.current_page')} {current} {t('pagination.of_page')} {total} {t('pagination.end_page')}
          </span>
          <span className={styles.shortCount}>
            {current} / {total}
          </span>
          {annotation && <HelpTip iconProps={{ alt: 'annotation' }}>{annotation}</HelpTip>}
        </span>
        <button
          type="button"
          aria-label={`${t('pagination.page')} ${Math.min(total, current + 1)}`}
          disabled={current === total}
          onClick={() => changePage(current + 1)}
        >
          <ChevronRight size={18} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={t('pagination.last')}
          disabled={current === total}
          onClick={() => changePage(total)}
        >
          <ChevronsRight size={18} aria-hidden />
        </button>
      </div>
      {presetPageSizes?.length ? (
        <label className={styles.rowSize}>
          {t('pagination.show_rows')}
          <select value={pageSize} onChange={event => onChange(current, Number(event.target.value))}>
            {presetPageSizes.map(size => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className={styles.jump}>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={t('pagination.page')}
          value={inputPage}
          onChange={event => {
            if (/^[0-9]*$/.test(event.target.value)) setInputPage(event.target.value)
          }}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.preventDefault()
              changePage(Number(inputPage))
            }
          }}
        />
        <button
          type="button"
          disabled={!Number(inputPage) || Number(inputPage) > total || Number(inputPage) === current}
          onClick={() => changePage(Number(inputPage))}
        >
          {t('pagination.goto')}
        </button>
      </div>
    </div>
  )
}

export default Pagination
