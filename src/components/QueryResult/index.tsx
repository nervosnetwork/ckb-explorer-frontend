import { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { UseQueryResult } from '@tanstack/react-query'
import { LOADING_WAITING_TIME } from '../../constants/common'
import Error from './Error'
import Loading from '../Loading'
import { useDelayLoading } from '../../hooks'
import { isRequestError } from '../../utils/error'
import styles from './index.module.scss'

export function QueryError({ onRetry, stale = false }: { onRetry?: () => void; stale?: boolean }) {
  const { t } = useTranslation()
  return (
    <div role="status" className={styles.queryError}>
      <span>{t(stale ? 'common.refresh_failed' : 'common.load_failed')}</span>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}

export function QueryResult<TData, TError>({
  query,
  children,
  delayLoading,
  errorRender,
  loadingRender,
}: {
  query: UseQueryResult<TData, TError>
  children: (data: TData) => ReactElement
  delayLoading?: boolean
  errorRender?: (err: TError) => ReactElement
  loadingRender?: (show: boolean) => ReactElement
}): ReactElement {
  const delayedLoading = useDelayLoading(LOADING_WAITING_TIME, true)

  switch (query.status) {
    case 'error':
      if (errorRender && query.error) return errorRender(query.error)
      if (isRequestError(query.error) && query.error.response?.status === 404) return <Error />
      // Initial placeholders have a zero timestamp and are not a successful response.
      if (query.isRefetchError && query.dataUpdatedAt > 0) {
        return (
          <>
            <QueryError stale onRetry={() => query.refetch()} />
            {children(query.data)}
          </>
        )
      }
      return <QueryError onRetry={() => query.refetch()} />
    case 'success':
      return children(query.data)
    case 'loading':
    default:
      return loadingRender ? (
        loadingRender(delayLoading ? delayedLoading : true)
      ) : (
        <Loading show={delayLoading ? delayedLoading : true} />
      )
  }
}
